const { DataTypes } = require("sequelize")
const conn = require("../db/conn")

const Estoque = conn.define(
	"estoque",
	{
		codEstoque: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		// cada produto tem uma única linha de estoque
		codProduto: {
			type: DataTypes.INTEGER,
			allowNull: false,
			unique: true
		},
		quantidade: {
			type: DataTypes.INTEGER,
			allowNull: false,
			defaultValue: 0
		},
		// abaixo disso o painel avisa que precisa repor
		quantidadeMinima: {
			type: DataTypes.INTEGER,
			allowNull: false,
			defaultValue: 1
		}
	},
	{
		tableName: "estoques",
		timestamps: true,
		createdAt: false,
		updatedAt: "atualizadoEm"
	}
)

module.exports = Estoque
