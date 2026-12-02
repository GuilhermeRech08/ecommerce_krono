const cupomService = require("../services/cupom.service")
const tratarErro = require("../utils/tratarErro")

// POST /cupons/validar (público) - o carrinho mostra o desconto antes do login
async function validar(req, res) {
	try {
		const resultado = await cupomService.validar(req.body || {})
		res.status(200).json(resultado)
	} catch (err) {
		tratarErro(res, err, "erro ao validar cupom")
	}
}

// GET /cupons (admin)
async function listar(req, res) {
	try {
		const cupons = await cupomService.listar()
		res.status(200).json(cupons)
	} catch (err) {
		tratarErro(res, err, "erro ao listar cupom")
	}
}

// GET /cupons/buscar?nome= (admin)
async function buscar(req, res) {
	try {
		const cupons = await cupomService.buscar(req.query.nome)
		res.status(200).json(cupons)
	} catch (err) {
		tratarErro(res, err, "erro ao buscar cupom")
	}
}

// GET /cupons/:id (admin)
async function consultar(req, res) {
	try {
		const cupom = await cupomService.consultar(req.params.id)
		res.status(200).json(cupom)
	} catch (err) {
		tratarErro(res, err, "erro ao consultar cupom")
	}
}

// POST /cupons (admin)
async function cadastrar(req, res) {
	try {
		const cupom = await cupomService.cadastrar(req.body)
		res.status(201).json(cupom)
	} catch (err) {
		tratarErro(res, err, "erro ao cadastrar cupom")
	}
}

// PUT /cupons/:id (admin)
async function atualizar(req, res) {
	try {
		const cupom = await cupomService.atualizar(req.params.id, req.body, true)
		res.status(200).json(cupom)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar cupom")
	}
}

// PATCH /cupons/:id (admin)
async function atualizarParcial(req, res) {
	try {
		const cupom = await cupomService.atualizar(req.params.id, req.body, false)
		res.status(200).json(cupom)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar cupom")
	}
}

// DELETE /cupons/:id (admin)
async function excluir(req, res) {
	try {
		await cupomService.excluir(req.params.id)
		res.status(200).json({ message: "cupom removido(a)" })
	} catch (err) {
		tratarErro(res, err, "erro ao deletar cupom")
	}
}

module.exports = {
	validar,
	listar,
	buscar,
	consultar,
	cadastrar,
	atualizar,
	atualizarParcial,
	excluir
}
