const entregaService = require("../services/entrega.service")
const tratarErro = require("../utils/tratarErro")

// GET /entregas (admin)
async function listar(req, res) {
	try {
		const entregas = await entregaService.listar()
		res.status(200).json(entregas)
	} catch (err) {
		tratarErro(res, err, "erro ao listar entregas")
	}
}

// GET /entregas/:id (admin)
async function consultar(req, res) {
	try {
		const entrega = await entregaService.consultar(req.params.id)
		res.status(200).json(entrega)
	} catch (err) {
		tratarErro(res, err, "erro ao consultar entrega")
	}
}

// POST /entregas (admin)
async function cadastrar(req, res) {
	try {
		const entrega = await entregaService.cadastrar(req.body || {})
		res.status(201).json(entrega)
	} catch (err) {
		tratarErro(res, err, "erro ao cadastrar entrega")
	}
}

// PUT /entregas/:id (admin)
async function atualizar(req, res) {
	try {
		const entrega = await entregaService.atualizar(req.params.id, req.body, true)
		res.status(200).json(entrega)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar entrega")
	}
}

// PATCH /entregas/:id (admin)
async function atualizarParcial(req, res) {
	try {
		const entrega = await entregaService.atualizar(req.params.id, req.body, false)
		res.status(200).json(entrega)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar entrega")
	}
}

// DELETE /entregas/:id (admin)
async function excluir(req, res) {
	try {
		await entregaService.excluir(req.params.id)
		res.status(200).json({ message: "entrega removida" })
	} catch (err) {
		tratarErro(res, err, "erro ao deletar entrega")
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
