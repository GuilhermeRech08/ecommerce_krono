const express = require("express")
const usuarioController = require("../controller/usuario.controller")
const { autenticar, apenasAdmin } = require("../middleware/auth.middleware")

const router = express.Router()

// público: criar conta
router.post("/", usuarioController.cadastrar)

// "/perfil" e "/buscar" vêm antes de "/:id", senão seriam lidos como id
router.get("/perfil", autenticar, usuarioController.perfil)
router.get("/buscar", autenticar, apenasAdmin, usuarioController.buscar)

// admin
router.get("/", autenticar, apenasAdmin, usuarioController.listar)

// logado (o próprio usuário ou admin; a permissão é conferida no service)
router.get("/:id", autenticar, usuarioController.consultar)
router.put("/:id", autenticar, usuarioController.atualizar)
router.patch("/:id", autenticar, usuarioController.atualizarParcial)

// admin
router.delete("/:id", autenticar, apenasAdmin, usuarioController.excluir)

module.exports = router
