const conn = require("../db/conn")
const { Estoque, Produto } = require("../models/rel")
const AppError = require("../utils/AppError")
const { estaVazio, escolherCampos } = require("../utils/campos")

const INCLUDE = [{ model: Produto, as: "produto", attributes: ["codProduto", "nome", "referencia"] }]

// ---------- auxiliares ----------

function inteiroNaoNegativo(valor) {
	return Number.isInteger(Number(valor)) && Number(valor) >= 0
}

async function buscarEstoque(id, opcoes = {}) {
	const estoque = await Estoque.findByPk(id, opcoes)
	if (!estoque) {
		throw new AppError("registro de estoque nao encontrado", 404)
	}
	return estoque
}

// ---------- estoque (admin) ----------

async function listar() {
	return Estoque.findAll({ include: INCLUDE, order: [["codEstoque", "ASC"]] })
}

async function consultar(id) {
	return buscarEstoque(id, { include: INCLUDE })
}

// Entrada ou saída de mercadoria: { codProduto, tipo: "ENTRADA" | "SAIDA", quantidade }
// A linha do estoque fica travada (lock) até o fim, para duas movimentações não se atropelarem.
async function movimentar({ codProduto, tipo, quantidade }) {
	if ([codProduto, tipo, quantidade].some(estaVazio)) {
		throw new AppError("envie codProduto, tipo e quantidade")
	}
	if (!["ENTRADA", "SAIDA"].includes(tipo)) {
		throw new AppError("tipo deve ser 'ENTRADA' ou 'SAIDA'")
	}

	const qtd = Number(quantidade)
	if (!Number.isInteger(qtd) || qtd <= 0) {
		throw new AppError("quantidade deve ser inteiro positivo")
	}

	return conn.transaction(async (t) => {
		const produto = await Produto.findByPk(codProduto, { transaction: t })
		if (!produto) {
			throw new AppError("produto nao encontrado", 404)
		}

		let estoque = await Estoque.findOne({ where: { codProduto }, transaction: t, lock: t.LOCK.UPDATE })
		if (!estoque) {
			estoque = await Estoque.create({ codProduto, quantidade: 0 }, { transaction: t })
		}

		if (tipo === "SAIDA" && estoque.quantidade < qtd) {
			throw new AppError(`saida maior que o saldo (${estoque.quantidade})`)
		}

		const novaQuantidade = tipo === "ENTRADA" ? estoque.quantidade + qtd : estoque.quantidade - qtd
		await estoque.update({ quantidade: novaQuantidade }, { transaction: t })
		return estoque
	})
}

// completo = true é o PUT (quantidade e mínimo); false é o PATCH
async function atualizar(id, body, completo) {
	const dados = escolherCampos(body, ["quantidade", "quantidadeMinima"])

	if (completo && (estaVazio(dados.quantidade) || estaVazio(dados.quantidadeMinima))) {
		throw new AppError("PUT exige quantidade e quantidadeMinima")
	}
	if (Object.keys(dados).length === 0) {
		throw new AppError("nenhum campo para atualizar")
	}
	if (Object.values(dados).some((valor) => !inteiroNaoNegativo(valor))) {
		throw new AppError("valores devem ser inteiros >= 0")
	}

	const estoque = await buscarEstoque(id)
	await estoque.update(dados)
	return estoque
}

async function excluir(id) {
	const estoque = await buscarEstoque(id)
	await estoque.destroy()
}

module.exports = {
	listar,
	consultar,
	movimentar,
	atualizar,
	excluir
}
