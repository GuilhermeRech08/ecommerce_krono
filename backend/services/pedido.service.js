const conn = require("../db/conn")
const { Pedido, ItemPedido, Produto, Estoque, Endereco, Cupom, Entrega, Usuario } = require("../models/rel")
const AppError = require("../utils/AppError")
const { verificarCupom, calcularTotais, proximaFaixa, FAIXAS_PROGRESSIVAS, PIX_PERCENTUAL } = require("../utils/desconto")

const FORMAS_PAGAMENTO = ["PIX", "CARTAO", "BOLETO"]
const STATUS = ["AGUARDANDO_PAGAMENTO", "PAGO", "CANCELADO"]
const DIAS_PARA_ENTREGA = 7

// Todo pedido sai com os itens (e o produto de cada um), a entrega, o endereço e o cupom
const INCLUDE = [
	{
		model: ItemPedido,
		as: "itens",
		include: [{
			model: Produto,
			as: "produto",
			attributes: ["codProduto", "nome", "referencia", "corCaixa", "corMostrador", "corPulseira", "imagemUrl"]
		}]
	},
	{ model: Entrega, as: "entrega" },
	{ model: Endereco, as: "endereco" },
	{ model: Cupom, as: "cupom", attributes: ["codigo"] }
]

// ---------- auxiliares ----------

// O MySQL devolve DECIMAL como texto ("48900.00"). Aqui os valores viram número.
function formatar(pedido) {
	const dados = pedido.toJSON()

	;["subtotal", "desconto", "descontoProgressivo", "descontoCupom", "descontoPix", "frete", "total"].forEach((campo) => {
		dados[campo] = Number(dados[campo])
	})

	if (dados.itens) {
		dados.itens.forEach((item) => {
			item.precoUnitario = Number(item.precoUnitario)
		})
	}

	return dados
}

async function buscarPedidoCompleto(id) {
	return Pedido.findByPk(id, { include: INCLUDE })
}

// Junta itens repetidos do carrinho ({codProduto: 1, quantidade: 1} duas vezes vira quantidade 2)
// e confere se cada quantidade é um inteiro positivo
function agruparItens(itens) {
	const quantidades = new Map()

	for (const item of itens) {
		const quantidade = Number(item.quantidade)
		if (!item.codProduto || !Number.isInteger(quantidade) || quantidade <= 0) {
			throw new AppError("item invalido no carrinho")
		}
		const codProduto = Number(item.codProduto)
		quantidades.set(codProduto, (quantidades.get(codProduto) || 0) + quantidade)
	}

	return quantidades
}

// ---------- regras e simulação (públicas: o carrinho usa antes do login) ----------

// As faixas de desconto, para o site mostrar sem precisar repetir a regra no front
function regrasDesconto() {
	return {
		faixasProgressivas: FAIXAS_PROGRESSIVAS,
		pixPercentual: PIX_PERCENTUAL
	}
}

// Calcula o resumo do carrinho com os preços do banco, sem gravar nada.
// Cupom inválido não derruba a simulação: os totais saem sem ele e o motivo vem em "cupomErro".
// body: { itens: [{ codProduto, quantidade }], formaPagamento?, codigoCupom? }
async function simular({ itens, formaPagamento, codigoCupom }) {
	if (!Array.isArray(itens) || itens.length === 0) {
		throw new AppError("o carrinho esta vazio")
	}
	if (formaPagamento !== undefined && !FORMAS_PAGAMENTO.includes(formaPagamento)) {
		throw new AppError("forma de pagamento invalida")
	}

	const quantidades = agruparItens(itens)

	let subtotal = 0
	for (const [codProduto, quantidade] of quantidades) {
		const produto = await Produto.findByPk(codProduto)
		if (!produto || !produto.ativo) {
			throw new AppError(`produto ${codProduto} indisponivel`, 404)
		}
		subtotal += Number(produto.preco) * quantidade
	}

	let cupom = null
	let cupomErro = null
	if (codigoCupom) {
		const encontrado = await Cupom.findOne({ where: { codigo: String(codigoCupom).trim().toUpperCase() } })
		const resultado = verificarCupom(encontrado, subtotal)
		if (resultado.ok) {
			cupom = encontrado
		} else {
			cupomErro = resultado.message
		}
	}

	const totais = calcularTotais({ subtotal, cupom, formaPagamento })

	return {
		...totais,
		codigoCupom: cupom ? cupom.codigo : null,
		cupomErro,
		proximaFaixa: proximaFaixa(totais.subtotal)
	}
}

