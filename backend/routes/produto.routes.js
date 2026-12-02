const express = require("express")
const produtoController = require("../controller/produto.controller")
const { autenticar, apenasAdmin } = require("../middleware/auth.middleware")

const router = express.Router()

// público
// "/buscar" vem antes de "/:id", senão "buscar" seria lido como id
router.get("/", produtoController.listar)
router.get("/buscar", produtoController.buscar)
router.get("/:id", produtoController.consultar)

// admin
router.get("/admin/todos", autenticar, apenasAdmin, produtoController.listarTodos)
router.post("/", autenticar, apenasAdmin, produtoController.cadastrar)
router.put("/:id", autenticar, apenasAdmin, produtoController.atualizar)
router.patch("/:id", autenticar, apenasAdmin, produtoController.atualizarParcial)
router.delete("/:id", autenticar, apenasAdmin, produtoController.excluir)

module.exports = router
