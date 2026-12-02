// REGRAS DE DESCONTO (documentadas no README). A ordem de aplicação é sempre esta:
//  1) Desconto progressivo, pelo valor dos produtos (subtotal):
//       acima de R$ 10.000,00 -> 10%   |   acima de R$ 30.000,00 -> 15%
//     Vale só a maior faixa atingida (não soma 10% + 15%).
//  2) Cupom: PERCENTUAL ou VALOR fixo, aplicado sobre o que sobrou depois do progressivo.
//     Respeita valor mínimo (comparado com o subtotal), validade, limite de usos e status ativo.
//  3) Pagamento via PIX: 5% extra sobre o valor já descontado.
//  4) Frete segurado é gratuito para qualquer pedido.
const PIX_PERCENTUAL = 5

// da maior para a menor: a primeira faixa que o subtotal ultrapassar é a que vale
const FAIXAS_PROGRESSIVAS = [
	{ acimaDe: 30000, percentual: 15 },
	{ acimaDe: 10000, percentual: 10 }
]

// Arredonda para 2 casas (centavos) sem o erro clássico do 0.1 + 0.2
function arred(valor) {
	return Math.round((Number(valor) + Number.EPSILON) * 100) / 100
}

// Qual percentual progressivo o subtotal atinge (0 se não chegou na primeira faixa)
function percentualProgressivo(subtotal) {
	const faixa = FAIXAS_PROGRESSIVAS.find((f) => subtotal > f.acimaDe)
	return faixa ? faixa.percentual : 0
}

// Quanto falta para a próxima faixa (null se já está na maior)
function proximaFaixa(subtotal) {
	const proxima = [...FAIXAS_PROGRESSIVAS].reverse().find((f) => subtotal <= f.acimaDe)
	if (!proxima) return null
	return {
		percentual: proxima.percentual,
		acimaDe: proxima.acimaDe,
		// "acima de" é estritamente maior: falta 1 centavo além do limite
		faltam: arred(proxima.acimaDe - subtotal + 0.01)
	}
}

// Confere se o cupom pode ser usado nesse subtotal. Devolve { ok } ou { ok: false, message }
function verificarCupom(cupom, subtotal) {
	if (!cupom) {
		return { ok: false, message: "cupom nao encontrado" }
	}

	if (!cupom.ativo) {
		return { ok: false, message: "cupom inativo" }
	}

	if (cupom.validade) {
		const fimDaValidade = new Date(cupom.validade + "T23:59:59")
		if (fimDaValidade < new Date()) {
			return { ok: false, message: "cupom expirado" }
		}
	}

	if (cupom.usosMaximos !== null && cupom.usosAtuais >= cupom.usosMaximos) {
		return { ok: false, message: "cupom esgotado" }
	}

	if (subtotal < Number(cupom.valorMinimo)) {
		return { ok: false, message: `valor minimo para este cupom: R$ ${Number(cupom.valorMinimo).toFixed(2)}` }
	}

	return { ok: true }
}

// Calcula todos os valores do pedido, na ordem: progressivo -> cupom -> PIX
function calcularTotais({ subtotal, cupom, formaPagamento }) {
	subtotal = arred(subtotal)

	// 1) progressivo
	const percentual = percentualProgressivo(subtotal)
	const descontoProgressivo = arred(subtotal * percentual / 100)
	const valorAposProgressivo = subtotal - descontoProgressivo

	// 2) cupom (nunca passa do valor que sobrou)
	let descontoCupom = 0
	if (cupom) {
		if (cupom.tipo === "PERCENTUAL") {
			descontoCupom = valorAposProgressivo * Number(cupom.valor) / 100
		} else {
			descontoCupom = Number(cupom.valor)
		}
		descontoCupom = Math.min(arred(descontoCupom), arred(valorAposProgressivo))
	}
	const valorAposCupom = valorAposProgressivo - descontoCupom

	// 3) PIX
	const descontoPix = formaPagamento === "PIX" ? arred(valorAposCupom * PIX_PERCENTUAL / 100) : 0

	const desconto = arred(descontoProgressivo + descontoCupom + descontoPix)
	const frete = 0

	return {
		subtotal,
		percentualProgressivo: percentual,
		descontoProgressivo,
		descontoCupom,
		descontoPix,
		desconto,
		frete,
		total: arred(subtotal - desconto + frete)
	}
}

module.exports = {
	verificarCupom,
	calcularTotais,
	percentualProgressivo,
	proximaFaixa,
	FAIXAS_PROGRESSIVAS,
	PIX_PERCENTUAL,
	arred
}
