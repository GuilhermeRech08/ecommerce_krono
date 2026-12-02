require("dotenv").config()
const Sequelize = require("sequelize")

// No Railway existe a variável MYSQL_URL; localmente usamos as variáveis DB_* do .env
let conn

if (process.env.MYSQL_URL) {
	conn = new Sequelize(process.env.MYSQL_URL, {
		dialect: "mysql",
		logging: false
	})
} else {
	conn = new Sequelize(
		process.env.DB_NAME || "db_atelier_ponteiro",
		process.env.DB_USER || "root",
		process.env.DB_PASS || "senai",
		{
			host: process.env.DB_HOST || "localhost",
			port: process.env.DB_PORT || 3306,
			dialect: "mysql",
			logging: false
		}
	)
}

module.exports = conn
