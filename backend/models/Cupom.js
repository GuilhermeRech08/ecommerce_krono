const { DataTypes } = require("sequelize")
const conn = require("../db/conn")

const Cupom = conn.define(
	"cupom",
	{
		codCupom: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		codigo: {
			type: DataTypes.STRING(30),
			allowNull: false,
			unique: true
		},
		// PERCENTUAL: valor = 10 significa 10%; VALOR: valor = 500 significa R$ 500
		tipo: {
			type: DataTypes.ENUM("PERCENTUAL", "VALOR"),
			allowNull: false
		},
		valor: {
			type: DataTypes.DECIMAL(12, 2),
			allowNull: false
		},
		valorMinimo: {
			type: DataTypes.DECIMAL(12, 2),
			allowNull: false,
			defaultValue: 0
		},
		validade: {
			type: DataTypes.DATEONLY,
			allowNull: true
		},
		// null = sem limite de usos
		usosMaximos: {
			type: DataTypes.INTEGER,
			allowNull: true
		},
		usosAtuais: {
			type: DataTypes.INTEGER,
			allowNull: false,
			defaultValue: 0
		},
		ativo: {
			type: DataTypes.BOOLEAN,
			allowNull: false,
			defaultValue: true
		}
	},
	{
		tableName: "cupons",
		timestamps: false
	}
)

module.exports = Cupom
