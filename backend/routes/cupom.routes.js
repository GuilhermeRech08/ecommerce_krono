const express = require("express")
const cupomController = require("../controller/cupom.controller")
const { autenticar, apenasAdmin } = require("../middleware/auth.middleware")

const router = express.Router()

// público: o carrinho valida o cupom antes do login
router.post("/validar", cupomController.validar)

// admin
// "/buscar" vem antes de "/:id", senão "buscar" seria lido como id
router.get("/", autenticar, apenasAdmin, cupomController.listar)
router.get("/buscar", autenticar, apenasAdmin, cupomController.buscar)
router.get("/:id", autenticar, apenasAdmin, cupomController.consultar)
router.post("/", autenticar, apenasAdmin, cupomController.cadastrar)
router.put("/:id", autenticar, apenasAdmin, cupomController.atualizar)
router.patch("/:id", autenticar, apenasAdmin, cupomController.atualizarParcial)
router.delete("/:id", autenticar, apenasAdmin, cupomController.excluir)

module.exports = router
