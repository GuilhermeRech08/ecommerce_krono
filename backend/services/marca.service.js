const { Op } = require("sequelize")
const { Marca } = require("../models/rel")
const AppError = require("../utils/AppError")
const { estaVazio, escolherCampos, ehErroDeVinculo } = require("../utils/campos")

const CAMPOS = ["nome", "pais", "descricao"]

// ---------- auxiliares ----------

async function buscarMarca(id) {
	const marca = await Marca.findByPk(id)
	if (!marca) {
		throw new AppError("marca nao encontrado(a)", 404)
	}
	return marca
}

// Não deixa duas marcas com o mesmo nome (idIgnorado = a própria marca, na edição)
async function garantirNomeLivre(nome, idIgnorado = null) {
	if (nome === undefined) return

	const where = { nome }
	if (idIgnorado) {
		where.codMarca = { [Op.ne]: idIgnorado }
	}

	if (await Marca.findOne({ where })) {
		const mensagem = idIgnorado
			? "ja existe outro(a) marca com este nome"
			: "ja existe marca com este nome"
		throw new AppError(mensagem, 409)
	}
}

// ---------- marcas ----------

async function listar() {
	return Marca.findAll({ order: [["nome", "ASC"]] })
}

async function consultar(id) {
	return buscarMarca(id)
}

async function cadastrar(body) {
	const dados = escolherCampos(body, CAMPOS)
	if (estaVazio(dados.nome)) {
		throw new AppError("preencha: nome")
	}

	await garantirNomeLivre(dados.nome)
	return Marca.create(dados)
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

	const marca = await buscarMarca(id)
	await garantirNomeLivre(dados.nome, marca.codMarca)

	await marca.update(dados)
	return marca
}

// Marca com produtos não pode ser apagada
async function excluir(id) {
	const marca = await buscarMarca(id)
	try {
		await marca.destroy()
	} catch (err) {
		if (ehErroDeVinculo(err)) {
			throw new AppError("marca esta em uso e nao pode ser removido(a)", 409)
		}
		throw err
	}
}

module.exports = {
	listar,
	consultar,
	cadastrar,
	atualizar,
	excluir
}
