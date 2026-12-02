const categoriaService = require("../services/categoria.service")
const tratarErro = require("../utils/tratarErro")

// GET /categorias
async function listar(req, res) {
	try {
		const categorias = await categoriaService.listar()
		res.status(200).json(categorias)
	} catch (err) {
		tratarErro(res, err, "erro ao listar categoria")
	}
}

// GET /categorias/buscar?nome=
async function buscar(req, res) {
	try {
		const categorias = await categoriaService.buscar(req.query.nome)
		res.status(200).json(categorias)
	} catch (err) {
		tratarErro(res, err, "erro ao buscar categoria")
	}
}

// GET /categorias/:id
async function consultar(req, res) {
	try {
		const categoria = await categoriaService.consultar(req.params.id)
		res.status(200).json(categoria)
	} catch (err) {
		tratarErro(res, err, "erro ao consultar categoria")
	}
}

// POST /categorias (admin)
async function cadastrar(req, res) {
	try {
		const categoria = await categoriaService.cadastrar(req.body)
		res.status(201).json(categoria)
	} catch (err) {
		tratarErro(res, err, "erro ao cadastrar categoria")
	}
}

// PUT /categorias/:id (admin)
async function atualizar(req, res) {
	try {
		const categoria = await categoriaService.atualizar(req.params.id, req.body, true)
		res.status(200).json(categoria)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar categoria")
	}
}

// PATCH /categorias/:id (admin)
async function atualizarParcial(req, res) {
	try {
		const categoria = await categoriaService.atualizar(req.params.id, req.body, false)
		res.status(200).json(categoria)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar categoria")
	}
}

// DELETE /categorias/:id (admin)
async function excluir(req, res) {
	try {
		await categoriaService.excluir(req.params.id)
		res.status(200).json({ message: "categoria removido(a)" })
	} catch (err) {
		tratarErro(res, err, "erro ao deletar categoria")
	}
}

module.exports = {
	listar,
	buscar,
	consultar,
	cadastrar,
	atualizar,
	atualizarParcial,
	excluir
}