// ---------- pedidos ----------

// Fecha o pedido numa transação única: confere o estoque, grava pedido e itens,
// baixa o estoque, conta o uso do cupom e cria a entrega.
// Se qualquer passo falhar, nada é gravado.
// body: { itens: [{ codProduto, quantidade }], codEndereco, formaPagamento, codigoCupom? }
async function criar(codUsuario, { itens, codEndereco, formaPagamento, codigoCupom }) {
	if (!Array.isArray(itens) || itens.length === 0) {
		throw new AppError("o carrinho esta vazio")
	}
	if (!FORMAS_PAGAMENTO.includes(formaPagamento)) {
		throw new AppError("forma de pagamento invalida")
	}
	if (!codEndereco) {
		throw new AppError("selecione um endereco de entrega")
	}

	const quantidades = agruparItens(itens)

	const codPedido = await conn.transaction(async (t) => {
		const endereco = await Endereco.findOne({ where: { codEndereco, codUsuario }, transaction: t })
		if (!endereco) {
			throw new AppError("endereco nao encontrado", 404)
		}

		// o preço SEMPRE vem do banco, nunca do cliente
		let subtotal = 0
		const linhas = []

		for (const [codProduto, quantidade] of quantidades) {
			const produto = await Produto.findByPk(codProduto, { transaction: t })
			if (!produto || !produto.ativo) {
				throw new AppError(`produto ${codProduto} indisponivel`, 404)
			}

			const estoque = await Estoque.findOne({ where: { codProduto }, transaction: t, lock: t.LOCK.UPDATE })
			if (!estoque || estoque.quantidade < quantidade) {
				const disponivel = estoque ? estoque.quantidade : 0
				throw new AppError(`estoque insuficiente para "${produto.nome}" (disponivel: ${disponivel})`, 409)
			}

			subtotal += Number(produto.preco) * quantidade
			linhas.push({ produto, estoque, quantidade })
		}

		let cupom = null
		if (codigoCupom) {
			cupom = await Cupom.findOne({
				where: { codigo: String(codigoCupom).trim().toUpperCase() },
				transaction: t,
				lock: t.LOCK.UPDATE
			})
			const resultado = verificarCupom(cupom, subtotal)
			if (!resultado.ok) {
				throw new AppError(resultado.message)
			}
		}

		const totais = calcularTotais({ subtotal, cupom, formaPagamento })

		// boleto fica aguardando a compensação; PIX e cartão já entram como pagos
		const pedido = await Pedido.create({
			codUsuario,
			codEndereco,
			codCupom: cupom ? cupom.codCupom : null,
			formaPagamento,
			subtotal: totais.subtotal,
			desconto: totais.desconto,
			descontoProgressivo: totais.descontoProgressivo,
			descontoCupom: totais.descontoCupom,
			descontoPix: totais.descontoPix,
			frete: totais.frete,
			total: totais.total,
			status: formaPagamento === "BOLETO" ? "AGUARDANDO_PAGAMENTO" : "PAGO"
		}, { transaction: t })

		for (const { produto, estoque, quantidade } of linhas) {
			await ItemPedido.create({
				codPedido: pedido.codPedido,
				codProduto: produto.codProduto,
				quantidade,
				precoUnitario: produto.preco
			}, { transaction: t })

			// baixa do estoque
			await estoque.update({ quantidade: estoque.quantidade - quantidade }, { transaction: t })
		}

		if (cupom) {
			await cupom.update({ usosAtuais: cupom.usosAtuais + 1 }, { transaction: t })
		}

		const previsao = new Date(Date.now() + DIAS_PARA_ENTREGA * 86400000).toISOString().slice(0, 10)
		await Entrega.create({
			codPedido: pedido.codPedido,
			status: "PREPARANDO",
			transportadora: "Brink's Segurados",
			previsaoEntrega: previsao
		}, { transaction: t })

		return pedido.codPedido
	})

	return formatar(await buscarPedidoCompleto(codPedido))
}

