const AppError = require("./AppError")

// Confere o formato dos campos do endereço que vieram (os que não vieram são ignorados).
// Espera os dados já normalizados: CEP só com dígitos e UF em maiúsculas.
// Sem isso o MySQL recusa valores maiores que a coluna e a API respondia erro 500.
function validarEndereco(dados) {
	if (dados.cep !== undefined && !/^\d{8}$/.test(dados.cep)) {
		throw new AppError("CEP invalido: informe os 8 digitos")
	}

	if (dados.uf !== undefined && !/^[A-Z]{2}$/.test(dados.uf)) {
		throw new AppError("UF invalida: use a sigla com 2 letras (ex.: SC)")
	}

	if (dados.numero !== undefined && String(dados.numero).length > 10) {
		throw new AppError("o numero pode ter no maximo 10 caracteres")
	}

	for (const campo of ["rua", "complemento", "bairro", "cidade"]) {
		if (dados[campo] && String(dados[campo]).length > 255) {
			throw new AppError(`${campo} pode ter no maximo 255 caracteres`)
		}
	}
}

module.exports = validarEndereco
