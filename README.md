# KRONO.

**E-commerce de relógios**: do primeiro relógio de quem está começando até peças de luxo.

Projeto full-stack desenvolvido por **Guilherme Rech**, na **Escola SESI SENAI**.

---

## Sobre o projeto

A Krono vende relógios de marcas consagradas em **4 coleções**: Field Watch, Cronógrafo, Dress Watch e Mergulho. Cada coleção tem **3 faixas de preço**: Básico, Médio e Luxo, do Casio Duro ao Rolex Submariner.

O cliente navega e monta o carrinho sem precisar de conta, e só faz login para fechar o pedido. O administrador tem um painel para controlar o catálogo, o estoque, os pedidos, as entregas e os relatórios de venda.

O visual segue a estética de marca de streetwear: preto, branco e **verde-musgo**, com as fontes IBM Plex Mono e Archivo Black.

## Funcionalidades

**Área pública**
- Vitrine com destaques, coleções e faixa de vantagens
- Catálogo em cards com busca por nome e filtros por coleção, marca, faixa e preço
- Página do relógio com galeria de fotos, ficha técnica e sugestões da mesma coleção
- Carrinho no LocalStorage, que mostra os descontos antes do login
- Cadastro com validação matemática do CPF e endereço preenchido pelo CEP (ViaCEP)

**Área do cliente** (login obrigatório)
- Finalizar o pedido no PIX, cartão ou boleto, com cupom opcional
- Histórico de pedidos com status do pagamento, rastreio da entrega e cada desconto separado
- Edição do perfil e dos endereços

**Painel administrativo** (perfil ADMIN)
- Faturamento, ticket médio e gráficos com Chart.js (faturamento mensal, vendas por coleção, mais vendidos)
- Cadastro de relógios com fotos, faixa de preço e estoque inicial
- Entrada e saída de estoque, com alerta de reposição
- Categorias, marcas e cupons
- Status de pedidos e entregas (transportadora, rastreio, previsão)

## Regras de negócio

Os descontos são calculados **sempre no servidor**, nesta ordem, cada um sobre o que sobrou do anterior:

| Ordem | Desconto | Regra |
|---|---|---|
| 1 | **Progressivo** | acima de R$ 10.000 → **10%** · acima de R$ 30.000 → **15%** (vale só a maior faixa) |
| 2 | **Cupom** | percentual ou valor fixo, com mínimo, validade e limite de usos |
| 3 | **PIX** | **5%** extra |

O frete segurado é grátis em todos os pedidos.

> Exemplo: Omega Speedmaster (R$ 54.900) no PIX com o cupom `BEMVINDO10`:
> −15% → −10% → −5% = **R$ 39.898,57**, uma economia de R$ 15.001,43.

**Outras regras do sistema:**
- O pedido só fecha se houver estoque. Tudo acontece numa transação única: confere o estoque, grava o pedido e dá baixa no estoque.
- Um relógio com estoque zero não entra no carrinho, e o site mostra um alerta.
- Cancelar um pedido devolve os itens ao estoque. Pedido entregue não pode ser cancelado.
- Pedido no boleto ainda não pago não pode ser despachado.
- Relógio que já foi vendido não é apagado, só desativado, para o histórico continuar existindo.

## Tecnologias

| Parte | Stack |
|---|---|
| **Front-end** | HTML, CSS e JavaScript puro · Chart.js · ViaCEP |
| **Back-end** | Node.js · Express 5 · Sequelize 6 · MySQL 8 |
| **Segurança** | bcrypt (senhas) · JWT (rotas privadas, válido por 3h) |
| **Deploy** | Railway (API + MySQL) · Vercel (site) |

## Estrutura

```
├── backend/
│   ├── index.js          sobe o Express e registra as rotas
│   ├── db/conn.js        conexão com o MySQL (MYSQL_URL no Railway, DB_* no local)
│   ├── models/           uma tabela por arquivo + rel.js com os relacionamentos
│   ├── routes/           caminhos de cada recurso + middlewares
│   ├── controller/       recebe a requisição e devolve a resposta
│   ├── services/         regras de negócio e acesso ao banco
│   ├── middleware/       autenticação JWT e acesso de admin
│   ├── utils/            AppError, desconto, validarCpf...
│   └── seed.js           cria as tabelas e os dados de exemplo
├── frontend/
│   ├── index.html        vitrine
│   ├── html/             loja, produto, carrinho, login, cadastro, pedidos, perfil e admin
│   ├── css/style.css
│   ├── js/               um script por página + api.js (funções comuns)
│   └── img/relogios/     fotos de cada relógio
├── diagramasUML/         diagramas e documentação (.png e .pdf)
└── rest_client.http      testes de integração da API
```

Uma requisição passa por: `routes` → `middleware` → `controller` → `service` → `models`.

**Banco de dados (10 tabelas):** Usuario, Endereco, Categoria, Marca, Produto, Estoque, Cupom, Pedido, ItemPedido e Entrega.

## Como rodar localmente

**Pré-requisitos:** Node.js 20+ e MySQL 8.

```bash
cd backend
cp .env.example .env    # ajuste o usuário e a senha do MySQL
npm install
npm run seed            # cria as tabelas e os dados de exemplo (apaga o que existir)
npm run dev             # API em http://localhost:3000
```

Depois abra a pasta `frontend` com o **Live Server** do VS Code (ou `npx serve frontend`).

**Logins de exemplo**

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | `admin@krono.com.br` | `Admin@123` |
| Cliente | `cliente@teste.com` | `Cliente@123` |

**Cupons:** `BEMVINDO10` (10% a partir de R$ 5.000) e `KRONO500` (R$ 500 a partir de R$ 20.000).

## Testes da API

O arquivo [`rest_client.http`](rest_client.http) tem **130 requisições** organizadas por área, cobrindo todas as rotas: casos de sucesso, erros de validação, permissões e as regras de desconto.

1. Instale a extensão **REST Client** no VS Code.
2. Rode `npm run seed` e `npm run dev`.
3. Execute as requisições **de cima para baixo**. O token do login entra sozinho nas requisições seguintes.

O título de cada requisição mostra o status esperado, por exemplo `[409] Estoque insuficiente`.

## Deploy

| Serviço | Pasta raiz | Configuração |
|---|---|---|
| **Railway** | `backend` | variáveis `MYSQL_URL` (do plugin MySQL) e `JWT_SECRET` · rode `npm run seed` uma vez |
| **Vercel** | `frontend` | troque a URL da API em `frontend/js/config.js` pela do Railway |

## Documentação

| Arquivo | Conteúdo |
|---|---|
| [`classe.png`](diagramasUML/classe.png) | Modelagem das classes em UML |
| [`caso_de_uso.png`](diagramasUML/caso_de_uso.png) | Diagrama de casos de uso |
| [`requisitos.pdf`](diagramasUML/requisitos.pdf) | Requisitos funcionais, não-funcionais e regras de negócio |
| [`infraestrutura.pdf`](diagramasUML/infraestrutura.pdf) | Software e hardware para rodar e para desenvolver |

---

Feito por **Guilherme Rech** · Escola SESI SENAI
