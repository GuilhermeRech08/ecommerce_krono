const bcrypt = require("bcrypt")
const jwt = require("jsonwebtoken")
const { Usuario } = require("../models/rel")
const { JWT_SECRET } = require("../middleware/auth.middleware")
const AppError = require("../utils/AppError")

// Confere e-mail e senha e devolve os dados do usuário junto com o token JWT (válido por 3h)
async function login({ email, senha }) {
	if (!email || !senha) {
		throw new AppError("Preencha email e senha para entrar.")
	}

	const usuario = await Usuario.findOne({
		where: { email: String(email).trim().toLowerCase() }
	})

	// mesma mensagem nos dois casos para não revelar quais e-mails existem
	const senhaConfere = usuario && await bcrypt.compare(String(senha), usuario.senha)
	if (!senhaConfere) {
		throw new AppError("E-mail ou senha incorretos.", 401)
	}

	const dadosDoToken = {
		codUsuario: usuario.codUsuario,
		nome: usuario.nome,
		perfil: usuario.perfil
	}
	const token = jwt.sign(dadosDoToken, JWT_SECRET, { expiresIn: "3h" })

	return { ...dadosDoToken, token }
}

module.exports = {
	login
}
