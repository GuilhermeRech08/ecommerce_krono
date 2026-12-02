const { Op } = require("sequelize")
const conn = require("../db/conn")
const { Produto, Categoria, Marca, Estoque, ItemPedido } = require("../models/rel")
const AppError = require("../utils/AppError")
const { estaVazio, escolherCampos } = require("../utils/campos")

const CAMPOS = [
	"codCategoria", "codMarca", "nome", "referencia", "descricao", "preco", "movimento", "materialCaixa",
	"diametroMm", "resistenciaAgua", "imagemUrl", "imagens", "faixa", "corCaixa", "corMostrador", "corPulseira", "ativo"
]
const OBRIGATORIOS = ["codCategoria", "codMarca", "nome", "referencia", "preco"]
const FAIXAS = ["BASICO", "MEDIO", "LUXO"]
const MOVIMENTOS = ["AUTOMATICO", "MANUAL", "QUARTZO"]

// Todo produto sai com a categoria, a marca e o estoque
const INCLUDE = [
	{ model: Categoria, as: "categoria", attributes: ["codCategoria", "nome", "descricao"] },
	{ model: Marca, as: "marca", attributes: ["codMarca", "nome", "pais"] },
	{ model: Estoque, as: "estoque", attributes: ["codEstoque", "quantidade", "quantidadeMinima"] }
]

const ORDENACOES = {
	nome: [["nome", "ASC"]],
	preco_asc: [["preco", "ASC"]],
	preco_desc: [["preco", "DESC"]]
}

// ---------- auxiliares ----------

// Deixa o produto pronto para o front:
// - o MySQL devolve DECIMAL como texto ("48900.00"), aqui vira número
// - "disponivel" é o saldo do estoque (o front bloqueia a venda quando é zero)
// - "imagens" sempre sai como lista
function formatar(produto) {
	const dados = produto.toJSON()
	dados.preco = Number(dados.preco)
	dados.disponivel = dados.estoque ? dados.estoque.quantidade : 0

	// alguns drivers devolvem o campo JSON como texto
	if (typeof dados.imagens === "string") {
		try {
			dados.imagens = JSON.parse(dados.imagens)
		} catch {
			dados.imagens = []
		}
	}
	if (!Array.isArray(dados.imagens)) {
		dados.imagens = dados.imagemUrl ? [dados.imagemUrl] : []
	}

	return dados
}

function precoValido(valor) {
	return !isNaN(Number(valor)) && Number(valor) > 0
}

// Confere categoria, marca, preço, faixa e imagens (só os que vieram no body)
async function validarDados(dados) {
	if (dados.codCategoria !== undefined && !(await Categoria.findByPk(dados.codCategoria))) {
		throw new AppError("categoria informada nao existe")
	}
	if (dados.codMarca !== undefined && !(await Marca.findByPk(dados.codMarca))) {
		throw new AppError("marca informada nao existe")
	}
	if (dados.preco !== undefined && !precoValido(dados.preco)) {
		throw new AppError("preco invalido")
	}
	if (dados.faixa !== undefined && !FAIXAS.includes(dados.faixa)) {
		throw new AppError("faixa invalida (BASICO, MEDIO ou LUXO)")
	}
	if (dados.movimento !== undefined && !MOVIMENTOS.includes(dados.movimento)) {
		throw new AppError("movimento invalido (AUTOMATICO, MANUAL ou QUARTZO)")
	}
	// diâmetro e resistência à água são opcionais, mas se vierem precisam ser inteiros >= 0
	for (const campo of ["diametroMm", "resistenciaAgua"]) {
		const valor = dados[campo]
		if (valor !== undefined && valor !== null && valor !== "") {
			if (!Number.isInteger(Number(valor)) || Number(valor) < 0) {
				throw new AppError(`${campo} deve ser um numero inteiro maior ou igual a zero`)
			}
		}
	}
	if (dados.imagens !== undefined && dados.imagens !== null) {
		const listaDeTextos = Array.isArray(dados.imagens) && dados.imagens.every((url) => typeof url === "string")
		if (!listaDeTextos) {
			throw new AppError("imagens deve ser uma lista de URLs")
		}
	}
}

async function buscarProdutoCompleto(id) {
	return Produto.findByPk(id, { include: INCLUDE })
}

// ---------- produtos ----------

