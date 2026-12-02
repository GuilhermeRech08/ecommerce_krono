const { DataTypes } = require("sequelize")
const conn = require("../db/conn")

const Endereco = conn.define(
	"endereco",
	{
		codEndereco: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		codUsuario: {
			type: DataTypes.INTEGER,
			allowNull: false
		},
		// só os 8 dígitos, sem o traço
		cep: {
			type: DataTypes.STRING(8),
			allowNull: false
		},
		rua: {
			type: DataTypes.STRING,
			allowNull: false
		},
		numero: {
			type: DataTypes.STRING(10),
			allowNull: false
		},
		complemento: {
			type: DataTypes.STRING,
			allowNull: true
		},
		bairro: {
			type: DataTypes.STRING,
			allowNull: false
		},
		cidade: {
			type: DataTypes.STRING,
			allowNull: false
		},
		uf: {
			type: DataTypes.STRING(2),
			allowNull: false
		},
		// cada usuário tem no máximo um endereço principal
		principal: {
			type: DataTypes.BOOLEAN,
			allowNull: false,
			defaultValue: false
		}
	},
	{
		tableName: "enderecos",
		timestamps: false
	}
)

module.exports = Endereco
