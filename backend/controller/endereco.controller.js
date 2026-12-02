const enderecoService = require("../services/endereco.service")
const tratarErro = require("../utils/tratarErro")

// Todas as rotas mexem só nos endereços do usuário logado (req.usuario.codUsuario)

// GET /enderecos
async function listar(req, res) {
	try {
		const enderecos = await enderecoService.listar(req.usuario.codUsuario)
		res.status(200).json(enderecos)
	} catch (err) {
		tratarErro(res, err, "erro ao listar enderecos")
	}
}

// POST /enderecos
async function cadastrar(req, res) {
	try {
		const endereco = await enderecoService.cadastrar(req.usuario.codUsuario, req.body)
		res.status(201).json(endereco)
	} catch (err) {
		tratarErro(res, err, "erro ao cadastrar endereco")
	}
}

// PUT /enderecos/:id
async function atualizar(req, res) {
	try {
		const endereco = await enderecoService.atualizar(req.usuario.codUsuario, req.params.id, req.body, true)
		res.status(200).json(endereco)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar endereco")
	}
}

// PATCH /enderecos/:id
async function atualizarParcial(req, res) {
	try {
		const endereco = await enderecoService.atualizar(req.usuario.codUsuario, req.params.id, req.body, false)
		res.status(200).json(endereco)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar endereco")
	}
}

// DELETE /enderecos/:id
async function excluir(req, res) {
	try {
		await enderecoService.excluir(req.usuario.codUsuario, req.params.id)
		res.status(200).json({ message: "endereco removido" })
	} catch (err) {
		tratarErro(res, err, "erro ao deletar endereco")
	}
}

module.exports = {
	listar,
	cadastrar,
	atualizar,
	atualizarParcial,
	excluir
}
