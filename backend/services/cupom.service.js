const { Op } = require("sequelize")
const { Cupom } = require("../models/rel")
const AppError = require("../utils/AppError")
const { estaVazio, escolherCampos, ehErroDeVinculo } = require("../utils/campos")
const { verificarCupom, calcularTotais } = require("../utils/desconto")

const CAMPOS = ["codigo", "tipo", "valor", "valorMinimo", "validade", "usosMaximos", "ativo"]
const OBRIGATORIOS = ["codigo", "tipo", "valor"]
const TIPOS = ["PERCENTUAL", "VALOR"]

// ---------- auxiliares ----------

async function buscarCupom(id) {
	const cupom = await Cupom.findByPk(id)
	if (!cupom) {
		throw new AppError("cupom nao encontrado(a)", 404)
	}
	return cupom
}

// Confere os campos que vieram (só os enviados) e padroniza o código em maiúsculas,
// do mesmo jeito que o carrinho procura o cupom
function validarDados(dados) {
	if (dados.validade === "") dados.validade = null

	if (dados.codigo !== undefined) {
		dados.codigo = String(dados.codigo).trim().toUpperCase()
		if (dados.codigo.length > 30) {
			throw new AppError("o codigo pode ter no maximo 30 caracteres")
		}
	}

	if (dados.tipo !== undefined && !TIPOS.includes(dados.tipo)) {
		throw new AppError("tipo invalido (PERCENTUAL ou VALOR)")
	}

	if (dados.valor !== undefined) {
		const valor = Number(dados.valor)
		if (Number.isNaN(valor) || valor <= 0) {
			throw new AppError("o valor do cupom precisa ser maior que zero")
		}
	}

	if (dados.valorMinimo !== undefined && dados.valorMinimo !== null) {
		const minimo = Number(dados.valorMinimo)
		if (Number.isNaN(minimo) || minimo < 0) {
			throw new AppError("o pedido minimo nao pode ser negativo")
		}
	}

	if (dados.validade !== undefined && dados.validade !== null) {
		const dataValida = /^\d{4}-\d{2}-\d{2}$/.test(dados.validade) && !Number.isNaN(new Date(dados.validade).getTime())
		if (!dataValida) {
			throw new AppError("validade invalida (use AAAA-MM-DD)")
		}
	}

	if (dados.usosMaximos !== undefined && dados.usosMaximos !== null) {
		const usos = Number(dados.usosMaximos)
		if (!Number.isInteger(usos) || usos < 1) {
			throw new AppError("o limite de usos precisa ser um numero inteiro maior que zero")
		}
	}
}

// Percentual acima de 100% daria desconto maior que a compra
// (cupom = o cupom já salvo, na edição, para completar o que não veio no body)
function validarPercentual(cupom, dados) {
	const tipo = dados.tipo ?? cupom?.tipo
	const valor = Number(dados.valor ?? cupom?.valor)
	if (tipo === "PERCENTUAL" && valor > 100) {
		throw new AppError("cupom percentual pode ter no maximo 100%")
	}
}

// Não deixa dois cupons com o mesmo código (idIgnorado = o próprio cupom, na edição)
async function garantirCodigoLivre(codigo, idIgnorado = null) {
	if (codigo === undefined) return

	const where = { codigo }
	if (idIgnorado) {
		where.codCupom = { [Op.ne]: idIgnorado }
	}

	if (await Cupom.findOne({ where })) {
		const mensagem = idIgnorado
			? "ja existe outro(a) cupom com este codigo"
			: "ja existe cupom com este codigo"
		throw new AppError(mensagem, 409)
	}
}

// ---------- cupons (admin) ----------

async function listar() {
	return Cupom.findAll({ order: [["codigo", "ASC"]] })
}

// GET /cupons/buscar?nome=  (procura pelo código)
async function buscar(termo = "") {
	return Cupom.findAll({
		where: { codigo: { [Op.like]: `%${termo}%` } },
		order: [["codigo", "ASC"]]
	})
}

async function consultar(id) {
	return buscarCupom(id)
}

async function cadastrar(body) {
	const dados = escolherCampos(body, CAMPOS)
	if (OBRIGATORIOS.some((campo) => estaVazio(dados[campo]))) {
		throw new AppError(`preencha: ${OBRIGATORIOS.join(", ")}`)
	}

	validarDados(dados)
	validarPercentual(null, dados)
	await garantirCodigoLivre(dados.codigo)
	return Cupom.create(dados)
}

// completo = true é o PUT (todos os obrigatórios); false é o PATCH
async function atualizar(id, body, completo) {
	const dados = escolherCampos(body, CAMPOS)

	if (completo && OBRIGATORIOS.some((campo) => estaVazio(dados[campo]))) {
		throw new AppError(`PUT exige todos os campos obrigatorios: ${OBRIGATORIOS.join(", ")}`)
	}
	if (!completo && Object.keys(dados).length === 0) {
		throw new AppError("envie ao menos um campo para atualizar")
	}

	validarDados(dados)
	const cupom = await buscarCupom(id)
	validarPercentual(cupom, dados)
	await garantirCodigoLivre(dados.codigo, cupom.codCupom)

	await cupom.update(dados)
	return cupom
}

async function excluir(id) {
	const cupom = await buscarCupom(id)
	try {
		await cupom.destroy()
	} catch (err) {
		if (ehErroDeVinculo(err)) {
			throw new AppError("cupom esta em uso e nao pode ser removido(a)", 409)
		}
		throw err
	}
}

// ---------- validação pública (o carrinho mostra o desconto antes do login) ----------

async function validar({ codigo, subtotal, formaPagamento }) {
	if (!codigo || subtotal === undefined) {
		throw new AppError("envie codigo e subtotal")
	}
	if (Number.isNaN(Number(subtotal)) || Number(subtotal) < 0) {
		throw new AppError("subtotal invalido")
	}

	const cupom = await Cupom.findOne({
		where: { codigo: String(codigo).trim().toUpperCase() }
	})

	const resultado = verificarCupom(cupom, Number(subtotal))
	if (!resultado.ok) {
		throw new AppError(resultado.message)
	}

	return {
		codigo: cupom.codigo,
		...calcularTotais({ subtotal: Number(subtotal), cupom, formaPagamento })
	}
}

module.exports = {
	listar,
	buscar,
	consultar,
	cadastrar,
	atualizar,
	excluir,
	validar
}
