const { DataTypes } = require("sequelize")
const conn = require("../db/conn")

const Usuario = conn.define(
	"usuario",
	{
		codUsuario: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		nome: {
			type: DataTypes.STRING,
			allowNull: false
		},
		email: {
			type: DataTypes.STRING,
			allowNull: false,
			unique: true
		},
		// guardamos só o hash do bcrypt, nunca a senha em texto
		senha: {
			type: DataTypes.STRING,
			allowNull: false
		},
		cpf: {
			type: DataTypes.STRING(11),
			allowNull: false,
			unique: true
		},
		telefone: {
			type: DataTypes.STRING(20),
			allowNull: true
		},
		perfil: {
			type: DataTypes.ENUM("CLIENTE", "ADMIN"),
			allowNull: false,
			defaultValue: "CLIENTE"
		}
	},
	{
		tableName: "usuarios",
		timestamps: false
	}
)

module.exports = Usuario
