const { DataTypes } = require("sequelize")
const conn = require("../db/conn")

const Categoria = conn.define(
	"categoria",
	{
		codCategoria: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		nome: {
			type: DataTypes.STRING,
			allowNull: false,
			unique: true
		},
		descricao: {
			type: DataTypes.STRING,
			allowNull: true
		}
	},
	{
		tableName: "categorias",
		timestamps: false
	}
)

module.exports = Categoria
