const { Entrega, Pedido } = require("../models/rel")
const AppError = require("../utils/AppError")
const { estaVazio, escolherCampos } = require("../utils/campos")

const CAMPOS = ["status", "transportadora", "codigoRastreio", "previsaoEntrega"]
const STATUS = ["PREPARANDO", "EM_TRANSITO", "ENTREGUE", "CANCELADA"]
const INCLUDE = [{ model: Pedido, as: "pedido", attributes: ["codPedido", "codUsuario", "status", "total"] }]

// ---------- auxiliares ----------

// Confere data de previsão (AAAA-MM-DD) e o tamanho do código de rastreio
function validarDados(dados) {
	if (dados.previsaoEntrega !== undefined && dados.previsaoEntrega !== null) {
		const dataValida = /^\d{4}-\d{2}-\d{2}$/.test(dados.previsaoEntrega) && !Number.isNaN(new Date(dados.previsaoEntrega).getTime())
		if (!dataValida) {
			throw new AppError("previsaoEntrega invalida (use AAAA-MM-DD)")
		}
	}
	if (dados.codigoRastreio && String(dados.codigoRastreio).length > 40) {
		throw new AppError("o codigo de rastreio pode ter no maximo 40 caracteres")
	}
}

async function buscarEntrega(id, opcoes = {}) {
	const entrega = await Entrega.findByPk(id, opcoes)
	if (!entrega) {
		throw new AppError("entrega nao encontrada", 404)
	}
	return entrega
}

// ---------- entregas (admin) ----------

// Da mais nova para a mais antiga
async function listar() {
	return Entrega.findAll({ include: INCLUDE, order: [["codEntrega", "DESC"]] })
}

async function consultar(id) {
	return buscarEntrega(id, { include: INCLUDE })
}

// Normalmente a entrega nasce junto com o pedido; esta rota cobre o caso manual
async function cadastrar(body = {}) {
	const { codPedido } = body
	if (estaVazio(codPedido)) {
		throw new AppError("envie codPedido")
	}

	const dados = escolherCampos(body, CAMPOS)
	if (dados.status && !STATUS.includes(dados.status)) {
		throw new AppError("status invalido")
	}
	validarDados(dados)

	if (!(await Pedido.findByPk(codPedido))) {
		throw new AppError("pedido nao encontrado", 404)
	}
	if (await Entrega.findOne({ where: { codPedido } })) {
		throw new AppError("este pedido ja possui entrega", 409)
	}

	return Entrega.create({ ...dados, codPedido })
}

// completo = true é o PUT (status obrigatório); false é o PATCH
async function atualizar(id, body, completo) {
	const dados = escolherCampos(body, CAMPOS)

	if (completo && estaVazio(dados.status)) {
		throw new AppError("PUT exige status")
	}
	if (Object.keys(dados).length === 0) {
		throw new AppError("nenhum campo para atualizar")
	}
	if (dados.status && !STATUS.includes(dados.status)) {
		throw new AppError(`status invalido (${STATUS.join(", ")})`)
	}
	validarDados(dados)

	const entrega = await buscarEntrega(id, { include: INCLUDE })
	const statusPedido = entrega.pedido?.status

	// pedido cancelado: a entrega fica congelada como está
	if (statusPedido === "CANCELADO") {
		throw new AppError("pedido cancelado: a entrega nao pode ser alterada", 409)
	}

	// boleto ainda não pago: o relógio não pode sair da loja
	if (statusPedido === "AGUARDANDO_PAGAMENTO" && ["EM_TRANSITO", "ENTREGUE"].includes(dados.status)) {
		throw new AppError("pedido aguardando pagamento: a entrega so pode sair depois do pagamento", 409)
	}

	// marcou como entregue: guarda a data de agora
	if (dados.status === "ENTREGUE") {
		dados.entregueEm = new Date()
	}

	await entrega.update(dados)
	return entrega
}

async function excluir(id) {
	const entrega = await buscarEntrega(id)
	await entrega.destroy()
}

module.exports = {
	listar,
	consultar,
	cadastrar,
	atualizar,
	excluir
}
