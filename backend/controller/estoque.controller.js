const estoqueService = require("../services/estoque.service")
const tratarErro = require("../utils/tratarErro")

// GET /estoque (admin)
async function listar(req, res) {
	try {
		const estoques = await estoqueService.listar()
		res.status(200).json(estoques)
	} catch (err) {
		tratarErro(res, err, "erro ao listar estoque")
	}
}

// GET /estoque/:id (admin)
async function consultar(req, res) {
	try {
		const estoque = await estoqueService.consultar(req.params.id)
		res.status(200).json(estoque)
	} catch (err) {
		tratarErro(res, err, "erro ao consultar estoque")
	}
}

// POST /estoque (admin) - { codProduto, tipo: "ENTRADA" | "SAIDA", quantidade }
async function movimentar(req, res) {
	try {
		const estoque = await estoqueService.movimentar(req.body || {})
		res.status(201).json(estoque)
	} catch (err) {
		tratarErro(res, err, "erro ao movimentar estoque")
	}
}

// PUT /estoque/:id (admin)
async function atualizar(req, res) {
	try {
		const estoque = await estoqueService.atualizar(req.params.id, req.body, true)
		res.status(200).json(estoque)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar estoque")
	}
}

// PATCH /estoque/:id (admin)
async function atualizarParcial(req, res) {
	try {
		const estoque = await estoqueService.atualizar(req.params.id, req.body, false)
		res.status(200).json(estoque)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar estoque")
	}
}

// DELETE /estoque/:id (admin)
async function excluir(req, res) {
	try {
		await estoqueService.excluir(req.params.id)
		res.status(200).json({ message: "registro de estoque removido" })
	} catch (err) {
		tratarErro(res, err, "erro ao deletar estoque")
	}
}

module.exports = {
	listar,
	consultar,
	movimentar,
	atualizar,
	atualizarParcial,
	excluir
}
