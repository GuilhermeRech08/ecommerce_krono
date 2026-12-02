const { DataTypes } = require("sequelize")
const conn = require("../db/conn")

const Marca = conn.define(
	"marca",
	{
		codMarca: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		nome: {
			type: DataTypes.STRING,
			allowNull: false,
			unique: true
		},
		pais: {
			type: DataTypes.STRING,
			allowNull: true
		},
		descricao: {
			type: DataTypes.STRING,
			allowNull: true
		}
	},
	{
		tableName: "marcas",
		timestamps: false
	}
)

module.exports = Marca
