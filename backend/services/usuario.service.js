const bcrypt = require("bcrypt")
const { Op } = require("sequelize")
const conn = require("../db/conn")
const { Usuario, Endereco } = require("../models/rel")
const AppError = require("../utils/AppError")
const { estaVazio, ehErroDeVinculo } = require("../utils/campos")
const { validarCpf, limparCpf } = require("../utils/validarCpf")
const validarEndereco = require("../utils/validarEndereco")

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const CAMPOS_ENDERECO = ["cep", "rua", "numero", "bairro", "cidade", "uf"]

// a senha (mesmo em hash) nunca sai da API
const SEM_SENHA = { attributes: { exclude: ["senha"] } }

// ---------- auxiliares ----------

// A coluna guarda até 20 caracteres (ex.: "(47) 99999-0000")
function validarTelefone(telefone) {
	if (telefone && String(telefone).length > 20) {
		throw new AppError("o telefone pode ter no maximo 20 caracteres")
	}
}

function ehAdmin(usuarioLogado) {
	return usuarioLogado.perfil === "ADMIN"
}

// O próprio usuário ou um admin
function garantirPermissao(usuarioLogado, id) {
	const ehProprio = String(usuarioLogado.codUsuario) === String(id)
	if (!ehProprio && !ehAdmin(usuarioLogado)) {
		throw new AppError("sem permissao para este usuario", 403)
	}
}

async function buscarUsuario(id, opcoes = {}) {
	const usuario = await Usuario.findByPk(id, opcoes)
	if (!usuario) {
		throw new AppError("usuario nao encontrado", 404)
	}
	return usuario
}

// Valida o body e monta só os campos que vão mudar.
// No PUT (completo = true) nome, email e cpf são obrigatórios.
async function montarAtualizacao(usuarioLogado, usuario, body, completo) {
	const dados = {}

	if (completo && [body.nome, body.email, body.cpf].some(estaVazio)) {
		throw new AppError("PUT exige nome, email e cpf")
	}

	if (body.nome !== undefined) {
		dados.nome = String(body.nome).trim()
	}

	if (body.telefone !== undefined) {
		validarTelefone(body.telefone)
		dados.telefone = body.telefone
	}

	if (body.email !== undefined) {
		if (!EMAIL_VALIDO.test(body.email)) {
			throw new AppError("e-mail invalido")
		}
		dados.email = String(body.email).trim().toLowerCase()

		const outroComEsseEmail = await Usuario.findOne({
			where: { email: dados.email, codUsuario: { [Op.ne]: usuario.codUsuario } }
		})
		if (outroComEsseEmail) {
			throw new AppError("e-mail ja utilizado por outro usuario", 409)
		}
	}

	if (body.cpf !== undefined) {
		if (!validarCpf(body.cpf)) {
			throw new AppError("CPF invalido")
		}
		dados.cpf = limparCpf(body.cpf)

		const outroComEsseCpf = await Usuario.findOne({
			where: { cpf: dados.cpf, codUsuario: { [Op.ne]: usuario.codUsuario } }
		})
		if (outroComEsseCpf) {
			throw new AppError("CPF ja utilizado por outro usuario", 409)
		}
	}

	if (!estaVazio(body.senha)) {
		if (String(body.senha).length < 6) {
			throw new AppError("a senha deve ter ao menos 6 caracteres")
		}
		dados.senha = await bcrypt.hash(String(body.senha), 10)
	}

	// só um admin pode trocar o perfil de alguém
	if (body.perfil !== undefined && ehAdmin(usuarioLogado)) {
		if (!["CLIENTE", "ADMIN"].includes(body.perfil)) {
			throw new AppError("perfil invalido")
		}
		dados.perfil = body.perfil
	}

	return dados
}

// ---------- usuários ----------

