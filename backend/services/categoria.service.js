const { Op } = require("sequelize")
const { Categoria } = require("../models/rel")
const AppError = require("../utils/AppError")
const { estaVazio, escolherCampos, ehErroDeVinculo } = require("../utils/campos")

const CAMPOS = ["nome", "descricao"]

// ---------- auxiliares ----------

async function buscarCategoria(id) {
	const categoria = await Categoria.findByPk(id)
	if (!categoria) {
		throw new AppError("categoria nao encontrado(a)", 404)
	}
	return categoria
}

// Não deixa duas categorias com o mesmo nome (idIgnorado = a própria categoria, na edição)
async function garantirNomeLivre(nome, idIgnorado = null) {
	if (nome === undefined) return

	const where = { nome }
	if (idIgnorado) {
		where.codCategoria = { [Op.ne]: idIgnorado }
	}

	if (await Categoria.findOne({ where })) {
		const mensagem = idIgnorado
			? "ja existe outro(a) categoria com este nome"
			: "ja existe categoria com este nome"
		throw new AppError(mensagem, 409)
	}
}

// ---------- categorias ----------

// Em ordem alfabética (é a ordem das abas da loja)
async function listar() {
	return Categoria.findAll({ order: [["nome", "ASC"]] })
}

// GET /categorias/buscar?nome=
async function buscar(nome = "") {
	return Categoria.findAll({
		where: { nome: { [Op.like]: `%${nome}%` } },
		order: [["nome", "ASC"]]
	})
}

async function consultar(id) {
	return buscarCategoria(id)
}

async function cadastrar(body) {
	const dados = escolherCampos(body, CAMPOS)
	if (estaVazio(dados.nome)) {
		throw new AppError("preencha: nome")
	}

	await garantirNomeLivre(dados.nome)
	return Categoria.create(dados)
}

// completo = true é o PUT (nome obrigatório); false é o PATCH (só o que veio)
async function atualizar(id, body, completo) {
	const dados = escolherCampos(body, CAMPOS)

	if (completo && estaVazio(dados.nome)) {
		throw new AppError("PUT exige todos os campos obrigatorios: nome")
	}
	if (!completo && Object.keys(dados).length === 0) {
		throw new AppError("envie ao menos um campo para atualizar")
	}

	const categoria = await buscarCategoria(id)
	await garantirNomeLivre(dados.nome, categoria.codCategoria)

	await categoria.update(dados)
	return categoria
}

// Categoria com produtos não pode ser apagada
async function excluir(id) {
	const categoria = await buscarCategoria(id)
	try {
		await categoria.destroy()
	} catch (err) {
		if (ehErroDeVinculo(err)) {
			throw new AppError("categoria esta em uso e nao pode ser removido(a)", 409)
		}
		throw err
	}
}

module.exports = {
	listar,
	buscar,
	consultar,
	cadastrar,
	atualizar,
	excluir
}
