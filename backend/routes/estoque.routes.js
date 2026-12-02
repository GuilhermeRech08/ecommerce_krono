const express = require("express")
const estoqueController = require("../controller/estoque.controller")
const { autenticar, apenasAdmin } = require("../middleware/auth.middleware")

const router = express.Router()

// admin
router.get("/", autenticar, apenasAdmin, estoqueController.listar)
router.get("/:id", autenticar, apenasAdmin, estoqueController.consultar)
router.post("/", autenticar, apenasAdmin, estoqueController.movimentar)
router.put("/:id", autenticar, apenasAdmin, estoqueController.atualizar)
router.patch("/:id", autenticar, apenasAdmin, estoqueController.atualizarParcial)
router.delete("/:id", autenticar, apenasAdmin, estoqueController.excluir)

module.exports = router