// Cadastro público: cria o cliente e o endereço principal na mesma transação
// (se um dos dois falhar, nenhum é gravado)
async function cadastrar({ nome, email, cpf, senha, telefone, endereco }) {
	if ([nome, email, cpf, senha].some(estaVazio)) {
		throw new AppError("preencha nome, email, cpf e senha")
	}
	if (!EMAIL_VALIDO.test(email)) {
		throw new AppError("e-mail invalido")
	}
	if (String(senha).length < 6) {
		throw new AppError("a senha deve ter ao menos 6 caracteres")
	}
	if (!validarCpf(cpf)) {
		throw new AppError("CPF invalido")
	}

	const end = endereco || {}
	if (CAMPOS_ENDERECO.some((campo) => estaVazio(end[campo]))) {
		throw new AppError("endereco obrigatorio: cep, rua, numero, bairro, cidade e uf")
	}
	validarEndereco({
		...end,
		cep: String(end.cep).replace(/\D/g, ""),
		uf: String(end.uf).toUpperCase()
	})
	validarTelefone(telefone)

	const emailLimpo = String(email).trim().toLowerCase()
	const cpfLimpo = limparCpf(cpf)

	return conn.transaction(async (t) => {
		if (await Usuario.findOne({ where: { email: emailLimpo }, transaction: t })) {
			throw new AppError("ja existe um cadastro com este e-mail", 409)
		}
		if (await Usuario.findOne({ where: { cpf: cpfLimpo }, transaction: t })) {
			throw new AppError("ja existe um cadastro com este CPF", 409)
		}

		const usuario = await Usuario.create({
			nome: String(nome).trim(),
			email: emailLimpo,
			cpf: cpfLimpo,
			telefone: telefone || null,
			perfil: "CLIENTE", // o perfil nunca vem do corpo da requisição
			senha: await bcrypt.hash(String(senha), 10)
		}, { transaction: t })

		await Endereco.create({
			codUsuario: usuario.codUsuario,
			cep: String(end.cep).replace(/\D/g, ""),
			rua: end.rua,
			numero: String(end.numero),
			complemento: end.complemento || null,
			bairro: end.bairro,
			cidade: end.cidade,
			uf: String(end.uf).toUpperCase(),
			principal: true
		}, { transaction: t })

		return { message: "Cadastro realizado com sucesso", codUsuario: usuario.codUsuario }
	})
}

// Dados do usuário logado, já com os endereços
async function perfil(codUsuario) {
	return buscarUsuario(codUsuario, {
		...SEM_SENHA,
		include: [{ model: Endereco, as: "enderecos" }]
	})
}

async function listar() {
	return Usuario.findAll({ ...SEM_SENHA, order: [["nome", "ASC"]] })
}

// GET /usuarios/buscar?nome=
async function buscar(nome = "") {
	return Usuario.findAll({
		...SEM_SENHA,
		where: { nome: { [Op.like]: `%${nome}%` } },
		order: [["nome", "ASC"]]
	})
}

async function consultar(usuarioLogado, id) {
	garantirPermissao(usuarioLogado, id)
	return buscarUsuario(id, SEM_SENHA)
}

// completo = true é o PUT (troca tudo); false é o PATCH (só o que veio)
async function atualizar(usuarioLogado, id, body = {}, completo) {
	garantirPermissao(usuarioLogado, id)
	const usuario = await buscarUsuario(id)

	const dados = await montarAtualizacao(usuarioLogado, usuario, body, completo)
	if (Object.keys(dados).length === 0) {
		throw new AppError("nenhum campo para atualizar")
	}

	await usuario.update(dados)

	const { senha, ...usuarioSemSenha } = usuario.toJSON()
	return usuarioSemSenha
}

async function excluir(id) {
	const usuario = await buscarUsuario(id)
	try {
		await usuario.destroy()
	} catch (err) {
		if (ehErroDeVinculo(err)) {
			throw new AppError("usuario possui pedidos e nao pode ser removido", 409)
		}
		throw err
	}
}

module.exports = {
	cadastrar,
	perfil,
	listar,
	buscar,
	consultar,
	atualizar,
	excluir
}
