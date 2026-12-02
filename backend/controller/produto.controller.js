const produtoService = require("../services/produto.service")
const tratarErro = require("../utils/tratarErro")

// GET /produtos (público: só os ativos)
async function listar(req, res) {
	try {
		const produtos = await produtoService.listar()
		res.status(200).json(produtos)
	} catch (err) {
		tratarErro(res, err, "erro ao listar produtos")
	}
}

// GET /produtos/admin/todos (admin: inclui os desativados)
async function listarTodos(req, res) {
	try {
		const produtos = await produtoService.listarTodos()
		res.status(200).json(produtos)
	} catch (err) {
		tratarErro(res, err, "erro ao listar produtos")
	}
}

// GET /produtos/buscar?nome=&categoria=&marca=&faixa=&min=&max=&ordem=
async function buscar(req, res) {
	try {
		const produtos = await produtoService.buscar(req.query)
		res.status(200).json(produtos)
	} catch (err) {
		tratarErro(res, err, "erro ao buscar produtos")
	}
}

// GET /produtos/:id
async function consultar(req, res) {
	try {
		const produto = await produtoService.consultar(req.params.id)
		res.status(200).json(produto)
	} catch (err) {
		tratarErro(res, err, "erro ao consultar produto")
	}
}

// POST /produtos (admin) - aceita "quantidade" para o estoque inicial
async function cadastrar(req, res) {
	try {
		const produto = await produtoService.cadastrar(req.body || {})
		res.status(201).json(produto)
	} catch (err) {
		tratarErro(res, err, "erro ao cadastrar produto")
	}
}

// PUT /produtos/:id (admin)
async function atualizar(req, res) {
	try {
		const produto = await produtoService.atualizar(req.params.id, req.body, true)
		res.status(200).json(produto)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar produto")
	}
}

// PATCH /produtos/:id (admin)
async function atualizarParcial(req, res) {
	try {
		const produto = await produtoService.atualizar(req.params.id, req.body, false)
		res.status(200).json(produto)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar produto")
	}
}

// DELETE /produtos/:id (admin) - se já foi vendido, só arquiva
async function excluir(req, res) {
	try {
		const resultado = await produtoService.excluir(req.params.id)
		res.status(200).json(resultado)
	} catch (err) {
		tratarErro(res, err, "erro ao deletar produto")
	}
}

module.exports = {
	listar,
	listarTodos,
	buscar,
	consultar,
	cadastrar,
	atualizar,
	atualizarParcial,
	excluir
}
