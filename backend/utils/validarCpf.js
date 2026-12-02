// Recebe o CPF com ou sem pontuação e devolve só os 11 dígitos
function limparCpf(cpf) {
	return String(cpf || "").replace(/\D/g, "")
}

// Validação matemática do CPF (confere os dois dígitos verificadores)
function validarCpf(cpf) {
	const numeros = limparCpf(cpf)

	if (numeros.length !== 11) return false
	if (/^(\d)\1{10}$/.test(numeros)) return false // 000.000.000-00, 111..., etc.

	const calcularDigito = (base, pesoInicial) => {
		let soma = 0
		for (let i = 0; i < base.length; i++) {
			soma += Number(base[i]) * (pesoInicial - i)
		}
		const resto = (soma * 10) % 11
		return resto === 10 ? 0 : resto
	}

	const digito1 = calcularDigito(numeros.slice(0, 9), 10)
	const digito2 = calcularDigito(numeros.slice(0, 10), 11)

	return digito1 === Number(numeros[9]) && digito2 === Number(numeros[10])
}

module.exports = {
	validarCpf,
	limparCpf
}
