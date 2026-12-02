const pedidoService = require("../services/pedido.service")
const tratarErro = require("../utils/tratarErro")

// GET /pedidos/regras-desconto (público) - faixas do desconto progressivo e % do PIX
async function regrasDesconto(req, res) {
	res.status(200).json(pedidoService.regrasDesconto())
}

// POST /pedidos/simular (público) - resumo do carrinho calculado no servidor, sem gravar
async function simular(req, res) {
	try {
		const resumo = await pedidoService.simular(req.body || {})
		res.status(200).json(resumo)
	} catch (err) {
		tratarErro(res, err, "erro ao calcular o carrinho")
	}
}

// POST /pedidos (logado) - fecha o carrinho
async function criar(req, res) {
	try {
		const pedido = await pedidoService.criar(req.usuario.codUsuario, req.body || {})
		res.status(201).json(pedido)
	} catch (err) {
		tratarErro(res, err, "erro ao finalizar pedido")
	}
}

// GET /pedidos/meus-pedidos (logado)
async function meusPedidos(req, res) {
	try {
		const pedidos = await pedidoService.meusPedidos(req.usuario.codUsuario)
		res.status(200).json(pedidos)
	} catch (err) {
		tratarErro(res, err, "erro ao listar pedidos")
	}
}

// GET /pedidos (admin) - toda a movimentação de vendas
async function listar(req, res) {
	try {
		const pedidos = await pedidoService.listar()
		res.status(200).json(pedidos)
	} catch (err) {
		tratarErro(res, err, "erro ao listar pedidos")
	}
}

// GET /pedidos/:id (dono do pedido ou admin)
async function consultar(req, res) {
	try {
		const pedido = await pedidoService.consultar(req.usuario, req.params.id)
		res.status(200).json(pedido)
	} catch (err) {
		tratarErro(res, err, "erro ao consultar pedido")
	}
}

// PUT e PATCH /pedidos/:id (admin) - altera o status
async function atualizarStatus(req, res) {
	try {
		const pedido = await pedidoService.atualizarStatus(req.params.id, req.body || {})
		res.status(200).json(pedido)
	} catch (err) {
		tratarErro(res, err, "erro ao atualizar pedido")
	}
}

// DELETE /pedidos/:id (admin) - só pedidos cancelados
async function excluir(req, res) {
	try {
		await pedidoService.excluir(req.params.id)
		res.status(200).json({ message: "pedido removido" })
	} catch (err) {
		tratarErro(res, err, "erro ao deletar pedido")
	}
}

module.exports = {
	regrasDesconto,
	simular,
	criar,
	meusPedidos,
	listar,
	consultar,
	atualizarStatus,
	excluir
}
