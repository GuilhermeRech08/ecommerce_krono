const { DataTypes } = require("sequelize")
const conn = require("../db/conn")

const Entrega = conn.define(
	"entrega",
	{
		codEntrega: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		// cada pedido tem no máximo uma entrega
		codPedido: {
			type: DataTypes.INTEGER,
			allowNull: false,
			unique: true
		},
		status: {
			type: DataTypes.ENUM("PREPARANDO", "EM_TRANSITO", "ENTREGUE", "CANCELADA"),
			allowNull: false,
			defaultValue: "PREPARANDO"
		},
		transportadora: {
			type: DataTypes.STRING,
			allowNull: true
		},
		codigoRastreio: {
			type: DataTypes.STRING(40),
			allowNull: true
		},
		previsaoEntrega: {
			type: DataTypes.DATEONLY,
			allowNull: true
		},
		entregueEm: {
			type: DataTypes.DATE,
			allowNull: true
		}
	},
	{
		tableName: "entregas",
		timestamps: false
	}
)

module.exports = Entrega
