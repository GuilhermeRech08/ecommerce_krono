require("dotenv").config()

const express = require("express")
const cors = require("cors")
const conn = require("./db/conn")
require("./models/rel") // registra os 10 models e os relacionamentos entre eles
const app = express()

const authRouter = require("./routes/auth.routes")
const usuarioRouter = require("./routes/usuario.routes")
const enderecoRouter = require("./routes/endereco.routes")
const categoriaRouter = require("./routes/categoria.routes")
const marcaRouter = require("./routes/marca.routes")
const produtoRouter = require("./routes/produto.routes")
const estoqueRouter = require("./routes/estoque.routes")
const cupomRouter = require("./routes/cupom.routes")
const pedidoRouter = require("./routes/pedido.routes")
const entregaRouter = require("./routes/entrega.routes")
const relatorioRouter = require("./routes/relatorio.routes")

app.use(express.urlencoded({ extended: true }))
app.use(express.json())
app.use(cors())

app.get("/", (req, res) => {
	res.status(200).json({ message: "aplicacao de pe" })
})

app.use("/", authRouter) // POST /login
app.use("/usuarios", usuarioRouter)
app.use("/enderecos", enderecoRouter)
app.use("/categorias", categoriaRouter)
app.use("/marcas", marcaRouter)
app.use("/produtos", produtoRouter)
app.use("/estoque", estoqueRouter)
app.use("/cupons", cupomRouter)
app.use("/pedidos", pedidoRouter)
app.use("/entregas", entregaRouter)
app.use("/relatorios", relatorioRouter)

// nenhuma rota acima respondeu
app.use((req, res) => {
	res.status(404).json({ message: "rota nao encontrada" })
})

// erros que escapam dos controllers (ex.: corpo com JSON mal escrito) também respondem em JSON
app.use((err, req, res, next) => {
	if (err.type === "entity.parse.failed") {
		return res.status(400).json({ message: "JSON invalido no corpo da requisicao" })
	}
	console.log(err)
	res.status(500).json({ message: "erro interno no servidor" })
})

const PORT = process.env.PORT || 3000
// no Railway (quando existe a variável PORT) o servidor precisa escutar em 0.0.0.0
const HOST = process.env.PORT ? "0.0.0.0" : "localhost"

// conn.sync() cria as tabelas que ainda não existem, sem apagar dados
conn.sync()
	.then(() => {
		app.listen(PORT, HOST, () => {
			console.log(`servidor rodando em http://${HOST}:${PORT}`)
		})
	})
	.catch((err) => {
		console.log(err)
	})
