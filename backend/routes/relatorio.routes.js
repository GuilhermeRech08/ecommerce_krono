const express = require("express")
const relatorioController = require("../controller/relatorio.controller")
const { autenticar, apenasAdmin } = require("../middleware/auth.middleware")

const router = express.Router()

// admin: dados dos gráficos do painel
router.get("/vendas", autenticar, apenasAdmin, relatorioController.vendas)
router.get("/estoque", autenticar, apenasAdmin, relatorioController.estoque)

module.exports = router
