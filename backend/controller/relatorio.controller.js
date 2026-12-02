const relatorioService = require("../services/relatorio.service")
const tratarErro = require("../utils/tratarErro")

// GET /relatorios/vendas (admin)
async function vendas(req, res) {
	try {
		const relatorio = await relatorioService.vendas()
		res.status(200).json(relatorio)
	} catch (err) {
		tratarErro(res, err, "erro ao gerar relatorio de vendas")
	}
}

// GET /relatorios/estoque (admin)
async function estoque(req, res) {
	try {
		const relatorio = await relatorioService.estoque()
		res.status(200).json(relatorio)
	} catch (err) {
		tratarErro(res, err, "erro ao gerar relatorio de estoque")
	}
}

module.exports = {
	vendas,
	estoque
}
