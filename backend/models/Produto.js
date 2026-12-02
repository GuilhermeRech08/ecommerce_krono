const { DataTypes } = require("sequelize")
const conn = require("../db/conn")

const Produto = conn.define(
	"produto",
	{
		codProduto: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		codCategoria: {
			type: DataTypes.INTEGER,
			allowNull: false
		},
		codMarca: {
			type: DataTypes.INTEGER,
			allowNull: false
		},
		nome: {
			type: DataTypes.STRING,
			allowNull: false
		},
		referencia: {
			type: DataTypes.STRING(30),
			allowNull: false,
			unique: true
		},
		descricao: {
			type: DataTypes.TEXT,
			allowNull: true
		},
		preco: {
			type: DataTypes.DECIMAL(12, 2),
			allowNull: false
		},
		movimento: {
			type: DataTypes.ENUM("AUTOMATICO", "MANUAL", "QUARTZO"),
			allowNull: false,
			defaultValue: "AUTOMATICO"
		},
		materialCaixa: {
			type: DataTypes.STRING,
			allowNull: true
		},
		diametroMm: {
			type: DataTypes.INTEGER,
			allowNull: true
		},
		// em metros
		resistenciaAgua: {
			type: DataTypes.INTEGER,
			allowNull: true
		},
		// foto de capa; se estiver vazia o front desenha o relógio
		imagemUrl: {
			type: DataTypes.STRING(500),
			allowNull: true
		},
		// galeria: lista de URLs (a capa é a primeira)
		imagens: {
			type: DataTypes.JSON,
			allowNull: true
		},
		// classificação de preço
		faixa: {
			type: DataTypes.ENUM("BASICO", "MEDIO", "LUXO"),
			allowNull: false,
			defaultValue: "MEDIO"
		},
		// cores usadas para desenhar o relógio quando não há foto
		corCaixa: {
			type: DataTypes.STRING(9),
			allowNull: false,
			defaultValue: "#C9CCD1"
		},
		corMostrador: {
			type: DataTypes.STRING(9),
			allowNull: false,
			defaultValue: "#1B1F2A"
		},
		corPulseira: {
			type: DataTypes.STRING(9),
			allowNull: false,
			defaultValue: "#2B2B2B"
		},
		ativo: {
			type: DataTypes.BOOLEAN,
			allowNull: false,
			defaultValue: true
		}
	},
	{
		tableName: "produtos",
		timestamps: false
	}
)

module.exports = Produto
