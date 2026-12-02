const { DataTypes } = require("sequelize")
const conn = require("../db/conn")

const Pedido = conn.define(
	"pedido",
	{
		codPedido: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		codUsuario: {
			type: DataTypes.INTEGER,
			allowNull: false
		},
		codEndereco: {
			type: DataTypes.INTEGER,
			allowNull: false
		},
		codCupom: {
			type: DataTypes.INTEGER,
			allowNull: true
		},
		formaPagamento: {
			type: DataTypes.ENUM("PIX", "CARTAO", "BOLETO"),
			allowNull: false
		},
		subtotal: {
			type: DataTypes.DECIMAL(12, 2),
			allowNull: false
		},
		// desconto total = progressivo + cupom + PIX (as três partes ficam guardadas abaixo)
		desconto: {
			type: DataTypes.DECIMAL(12, 2),
			allowNull: false,
			defaultValue: 0
		},
		descontoProgressivo: {
			type: DataTypes.DECIMAL(12, 2),
			allowNull: false,
			defaultValue: 0
		},
		descontoCupom: {
			type: DataTypes.DECIMAL(12, 2),
			allowNull: false,
			defaultValue: 0
		},
		descontoPix: {
			type: DataTypes.DECIMAL(12, 2),
			allowNull: false,
			defaultValue: 0
		},
		frete: {
			type: DataTypes.DECIMAL(12, 2),
			allowNull: false,
			defaultValue: 0
		},
		total: {
			type: DataTypes.DECIMAL(12, 2),
			allowNull: false
		},
		status: {
			type: DataTypes.ENUM("AGUARDANDO_PAGAMENTO", "PAGO", "CANCELADO"),
			allowNull: false,
			defaultValue: "AGUARDANDO_PAGAMENTO"
		}
	},
	{
		tableName: "pedidos",
		timestamps: true,
		createdAt: "criadoEm",
		updatedAt: false
	}
)

module.exports = Pedido
