const express = require("express")
const marcaController = require("../controller/marca.controller")
const { autenticar, apenasAdmin } = require("../middleware/auth.middleware")

const router = express.Router()

// público
router.get("/", marcaController.listar)
router.get("/:id", marcaController.consultar)

// admin
router.post("/", autenticar, apenasAdmin, marcaController.cadastrar)
router.put("/:id", autenticar, apenasAdmin, marcaController.atualizar)
router.patch("/:id", autenticar, apenasAdmin, marcaController.atualizarParcial)
router.delete("/:id", autenticar, apenasAdmin, marcaController.excluir)

module.exports = router
