// Recria as tabelas e popula dados de demonstracao. Uso: npm run seed
//   admin:   admin@krono.com.br  /  Admin@123
//   cliente: cliente@teste.com           /  Cliente@123
const bcrypt = require('bcrypt')
const conn = require('./db/conn')
const { Usuario, Endereco, Categoria, Marca, Produto, Estoque, Cupom, Pedido, ItemPedido, Entrega } = require('./models/rel')
const { calcularTotais } = require('./utils/desconto')

async function seed() {
    await conn.sync({ force: true })

    const cats = {}
    for (const [nome, descricao] of [
        ['Field Watch', 'Campo / militar: leitura rápida, robustez e pulseira de lona'],
        ['Cronógrafo', 'Esportivo / corrida: cronometragem com contadores e pulsadores'],
        ['Dress Watch', 'Social: caixa fina, mostrador limpo e pulseira de couro'],
        ['Mergulho', 'Diver: 200 m ou mais, luneta giratória e muito lume']
    ]) cats[nome] = (await Categoria.create({ nome, descricao })).codCategoria

    const marcas = {}
    for (const [nome, pais, descricao] of [
        ['Timex', 'Estados Unidos', 'Relógios acessíveis e resistentes desde 1854'],
        ['Hamilton', 'Suíça', 'Fundada na Pensilvânia em 1892, fornecedora das tropas aliadas na Segunda Guerra'],
        ['Rolex', 'Suíça', 'Genebra, referência em relógios-ferramenta desde 1905'],
        ['Tissot', 'Suíça', 'Le Locle, inovação acessível desde 1853'],
        ['Omega', 'Suíça', 'Biel, cronometragem olímpica e o primeiro relógio na Lua'],
        ['Orient', 'Japão', 'Automáticos de manufatura própria desde 1950'],
        ['Cartier', 'França', 'Joalheria parisiense desde 1847, criadora do Tank'],
        ['Jaeger-LeCoultre', 'Suíça', 'A Grande Maison do Vallée de Joux, desde 1833'],
        ['Casio', 'Japão', 'Relógios resistentes e acessíveis desde 1974'],
        ['Seiko', 'Japão', 'Manufatura japonesa desde 1881, pioneira em divers']
    ]) marcas[nome] = (await Marca.create({ nome, pais, descricao })).codMarca

    // classificacao (faixa): BASICO = entrada, MEDIO = intermediario, LUXO = alto padrao
    // fotos em frontend/img/relogios/<pasta>/1.png, 2.png...; a 1 e a capa
    // [nome, ref, categoria, marca, faixa, preco, movimento, material, diam, agua, caixa, mostrador, pulseira, qtd, pasta, nFotos ou lista de arquivos, descricao]
    const produtos = [
        ['Timex Expedition Scout 40', 'FW-TIM-01', 'Field Watch', 'Timex', 'BASICO', 899, 'QUARTZO', 'Latão com acabamento preto', 40, 50, '#2B2B2B', '#E9E1C6', '#4A5A2A', 12, 'timex-expedition-scout', 3,
            'Field watch de 40 mm com caixa em latão de acabamento preto fosco, mostrador creme com escala de 24 horas e janela de data às 3 h. A iluminação Indiglo acende o mostrador inteiro com um toque na coroa, e a pulseira de nylon verde passa por baixo da caixa, no estilo militar. Leve, resistente a respingos e pronto para o dia a dia.'],
        ['Hamilton Khaki Field Mechanical 38', 'FW-HAM-01', 'Field Watch', 'Hamilton', 'MEDIO', 5990, 'MANUAL', 'Aço inoxidável escovado', 38, 50, '#B9BCBF', '#F4F4F2', '#4A5A2A', 6, 'hamilton-khaki-field', 3,
            'Descendente direto dos relógios que a Hamilton forneceu às tropas americanas na Segunda Guerra. Caixa de aço escovado de 38 mm, mostrador branco com escala interna de 24 horas e ponteiros com material luminescente em tom bege. O calibre H-50 de corda manual oferece 80 horas de reserva de marcha; pulseira NATO verde com acabamentos em couro.'],
        ['Rolex Explorer 36', 'FW-ROL-01', 'Field Watch', 'Rolex', 'LUXO', 59900, 'AUTOMATICO', 'Aço Oystersteel', 36, 100, '#D3D6D9', '#0D0D0D', '#C9CCD1', 1, 'rolex-explorer', 3,
            'Criado após a primeira ascensão ao Everest, em 1953, o Explorer é o field watch levado ao extremo. Caixa Oyster de 36 mm em aço Oystersteel, mostrador preto laqueado com os icônicos 3, 6 e 9 em Chromalight e pulseira Oyster com fecho Oysterlock. Calibre automático 3230, certificado Cronômetro Superlativo, com cerca de 70 horas de reserva de marcha. Acompanha estojo original.'],
        ['Timex Weekender Chronograph 40', 'CR-TIM-01', 'Cronógrafo', 'Timex', 'BASICO', 1190, 'QUARTZO', 'Latão com acabamento polido', 40, 50, '#C9CCD1', '#111111', '#4A3424', 10, 'timex-weekender-chrono', 3,
            'Cronógrafo de quartzo com caixa polida de 40 mm e mostrador preto com contadores e escala de minutos em tom creme, no espírito dos cronógrafos de corrida dos anos 70. Pulseira de couro marrom com fivela gravada. Visual esportivo e precisão do quartzo por um preço de entrada.'],
        ['Tissot PRX Automatic Chronograph 42', 'CR-TIS-01', 'Cronógrafo', 'Tissot', 'MEDIO', 16900, 'AUTOMATICO', 'Aço 316L', 42, 100, '#C9CCD1', '#EDEFF1', '#C9CCD1', 4, 'tissot-prx-chrono', 2,
            'A versão cronógrafo automática da linha PRX, inspirada no Tissot dos anos 70: caixa de aço de 42 mm com pulseira integrada, mostrador branco texturizado com contadores azul-marinho e janela de data. Calibre automático A05.H31 com 60 horas de reserva de marcha e fundo transparente. Um cronógrafo suíço com forte pegada retrô.'],
        ['Omega Speedmaster Moonwatch Professional 42', 'CR-OME-01', 'Cronógrafo', 'Omega', 'LUXO', 54900, 'MANUAL', 'Aço inoxidável', 42, 50, '#C9CCD1', '#0D0D0D', '#1A1A1A', 2, 'omega-speedmaster', 3,
            'O lendário relógio que foi à Lua: qualificado pela NASA em 1965 para todas as missões tripuladas e usado na Apollo 11, em 1969. Caixa de aço de 42 mm, luneta preta com escala taquimétrica, vidro hesalite e mostrador preto com três contadores. Calibre 3861 de corda manual, Co-Axial Master Chronometer, com 50 horas de reserva. Pulseira de tecido preto com fecho dobrável.'],
        ['Orient Bambino 40', 'DR-ORI-01', 'Dress Watch', 'Orient', 'BASICO', 1590, 'AUTOMATICO', 'Aço inoxidável', 40, 30, '#C9CCD1', '#EDE3CC', '#3A2418', 8, 'orient-bambino', 3,
            'O dress watch automático mais querido para quem está começando. Mostrador creme com índices aplicados, ponteiros azulados e vidro abaulado que reforça a estética vintage dos anos 50. Movimento automático da própria Orient, visível pelo fundo transparente, e pulseira de couro marrom com textura de croco.'],
        ['Cartier Tank Must', 'DR-CAR-01', 'Dress Watch', 'Cartier', 'MEDIO', 22900, 'QUARTZO', 'Aço inoxidável', null, 30, '#D3D6D9', '#F2F0EA', '#111111', 3, 'cartier-tank-must', ['1.png', '2.png', '3.webp'],
            'O retângulo mais famoso da relojoaria, desenhado por Louis Cartier em 1917 e inspirado na silhueta dos tanques da Primeira Guerra. Caixa de aço com laterais em barra, mostrador opalino com algarismos romanos e chemin de fer, ponteiros em aço azulado e coroa com cabochão sintético azul. Movimento de quartzo e pulseira de couro preto granulado: status de joalheria histórica no pulso.'],
        ['Jaeger-LeCoultre Reverso Classic', 'DR-JLC-01', 'Dress Watch', 'Jaeger-LeCoultre', 'LUXO', 72000, 'MANUAL', 'Aço inoxidável', null, 30, '#D3D6D9', '#E9EAEC', '#111111', 1, 'jlc-reverso', 3,
            'Criado em 1931 para jogadores de polo, o Reverso tem a caixa que desliza e gira sobre o próprio eixo para proteger o mostrador, deixando à mostra um fundo de aço liso, pronto para gravação. Gadroons Art Déco nas extremidades, mostrador prateado guilhochado com algarismos árabes, pequenos segundos às 6 h e ponteiros azulados. Movimento de corda manual da manufatura e pulseira de couro preto: o ápice da relojoaria clássica.'],
        ['Casio Duro MDV-106D', 'DV-CAS-01', 'Mergulho', 'Casio', 'BASICO', 649, 'QUARTZO', 'Aço inoxidável e resina', 44, 200, '#C9CCD1', '#0D0D0D', '#C9CCD1', 15, 'casio-duro', 2,
            'O diver de entrada mais famoso do mundo. Caixa de 44 mm com 200 metros de resistência à água, luneta giratória unidirecional, ponteiros e índices luminescentes, janela de data e o marlim gravado no mostrador. Movimento de quartzo japonês e pulseira de aço: visual clássico de mergulho e resistência para o dia a dia por um preço imbatível.'],
        ['Seiko Prospex "Samurai"', 'DV-SEI-01', 'Mergulho', 'Seiko', 'MEDIO', 3990, 'AUTOMATICO', 'Aço inoxidável', 44, 200, '#C9CCD1', '#0D0D0D', '#C9CCD1', 5, 'seiko-prospex-samurai', 3,
            'Diver automático da linha Prospex, certificado para mergulho real segundo a norma ISO 6425 e com 200 metros de resistência. Caixa angulosa de aço com coroa rosqueada às 3 h, luneta unidirecional, ponteiros e índices largos com LumiBrite e data às 3 h. Calibre automático Seiko com corda manual e hacking, em pulseira de aço maciço.'],
        ['Rolex Submariner 41', 'DV-ROL-01', 'Mergulho', 'Rolex', 'LUXO', 74900, 'AUTOMATICO', 'Aço Oystersteel', 41, 300, '#D3D6D9', '#0D0D0D', '#C9CCD1', 1, 'rolex-submariner', 3,
            'Lançado em 1953, o Submariner definiu o que é um relógio de mergulho e segue como o ícone máximo da categoria. Caixa Oyster de 41 mm em Oystersteel, estanque a 300 metros, luneta giratória unidirecional com disco Cerachrom em cerâmica preta e mostrador preto com Chromalight. Calibre automático 3230, Cronômetro Superlativo, sem janela de data, em pulseira Oyster com fecho Glidelock. Acompanha estojo original.']
    ]
    const prod = []
    for (const p of produtos) {
        const arquivos = Array.isArray(p[15]) ? p[15] : Array.from({ length: p[15] }, (_, i) => `${i + 1}.png`)
        const imagens = arquivos.map((a) => `img/relogios/${p[14]}/${a}`)
        const novo = await Produto.create({
            nome: p[0], referencia: p[1], codCategoria: cats[p[2]], codMarca: marcas[p[3]], faixa: p[4], preco: p[5], movimento: p[6],
            materialCaixa: p[7], diametroMm: p[8], resistenciaAgua: p[9], corCaixa: p[10], corMostrador: p[11], corPulseira: p[12],
            imagemUrl: imagens[0], imagens, descricao: p[16]
        })
        await Estoque.create({ codProduto: novo.codProduto, quantidade: p[13] + 3, quantidadeMinima: 2 }) // +3: reposição das vendas históricas
        prod.push(novo)
    }

    await Cupom.create({ codigo: 'BEMVINDO10', tipo: 'PERCENTUAL', valor: 10, valorMinimo: 5000, usosMaximos: 100 })
    await Cupom.create({ codigo: 'KRONO500', tipo: 'VALOR', valor: 500, valorMinimo: 20000, validade: '2027-12-31' })

    const admin = await Usuario.create({ nome: 'Administrador', email: 'admin@krono.com.br', cpf: '52998224725', perfil: 'ADMIN', senha: await bcrypt.hash('Admin@123', 10) })
    const cliente = await Usuario.create({ nome: 'Cliente Demonstração', email: 'cliente@teste.com', cpf: '11144477735', telefone: '47999990000', perfil: 'CLIENTE', senha: await bcrypt.hash('Cliente@123', 10) })
    for (const u of [admin, cliente]) {
        await Endereco.create({ codUsuario: u.codUsuario, cep: '88200000', rua: 'Rua Dom Pedro II', numero: '100', bairro: 'Centro', cidade: 'Tijucas', uf: 'SC', principal: true })
    }
    const end = await Endereco.findOne({ where: { codUsuario: cliente.codUsuario } })

    // pedidos historicos (ultimos 6 meses) para alimentar os graficos
    const agora = new Date()
    // [mesesAtras, indice do produto, quantidade] - indices: 0 Scout, 1 Khaki, 2 Explorer, 3 Weekender, 4 PRX, 5 Speedmaster
    const historico = [[5, 0, 1], [5, 3, 2], [4, 1, 1], [4, 3, 1], [3, 0, 2], [3, 4, 1], [2, 1, 1], [2, 3, 1], [1, 4, 1], [1, 0, 1], [0, 1, 1]]
    for (const [mesesAtras, idx, qtd] of historico) {
        const produto = prod[idx]
        const forma = idx % 2 ? 'PIX' : 'CARTAO'
        const t = calcularTotais({ subtotal: Number(produto.preco) * qtd, cupom: null, formaPagamento: forma })
        // dia 10 de cada mes; no mes atual usa hoje se ainda nao chegou o dia 10 (evita pedido com data no futuro)
        const dia = mesesAtras === 0 ? Math.min(10, agora.getDate()) : 10
        const quando = new Date(agora.getFullYear(), agora.getMonth() - mesesAtras, dia, 14, 30)
        const ped = await Pedido.create({ codUsuario: cliente.codUsuario, codEndereco: end.codEndereco, formaPagamento: forma, subtotal: t.subtotal, desconto: t.desconto, descontoProgressivo: t.descontoProgressivo, descontoCupom: t.descontoCupom, descontoPix: t.descontoPix, frete: 0, total: t.total, status: 'PAGO' })
        await conn.query('UPDATE pedidos SET criadoEm = ? WHERE codPedido = ?', { replacements: [quando, ped.codPedido] })
        await ItemPedido.create({ codPedido: ped.codPedido, codProduto: produto.codProduto, quantidade: qtd, precoUnitario: produto.preco })
        await Entrega.create({ codPedido: ped.codPedido, status: mesesAtras === 0 ? 'EM_TRANSITO' : 'ENTREGUE', transportadora: "Brink's Segurados", codigoRastreio: 'BR' + (700000 + ped.codPedido) + 'AP', previsaoEntrega: quando.toISOString().slice(0, 10), entregueEm: mesesAtras === 0 ? null : quando })
    }
    console.log('Seed concluído: 10 tabelas, 12 relogios, 2 cupons, 2 usuarios, 11 pedidos.')
}
seed().catch(e => console.log('erro no seed:', e)).finally(() => conn.close())
