const Usuario = require("./Usuario")
const Endereco = require("./Endereco")
const Categoria = require("./Categoria")
const Marca = require("./Marca")
const Produto = require("./Produto")
const Estoque = require("./Estoque")
const Cupom = require("./Cupom")
const Pedido = require("./Pedido")
const ItemPedido = require("./ItemPedido")
const Entrega = require("./Entrega")

// Usuário 1:N Endereço (excluir o usuário apaga os endereços dele junto)
Usuario.hasMany(Endereco, {
	foreignKey: "codUsuario",
	as: "enderecos",
	onDelete: "CASCADE"
})

Endereco.belongsTo(Usuario, {
	foreignKey: "codUsuario",
	as: "usuario"
})

// RESTRICT: o banco recusa apagar um registro que ainda e usado por outro
// (ex.: categoria com produtos, endereco com pedidos). Sem isso o MySQL apagava tudo em cascata.

// Categoria 1:N Produto
Categoria.hasMany(Produto, {
	foreignKey: "codCategoria",
	as: "produtos",
	onDelete: "RESTRICT"
})

Produto.belongsTo(Categoria, {
	foreignKey: "codCategoria",
	as: "categoria",
	onDelete: "RESTRICT"
})

// Marca 1:N Produto
Marca.hasMany(Produto, {
	foreignKey: "codMarca",
	as: "produtos",
	onDelete: "RESTRICT"
})

Produto.belongsTo(Marca, {
	foreignKey: "codMarca",
	as: "marca",
	onDelete: "RESTRICT"
})

// Produto 1:1 Estoque
Produto.hasOne(Estoque, {
	foreignKey: "codProduto",
	as: "estoque",
	onDelete: "CASCADE"
})

Estoque.belongsTo(Produto, {
	foreignKey: "codProduto",
	as: "produto"
})

// Usuário 1:N Pedido
Usuario.hasMany(Pedido, {
	foreignKey: "codUsuario",
	as: "pedidos",
	onDelete: "RESTRICT"
})

Pedido.belongsTo(Usuario, {
	foreignKey: "codUsuario",
	as: "usuario",
	onDelete: "RESTRICT"
})

// Endereço 1:N Pedido
Endereco.hasMany(Pedido, {
	foreignKey: "codEndereco",
	as: "pedidos",
	onDelete: "RESTRICT"
})

Pedido.belongsTo(Endereco, {
	foreignKey: "codEndereco",
	as: "endereco",
	onDelete: "RESTRICT"
})

// Cupom 1:N Pedido
Cupom.hasMany(Pedido, {
	foreignKey: "codCupom",
	as: "pedidos",
	onDelete: "RESTRICT"
})

Pedido.belongsTo(Cupom, {
	foreignKey: "codCupom",
	as: "cupom",
	onDelete: "RESTRICT"
})

// Pedido 1:N ItemPedido
Pedido.hasMany(ItemPedido, {
	foreignKey: "codPedido",
	as: "itens",
	onDelete: "CASCADE"
})

ItemPedido.belongsTo(Pedido, {
	foreignKey: "codPedido",
	as: "pedido"
})

// Produto 1:N ItemPedido
Produto.hasMany(ItemPedido, {
	foreignKey: "codProduto",
	as: "itensPedido",
	onDelete: "RESTRICT"
})

ItemPedido.belongsTo(Produto, {
	foreignKey: "codProduto",
	as: "produto",
	onDelete: "RESTRICT"
})

// Pedido 1:1 Entrega
Pedido.hasOne(Entrega, {
	foreignKey: "codPedido",
	as: "entrega",
	onDelete: "CASCADE"
})

Entrega.belongsTo(Pedido, {
	foreignKey: "codPedido",
	as: "pedido"
})

module.exports = {
	Usuario,
	Endereco,
	Categoria,
	Marca,
	Produto,
	Estoque,
	Cupom,
	Pedido,
	ItemPedido,
	Entrega
}
