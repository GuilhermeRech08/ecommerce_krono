const usuarioService = require("../services/usuario.service")
const tratarErro = require("../utils/tratarErro")

// POST /usuarios (público) - cria o cliente e o endereço principal
async function cadastrar(req, res) {
	try {
		const resultado = await usuarioService.cadastrar(req.body || {})
		res.status(201).json(resultado)
	} catch (err) {
		tratarErro(res, err, "erro ao cadastrar usuario")
	}
}

// GET /usuarios/perfil - dados do usuário logado
async function perfil(req, res) {
	try {
		const usuario = await usuarioService.perfil(req.usuario.codUsuario)
		res.status(200).json(usuario)
	} catch (err) {
		tratarErro(res, err, "erro ao consultar perfil")
	}
}

// GET /usuarios (admin)
async function listar(req, res) {
	try {
		const usuarios = await usuarioService.listar()
		res.status(200).json(usuarios)
	} catch (err) {
		tratarErro(res, err, "erro ao listar usuarios")
	}
}

// GET /usuarios/buscar?nome= (admin)
async function buscar(req, res) {
	try {
		const usuarios = await usuarioService.buscar(req.query.nome)
		res.status(200).json(usuarios)
	} catch (err) {
		tratarErro(res, err, "erro ao buscar usuarios")
	}
}

// GET /usuarios/:id (o próprio usuário ou admin)
async function consultar(req, res) {
	try {
		const usuario = await usuarioService.consultar(req.usuario, req.params.id)
		res.status(200).json(usuario)
	} catch (err) {
		tratarErro(res, err, "erro ao consultar usuario")
	}
}

// PUT /usuarios/:id - troca todos os dados
async function atualizar(req, res) {
	try {
		const usuario = await usuarioService.atualizar(req.usuario, req.params.id, req.body || {}, true)
		res.status(200).json(usuario)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar usuario")
	}
}

// PATCH /usuarios/:id - troca só o que veio
async function atualizarParcial(req, res) {
	try {
		const usuario = await usuarioService.atualizar(req.usuario, req.params.id, req.body || {}, false)
		res.status(200).json(usuario)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar usuario")
	}
}

// DELETE /usuarios/:id (admin)
async function excluir(req, res) {
	try {
		await usuarioService.excluir(req.params.id)
		res.status(200).json({ message: "usuario removido" })
	} catch (err) {
		tratarErro(res, err, "erro ao deletar usuario")
	}
}

module.exports = {
	cadastrar,
	perfil,
	listar,
	buscar,
	consultar,
	atualizar,
	atualizarParcial,
	excluir
}
