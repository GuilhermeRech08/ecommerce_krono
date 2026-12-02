const express = require("express")
const categoriaController = require("../controller/categoria.controller")
const { autenticar, apenasAdmin } = require("../middleware/auth.middleware")

const router = express.Router()

// público (o front usa para montar as abas da loja)
// "/buscar" vem antes de "/:id", senão "buscar" seria lido como id
router.get("/", categoriaController.listar)
router.get("/buscar", categoriaController.buscar)
router.get("/:id", categoriaController.consultar)

// admin
router.post("/", autenticar, apenasAdmin, categoriaController.cadastrar)
router.put("/:id", autenticar, apenasAdmin, categoriaController.atualizar)
router.patch("/:id", autenticar, apenasAdmin, categoriaController.atualizarParcial)
router.delete("/:id", autenticar, apenasAdmin, categoriaController.excluir)

module.exports = router
