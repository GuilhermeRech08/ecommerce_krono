// Recria TODAS as tabelas (apaga os dados!). Uso: npm run sync
require("./models/rel")
const conn = require("./db/conn")

async function syncDataBase() {
	try {
		await conn.sync({ force: true })
		console.log("RODANDO SYNC . . . tabelas recriadas")
	} catch (err) {
		console.log("erro ao rodar sync : ", err)
	} finally {
		await conn.close()
		console.log("FECHANDO CONEXAO . . .")
	}
}

syncDataBase()
