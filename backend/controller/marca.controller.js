const marcaService = require("../services/marca.service")
const tratarErro = require("../utils/tratarErro")

// GET /marcas
async function listar(req, res) {
	try {
		const marcas = await marcaService.listar()
		res.status(200).json(marcas)
	} catch (err) {
		tratarErro(res, err, "erro ao listar marca")
	}
}

// GET /marcas/:id
async function consultar(req, res) {
	try {
		const marca = await marcaService.consultar(req.params.id)
		res.status(200).json(marca)
	} catch (err) {
		tratarErro(res, err, "erro ao consultar marca")
	}
}

// POST /marcas (admin)
async function cadastrar(req, res) {
	try {
		const marca = await marcaService.cadastrar(req.body)
		res.status(201).json(marca)
	} catch (err) {
		tratarErro(res, err, "erro ao cadastrar marca")
	}
}

// PUT /marcas/:id (admin)
async function atualizar(req, res) {
	try {
		const marca = await marcaService.atualizar(req.params.id, req.body, true)
		res.status(200).json(marca)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar marca")
	}
}

// PATCH /marcas/:id (admin)
async function atualizarParcial(req, res) {
	try {
		const marca = await marcaService.atualizar(req.params.id, req.body, false)
		res.status(200).json(marca)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar marca")
	}
}

// DELETE /marcas/:id (admin)
async function excluir(req, res) {
	try {
		await marcaService.excluir(req.params.id)
		res.status(200).json({ message: "marca removido(a)" })
	} catch (err) {
		tratarErro(res, err, "erro ao deletar marca")
	}
}

module.exports = {
	listar,
	consultar,
	cadastrar,
	atualizar,
	atualizarParcial,
	excluir
}
