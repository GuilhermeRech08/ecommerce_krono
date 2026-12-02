const AppError = require("./AppError")

// Usado no catch dos controllers: erro de regra de negócio vira a resposta certa,
// qualquer outro erro vira 500 (com a mensagem daquela operação) e é mostrado no console.
function tratarErro(res, err, mensagemPadrao = "erro interno no servidor") {
	if (err instanceof AppError) {
		return res.status(err.status).json({ message: err.message })
	}

	console.log(err)
	return res.status(500).json({ message: mensagemPadrao })
}

module.exports = tratarErro
