require("dotenv").config()
const jwt = require("jsonwebtoken")

const JWT_SECRET = process.env.JWT_SECRET || "segredo-dev"

// Confere se o usuário está logado.
// Espera o header: Authorization: Bearer <token>
function autenticar(req, res, next) {
	const authHeader = req.headers.authorization || ""
	const [tipo, token] = authHeader.split(" ")

	if (tipo !== "Bearer" || !token) {
		return res.status(401).json({ message: "Token ausente. Faca login." })
	}

	try {
		// Fica disponível nos controllers: req.usuario.codUsuario, req.usuario.nome e req.usuario.perfil
		req.usuario = jwt.verify(token, JWT_SECRET)
		next()
	} catch (err) {
		return res.status(401).json({ message: "Token invalido ou expirado." })
	}
}

// Só deixa passar administradores. Usar sempre DEPOIS do autenticar.
function apenasAdmin(req, res, next) {
	if (!req.usuario || req.usuario.perfil !== "ADMIN") {
		return res.status(403).json({ message: "Acesso restrito a administradores." })
	}
	next()
}

module.exports = {
	autenticar,
	apenasAdmin,
	JWT_SECRET
}
