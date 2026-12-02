const express = require("express")
const enderecoController = require("../controller/endereco.controller")
const { autenticar } = require("../middleware/auth.middleware")

const router = express.Router()

// logado (cada usuário só vê e mexe nos próprios endereços)
router.get("/", autenticar, enderecoController.listar)
router.post("/", autenticar, enderecoController.cadastrar)
router.put("/:id", autenticar, enderecoController.atualizar)
router.patch("/:id", autenticar, enderecoController.atualizarParcial)
router.delete("/:id", autenticar, enderecoController.excluir)

module.exports = router
