// Campo vazio: não veio, veio null ou veio só com espaços
function estaVazio(valor) {
	return valor === undefined || valor === null || String(valor).trim() === ""
}

// Pega do body só os campos permitidos (o resto é ignorado).
// Assim ninguém consegue gravar, por exemplo, um "perfil" ou "codUsuario" que não deveria.
function escolherCampos(body, campos) {
	const dados = {}
	campos.forEach((campo) => {
		if (body && body[campo] !== undefined) {
			dados[campo] = body[campo]
		}
	})
	return dados
}

// Erro de chave estrangeira: o registro está sendo usado por outra tabela
function ehErroDeVinculo(err) {
	return err.name === "SequelizeForeignKeyConstraintError"
}

module.exports = {
	estaVazio,
	escolherCampos,
	ehErroDeVinculo
}
