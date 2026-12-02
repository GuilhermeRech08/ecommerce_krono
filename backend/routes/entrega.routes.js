const express = require("express")
const entregaController = require("../controller/entrega.controller")
const { autenticar, apenasAdmin } = require("../middleware/auth.middleware")

const router = express.Router()

// admin
router.get("/", autenticar, apenasAdmin, entregaController.listar)
router.get("/:id", autenticar, apenasAdmin, entregaController.consultar)
router.post("/", autenticar, apenasAdmin, entregaController.cadastrar)
router.put("/:id", autenticar, apenasAdmin, entregaController.atualizar)
router.patch("/:id", autenticar, apenasAdmin, entregaController.atualizarParcial)
router.delete("/:id", autenticar, apenasAdmin, entregaController.excluir)

module.exports = router