// Vitrine: só os ativos, em ordem alfabética
async function listar() {
	const produtos = await Produto.findAll({
		where: { ativo: true },
		include: INCLUDE,
		order: [["nome", "ASC"]]
	})
	return produtos.map(formatar)
}

// Painel admin: todos, inclusive os desativados, do mais novo para o mais antigo
async function listarTodos() {
	const produtos = await Produto.findAll({
		include: INCLUDE,
		order: [["codProduto", "DESC"]]
	})
	return produtos.map(formatar)
}

// Filtros (todos opcionais, vêm da query string):
// ?nome=  ?categoria=  ?marca=  ?faixa=  ?min=&max=  ?ordem=nome|preco_asc|preco_desc
async function buscar({ nome, categoria, marca, faixa, min, max, ordem }) {
	const where = { ativo: true }

	if (nome) where.nome = { [Op.like]: `%${nome}%` }
	if (categoria) where.codCategoria = categoria
	if (marca) where.codMarca = marca
	if (faixa) where.faixa = faixa

	if (min || max) {
		where.preco = {}
		if (min) where.preco[Op.gte] = Number(min)
		if (max) where.preco[Op.lte] = Number(max)
	}

	const produtos = await Produto.findAll({
		where,
		include: INCLUDE,
		order: ORDENACOES[ordem] || ORDENACOES.nome
	})
	return produtos.map(formatar)
}

async function consultar(id) {
	const produto = await buscarProdutoCompleto(id)
	if (!produto) {
		throw new AppError("produto nao encontrado", 404)
	}
	return formatar(produto)
}

// Cria o produto e já cria a linha de estoque dele (com a quantidade inicial, se vier)
async function cadastrar(body) {
	const dados = escolherCampos(body, CAMPOS)
	if (OBRIGATORIOS.some((campo) => estaVazio(dados[campo]))) {
		throw new AppError(`preencha: ${OBRIGATORIOS.join(", ")}`)
	}

	const quantidade = Number(body.quantidade || 0)
	if (!Number.isInteger(quantidade) || quantidade < 0) {
		throw new AppError("quantidade inicial invalida")
	}

	const codProduto = await conn.transaction(async (t) => {
		await validarDados(dados)

		if (await Produto.findOne({ where: { referencia: dados.referencia }, transaction: t })) {
			throw new AppError("ja existe produto com esta referencia", 409)
		}

		const produto = await Produto.create(dados, { transaction: t })
		await Estoque.create({ codProduto: produto.codProduto, quantidade }, { transaction: t })
		return produto.codProduto
	})

	return formatar(await buscarProdutoCompleto(codProduto))
}

// completo = true é o PUT (todos os obrigatórios); false é o PATCH
async function atualizar(id, body, completo) {
	const dados = escolherCampos(body, CAMPOS)

	if (completo && OBRIGATORIOS.some((campo) => estaVazio(dados[campo]))) {
		throw new AppError(`PUT exige: ${OBRIGATORIOS.join(", ")}`)
	}
	if (Object.keys(dados).length === 0) {
		throw new AppError("nenhum campo para atualizar")
	}

	const produto = await Produto.findByPk(id)
	if (!produto) {
		throw new AppError("produto nao encontrado", 404)
	}

	await validarDados(dados)

	if (dados.referencia !== undefined) {
		const outroComEssaReferencia = await Produto.findOne({
			where: { referencia: dados.referencia, codProduto: { [Op.ne]: produto.codProduto } }
		})
		if (outroComEssaReferencia) {
			throw new AppError("ja existe outro produto com esta referencia", 409)
		}
	}

	await produto.update(dados)
	return formatar(await buscarProdutoCompleto(produto.codProduto))
}

// Produto que já foi vendido não pode sumir (o histórico de pedidos aponta para ele):
// nesse caso ele só é arquivado (ativo = false). Se nunca foi vendido, é apagado de verdade.
async function excluir(id) {
	const produto = await Produto.findByPk(id)
	if (!produto) {
		throw new AppError("produto nao encontrado", 404)
	}

	const vendas = await ItemPedido.count({ where: { codProduto: produto.codProduto } })
	if (vendas > 0) {
		await produto.update({ ativo: false })
		return { message: "produto ja vendido: arquivado (inativo) para preservar o historico" }
	}

	await produto.destroy()
	return { message: "produto removido" }
}

module.exports = {
	listar,
	listarTodos,
	buscar,
	consultar,
	cadastrar,
	atualizar,
	excluir
}
