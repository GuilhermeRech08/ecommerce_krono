const itensEl = $('#itens'), conteudo = $('#conteudo'), vazio = $('#vazio')
const msg = $('#msg'), msgCupom = $('#msgCupom')
let codigoCupom = '' // o que a pessoa digitou e pediu para aplicar
let resumo = null    // ultimo calculo do servidor (POST /pedidos/simular)
let pedidoDaVez = 0  // descarta respostas antigas quando a pessoa clica rapido

// atualiza preco/estoque do carrinho com os dados atuais do servidor
async function sincronizar() {
    const c = carrinhoLer()
    if (!c.length) return
    const r = await api('/produtos')
    if (!r.ok) return
    const mapa = new Map(r.dados.map((p) => [p.codProduto, p]))
    const novo = []
    c.forEach((i) => {
        const p = mapa.get(i.codProduto)
        if (!p || p.disponivel <= 0) { toast(`"${i.nome}" ficou indisponível e saiu do carrinho`); return }
        i.preco = p.preco; i.disponivel = p.disponivel
        if (i.qtd > p.disponivel) { i.qtd = p.disponivel; toast(`Quantidade de "${i.nome}" ajustada ao estoque`) }
        novo.push(i)
    })
    carrinhoSalvar(novo)
}

function desenhar() {
    const c = carrinhoLer()
    vazio.hidden = c.length > 0
    conteudo.hidden = c.length === 0
    itensEl.innerHTML = c.map((i) => `<div class="item">
        <a class="item__img" href="produto.html?id=${i.codProduto}">${imagemProduto(i)}</a>
        <div><div class="card__marca">${esc(i.marca?.nome)}</div><h3><a href="produto.html?id=${i.codProduto}">${esc(i.nome)}</a></h3><div class="mudo" style="font-size:13px">${brl(i.preco)} cada</div>
          <div class="item__qtd"><button data-acao="menos" data-cod="${i.codProduto}" aria-label="Diminuir">−</button><span>${i.qtd}</span><button data-acao="mais" data-cod="${i.codProduto}" aria-label="Aumentar">+</button></div></div>
        <div style="text-align:right"><div>${brl(i.preco * i.qtd)}</div><button class="item__remover" data-acao="remover" data-cod="${i.codProduto}">Remover</button></div>
      </div>`).join('')
    if (c.length) calcular()
}

// O total sempre vem do servidor: assim o carrinho mostra exatamente o que sera cobrado
async function calcular() {
    const c = carrinhoLer()
    if (!c.length) return
    const vez = ++pedidoDaVez
    $('#finalizar').disabled = true
    const r = await api('/pedidos/simular', { metodo: 'POST', corpo: {
        itens: c.map((i) => ({ codProduto: i.codProduto, quantidade: i.qtd })),
        formaPagamento: $('#pagamento').value,
        codigoCupom: codigoCupom || undefined
    } })
    if (vez !== pedidoDaVez) return // chegou uma resposta mais nova
    $('#finalizar').disabled = false
    if (!r.ok) {
        resumo = null
        mostrar(msg, r.dados?.message || 'Não foi possível calcular o carrinho.', 'erro')
        return
    }
    resumo = r.dados
    mostrar(msg, '')
    if (codigoCupom) {
        if (resumo.cupomErro) mostrar(msgCupom, resumo.cupomErro, 'erro')
        else mostrar(msgCupom, `Cupom ${resumo.codigoCupom} aplicado`, 'ok')
    } else mostrar(msgCupom, '')
    desenharResumo()
}

