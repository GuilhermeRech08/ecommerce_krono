const express = require("express")
const pedidoController = require("../controller/pedido.controller")
const { autenticar, apenasAdmin } = require("../middleware/auth.middleware")

const router = express.Router()

// público: o carrinho mostra os descontos antes do login
// (vêm antes de "/:id", que exige login, senão "regras-desconto" seria lido como id)
router.get("/regras-desconto", pedidoController.regrasDesconto)
router.post("/simular", pedidoController.simular)

// logado
// "/meus-pedidos" vem antes de "/:id", senão seria lido como id
router.post("/", autenticar, pedidoController.criar)
router.get("/meus-pedidos", autenticar, pedidoController.meusPedidos)
router.get("/:id", autenticar, pedidoController.consultar)

// admin
router.get("/", autenticar, apenasAdmin, pedidoController.listar)
router.put("/:id", autenticar, apenasAdmin, pedidoController.atualizarStatus)
router.patch("/:id", autenticar, apenasAdmin, pedidoController.atualizarStatus)
router.delete("/:id", autenticar, apenasAdmin, pedidoController.excluir)

module.exports = router
