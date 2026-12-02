const { DataTypes } = require("sequelize")
const conn = require("../db/conn")

const ItemPedido = conn.define(
	"itemPedido",
	{
		codItemPedido: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		codPedido: {
			type: DataTypes.INTEGER,
			allowNull: false
		},
		codProduto: {
			type: DataTypes.INTEGER,
			allowNull: false
		},
		quantidade: {
			type: DataTypes.INTEGER,
			allowNull: false
		},
		// preço congelado no momento da compra (se o produto mudar de preço, o pedido não muda)
		precoUnitario: {
			type: DataTypes.DECIMAL(12, 2),
			allowNull: false
		}
	},
	{
		tableName: "itens_pedido",
		timestamps: false
	}
)

module.exports = ItemPedido
