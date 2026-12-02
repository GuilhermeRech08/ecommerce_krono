# Krono - e-commerce de relógios

Mesma estrutura do projeto base (`backend/` com controller, models, middleware, db; `frontend/` com html e js), expandida para **10 tabelas**:
Usuario, Endereco, Categoria, Marca, Produto, Estoque, Cupom, Pedido, ItemPedido, Entrega.

## Rodar localmente
```bash
cd backend
cp .env.example .env      # ajuste usuario/senha do MySQL
npm install
npm run seed              # recria as tabelas e popula (ATENCAO: apaga dados)
npm run dev               # http://localhost:3000
```
Frontend: abra `frontend/` com Live Server (ou `npx serve frontend`). A URL da API fica em `frontend/js/config.js`.

Logins do seed: **admin** `admin@krono.com.br` / `Admin@123`; **cliente** `cliente@teste.com` / `Cliente@123`.

## Deploy
- **Railway**: crie o servico Node (raiz `backend`) e um MySQL; defina `MYSQL_URL` (referencia do plugin) e `JWT_SECRET`. Rode `npm run seed` uma vez para criar as tabelas.
- **Vercel**: projeto estatico com diretorio raiz `frontend`. Em `js/config.js` troque `https://SEU-BACKEND.up.railway.app` pela URL do Railway.

## Regras de desconto
Aplicadas sempre nesta ordem, cada uma sobre o valor que sobrou da anterior (código em `backend/utils/desconto.js`):
1. **Desconto progressivo** pelo valor dos produtos (subtotal): acima de R$ 10.000,00 → **10%**; acima de R$ 30.000,00 → **15%**. Vale só a maior faixa atingida.
2. **Cupom** (percentual ou valor fixo), com mínimo comparado ao subtotal, validade, limite de usos e status ativo.
3. **PIX**: 5% extra.
4. Frete segurado grátis.

O carrinho não calcula nada sozinho: ele chama `POST /pedidos/simular` (público) e mostra o que o servidor devolveu. As faixas ficam em `GET /pedidos/regras-desconto`. Cada pedido guarda o desconto separado em `descontoProgressivo`, `descontoCupom` e `descontoPix`.

## Entregas
- `rest_client.http`: testes de integração (extensão REST Client). Rode `npm run seed` e execute de cima para baixo; o token do login entra sozinho nas requisições seguintes. São 130 requisições cobrindo todas as rotas, cada uma com o status esperado no título.
- `diagramasUML/classe.png`: modelagem das classes em UML.
- `diagramasUML/caso_de_uso.png`: diagrama de casos de uso.
- `diagramasUML/requisitos.pdf`: requisitos funcionais, não-funcionais e regras de negócio.
- `diagramasUML/infraestrutura.pdf`: software e hardware para executar e para desenvolver.

## Catálogo e fotos
- Fotos dos relógios em `frontend/img/relogios/<pasta>/1.png, 2.png...` (a 1 é a capa). O produto guarda a lista em `imagens` (JSON) e a capa em `imagemUrl`; sem fotos, o front desenha o relógio em SVG.
- Classificação por faixa de preço no campo `faixa`: `BASICO`, `MEDIO` ou `LUXO` (filtro em `/produtos/buscar?faixa=`).
- Para adicionar um relógio ao seed: copie as fotos para uma pasta nova e acrescente uma linha em `produtos` no `backend/seed.js`. Depois de mudar o modelo, rode `npm run seed` de novo (recria as tabelas).

## Estrutura do backend
```
backend/
  index.js          sobe o Express e liga cada grupo de rotas (app.use)
  db/conn.js        conexão Sequelize (MYSQL_URL no Railway, DB_* no local)
  models/           um arquivo por tabela + rel.js com os relacionamentos
  routes/           um router por recurso: caminho + middlewares + controller
  controller/       recebe a requisição, chama o service e responde
  services/         regras de negócio e acesso ao banco (lançam AppError)
  middleware/       autenticar (JWT) e apenasAdmin
  utils/            AppError, tratarErro, campos, desconto, validarCpf
```
Fluxo de uma requisição: `routes` → `middleware` → `controller` → `service` → `models`.
Erros de regra de negócio são lançados com `new AppError(mensagem, status)` no service e convertidos em resposta pelo `tratarErro` no controller.
