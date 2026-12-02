const { Endereco } = require("../models/rel")
const AppError = require("../utils/AppError")
const { estaVazio, escolherCampos, ehErroDeVinculo } = require("../utils/campos")
const validarEndereco = require("../utils/validarEndereco")

const CAMPOS = ["cep", "rua", "numero", "complemento", "bairro", "cidade", "uf", "principal"]
const OBRIGATORIOS = ["cep", "rua", "numero", "bairro", "cidade", "uf"]

// ---------- auxiliares ----------

// Padroniza o que vem do formulário: CEP só com dígitos, UF maiúscula, número como texto
function normalizar(dados) {
	if (dados.cep !== undefined) dados.cep = String(dados.cep).replace(/\D/g, "")
	if (dados.uf !== undefined) dados.uf = String(dados.uf).toUpperCase()
	if (dados.numero !== undefined) dados.numero = String(dados.numero)
	return dados
}

// Busca o endereço garantindo que ele pertence ao usuário logado
async function buscarDoUsuario(codUsuario, id) {
	const endereco = await Endereco.findOne({ where: { codEndereco: id, codUsuario } })
	if (!endereco) {
		throw new AppError("endereco nao encontrado", 404)
	}
	return endereco
}

// Antes de marcar um endereço como principal, desmarca os outros do usuário
async function desmarcarPrincipal(codUsuario) {
	await Endereco.update({ principal: false }, { where: { codUsuario } })
}

// ---------- endereços do usuário logado ----------

// O principal vem primeiro
async function listar(codUsuario) {
	return Endereco.findAll({
		where: { codUsuario },
		order: [["principal", "DESC"], ["codEndereco", "ASC"]]
	})
}

async function cadastrar(codUsuario, body) {
	const dados = normalizar(escolherCampos(body, CAMPOS))
	if (OBRIGATORIOS.some((campo) => estaVazio(dados[campo]))) {
		throw new AppError(`preencha: ${OBRIGATORIOS.join(", ")}`)
	}
	validarEndereco(dados)

	if (dados.principal) {
		await desmarcarPrincipal(codUsuario)
	}

	return Endereco.create({ ...dados, codUsuario })
}

// completo = true é o PUT (todos os obrigatórios); false é o PATCH
async function atualizar(codUsuario, id, body, completo) {
	const dados = normalizar(escolherCampos(body, CAMPOS))

	if (completo && OBRIGATORIOS.some((campo) => estaVazio(dados[campo]))) {
		throw new AppError(`PUT exige: ${OBRIGATORIOS.join(", ")}`)
	}
	if (Object.keys(dados).length === 0) {
		throw new AppError("nenhum campo para atualizar")
	}
	validarEndereco(dados)

	const endereco = await buscarDoUsuario(codUsuario, id)

	if (dados.principal) {
		await desmarcarPrincipal(codUsuario)
	}

	await endereco.update(dados)
	return endereco
}

// Endereço usado em algum pedido não pode sumir (o pedido aponta para ele)
async function excluir(codUsuario, id) {
	const endereco = await buscarDoUsuario(codUsuario, id)
	try {
		await endereco.destroy()
	} catch (err) {
		if (ehErroDeVinculo(err)) {
			throw new AppError("endereco vinculado a um pedido e nao pode ser removido", 409)
		}
		throw err
	}
}

module.exports = {
	listar,
	cadastrar,
	atualizar,
	excluir
}