function desenharResumo() {
    const r = resumo
    const linha = (rotulo, valor) => `<dt>${rotulo}</dt><dd>${valor}</dd>`
    $('#linhas').innerHTML =
        linha('Subtotal', brl(r.subtotal)) +
        (r.descontoProgressivo > 0 ? linha(`Desconto progressivo (${r.percentualProgressivo}%)`, '- ' + brl(r.descontoProgressivo)) : '') +
        (r.descontoCupom > 0 ? linha(`Cupom ${esc(r.codigoCupom)}`, '- ' + brl(r.descontoCupom)) : '') +
        (r.descontoPix > 0 ? linha('PIX (5%)', '- ' + brl(r.descontoPix)) : '') +
        linha('Frete segurado', 'Grátis')
    $('#rTotal').textContent = brl(r.total)

    // incentivo: quanto falta para a proxima faixa do desconto progressivo
    const inc = $('#incentivo')
    if (r.proximaFaixa) {
        inc.hidden = false
        inc.innerHTML = `Faltam <b>${brl(r.proximaFaixa.faltam)}</b> para ganhar <b>${r.proximaFaixa.percentual}% off</b> no pedido.`
    } else if (r.percentualProgressivo) {
        inc.hidden = false
        inc.innerHTML = `Você atingiu o desconto máximo de <b>${r.percentualProgressivo}%</b>.`
    } else inc.hidden = true
}

function aplicarCupom() {
    codigoCupom = $('#cupom').value.trim()
    calcular()
}

itensEl.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-acao]'); if (!b) return
    const cod = Number(b.dataset.cod)
    if (b.dataset.acao === 'mais') carrinhoAlterar(cod, 1)
    if (b.dataset.acao === 'menos') carrinhoAlterar(cod, -1)
    if (b.dataset.acao === 'remover') carrinhoRemover(cod)
    desenhar()
})
$('#aplicarCupom').addEventListener('click', aplicarCupom)
$('#cupom').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); aplicarCupom() } })
$('#pagamento').addEventListener('change', calcular)

async function carregarEnderecos() {
    const sel = $('#endereco')
    if (!getToken()) {
        $('#blocoEnd').hidden = true
        $('#finalizar').textContent = 'Entrar para finalizar'
        return
    }
    const r = await api('/enderecos', { auth: true })
    if (r.ok) sel.innerHTML = r.dados.map((e) => `<option value="${e.codEndereco}">${esc(e.rua)}, ${esc(e.numero)} - ${esc(e.cidade)}/${esc(e.uf)}${e.principal ? ' (principal)' : ''}</option>`).join('')
}

$('#finalizar').addEventListener('click', async () => {
    mostrar(msg, '')
    if (!getToken()) { location.href = 'login.html?voltar=carrinho.html'; return } // checkout so com login
    const c = carrinhoLer()
    if (!c.length) return
    const codEndereco = Number($('#endereco').value)
    if (!codEndereco) return mostrar(msg, 'Cadastre um endereço no seu perfil para continuar.', 'erro')
    $('#finalizar').disabled = true
    const r = await api('/pedidos', { metodo: 'POST', auth: true, corpo: {
        itens: c.map((i) => ({ codProduto: i.codProduto, quantidade: i.qtd })),
        codEndereco, formaPagamento: $('#pagamento').value,
        // so manda o cupom se o servidor aceitou na simulacao
        codigoCupom: resumo && resumo.codigoCupom ? resumo.codigoCupom : undefined
    } })
    $('#finalizar').disabled = false
    if (!r.ok) { mostrar(msg, r.dados?.message || 'Não foi possível finalizar o pedido.', 'erro'); return sincronizar().then(desenhar) }
    const p = r.dados
    carrinhoLimpar()
    conteudo.hidden = true; vazio.hidden = true
    const conf = $('#confirmacao'); conf.hidden = false
    conf.innerHTML = `<div class="confirmacao">
        <span class="nota">Pedido recebido</span><h2>Pedido nº ${p.codPedido} confirmado</h2>
        <p class="mudo">Total de ${brl(p.total)}${p.desconto > 0 ? ` (você economizou ${brl(p.desconto)})` : ''}. ${p.status === 'PAGO' ? 'Pagamento confirmado.' : 'Aguardando a compensação do boleto.'} Previsão de entrega: ${p.entrega?.previsaoEntrega ? dataBR(p.entrega.previsaoEntrega + 'T12:00:00') : 'em breve'}.</p>
        <a class="btn" href="pedidos.html">Acompanhar pedido</a></div>`
})

;(async () => { await sincronizar(); desenhar(); carregarEnderecos() })()