// Pedidos do usuário logado, do mais novo para o mais antigo
async function meusPedidos(codUsuario) {
	const pedidos = await Pedido.findAll({
		where: { codUsuario },
		include: INCLUDE,
		order: [["codPedido", "DESC"]]
	})
	return pedidos.map(formatar)
}

// Admin: toda a movimentação de vendas, com o cliente de cada pedido
async function listar() {
	const pedidos = await Pedido.findAll({
		include: [...INCLUDE, { model: Usuario, as: "usuario", attributes: ["codUsuario", "nome", "email"] }],
		order: [["codPedido", "DESC"]]
	})
	return pedidos.map(formatar)
}

// O dono do pedido ou um admin
async function consultar(usuarioLogado, id) {
	const pedido = await buscarPedidoCompleto(id)
	if (!pedido) {
		throw new AppError("pedido nao encontrado", 404)
	}

	if (usuarioLogado.perfil !== "ADMIN" && pedido.codUsuario !== usuarioLogado.codUsuario) {
		throw new AppError("sem permissao para este pedido", 403)
	}

	return formatar(pedido)
}

// Admin altera o status. Cancelar devolve os itens ao estoque e cancela a entrega.
async function atualizarStatus(id, { status } = {}) {
	if (!STATUS.includes(status)) {
		throw new AppError("status invalido (AGUARDANDO_PAGAMENTO, PAGO ou CANCELADO)")
	}

	const codPedido = await conn.transaction(async (t) => {
		const pedido = await Pedido.findByPk(id, {
			include: [{ model: ItemPedido, as: "itens" }],
			transaction: t
		})
		if (!pedido) {
			throw new AppError("pedido nao encontrado", 404)
		}

		if (pedido.status === "CANCELADO" && status !== "CANCELADO") {
			throw new AppError("pedido cancelado nao pode ser reaberto", 409)
		}

		if (status === "CANCELADO" && pedido.status !== "CANCELADO") {
			const entrega = await Entrega.findOne({ where: { codPedido: pedido.codPedido }, transaction: t })
			if (entrega && entrega.status === "ENTREGUE") {
				throw new AppError("pedido ja entregue nao pode ser cancelado", 409)
			}

			// devolve cada item ao estoque
			for (const item of pedido.itens) {
				await Estoque.increment(
					{ quantidade: item.quantidade },
					{ where: { codProduto: item.codProduto }, transaction: t }
				)
			}

			if (entrega) {
				await entrega.update({ status: "CANCELADA" }, { transaction: t })
			}
		}

		await pedido.update({ status }, { transaction: t })
		return pedido.codPedido
	})

	return formatar(await buscarPedidoCompleto(codPedido))
}

// Só pedidos já cancelados podem ser apagados
async function excluir(id) {
	const pedido = await Pedido.findByPk(id)
	if (!pedido) {
		throw new AppError("pedido nao encontrado", 404)
	}

	if (pedido.status !== "CANCELADO") {
		throw new AppError("cancele o pedido antes de apaga-lo", 409)
	}

	await pedido.destroy()
}

module.exports = {
	regrasDesconto,
	simular,
	criar,
	meusPedidos,
	listar,
	consultar,
	atualizarStatus,
	excluir
}
