const { QueryTypes } = require("sequelize")
const conn = require("../db/conn")

// Alimenta os 2 gráficos do painel: vendas por categoria e faturamento mensal.
// Pedidos cancelados ficam de fora.
async function vendas() {
	const porCategoria = await conn.query(`
		SELECT c.nome AS categoria, SUM(i.quantidade) AS quantidade, SUM(i.quantidade * i.precoUnitario) AS total
		FROM itens_pedido i
		JOIN pedidos p ON p.codPedido = i.codPedido
		JOIN produtos pr ON pr.codProduto = i.codProduto
		JOIN categorias c ON c.codCategoria = pr.codCategoria
		WHERE p.status <> 'CANCELADO'
		GROUP BY c.codCategoria, c.nome
		ORDER BY total DESC`, { type: QueryTypes.SELECT })

	const mensal = await conn.query(`
		SELECT DATE_FORMAT(p.criadoEm, '%Y-%m') AS mes, SUM(p.total) AS total, COUNT(*) AS pedidos
		FROM pedidos p
		WHERE p.status <> 'CANCELADO'
		GROUP BY DATE_FORMAT(p.criadoEm, '%Y-%m')
		ORDER BY mes`, { type: QueryTypes.SELECT })

	// o MySQL devolve SUM e COUNT como texto; aqui viram número
	return {
		porCategoria: porCategoria.map((linha) => ({
			categoria: linha.categoria,
			quantidade: Number(linha.quantidade),
			total: Number(linha.total)
		})),
		faturamentoMensal: mensal.map((linha) => ({
			mes: linha.mes,
			total: Number(linha.total),
			pedidos: Number(linha.pedidos)
		}))
	}
}

// Saldo de cada produto (gráfico de colunas), marcando quem está abaixo do mínimo
async function estoque() {
	const linhas = await conn.query(`
		SELECT p.codProduto, p.nome, e.quantidade, e.quantidadeMinima
		FROM estoques e
		JOIN produtos p ON p.codProduto = e.codProduto
		ORDER BY e.quantidade ASC`, { type: QueryTypes.SELECT })

	const itens = linhas.map((linha) => ({
		...linha,
		quantidade: Number(linha.quantidade),
		quantidadeMinima: Number(linha.quantidadeMinima),
		baixo: Number(linha.quantidade) <= Number(linha.quantidadeMinima)
	}))

	return {
		itens,
		totalPecas: itens.reduce((soma, item) => soma + item.quantidade, 0),
		abaixoDoMinimo: itens.filter((item) => item.baixo).length
	}
}

module.exports = {
	vendas,
	estoque
}
