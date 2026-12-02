const authService = require("../services/auth.service")
const tratarErro = require("../utils/tratarErro")

// POST /login
async function login(req, res) {
	try {
		const usuario = await authService.login(req.body || {})
		res.status(200).json(usuario)
	} catch (err) {
		tratarErro(res, err, "erro ao fazer login")
	}
}

module.exports = {
	login
}
