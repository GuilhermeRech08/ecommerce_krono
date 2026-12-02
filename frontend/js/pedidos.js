if (exigirLogin()) carregar()
// mostra cada desconto separado; pedidos antigos (sem o detalhe) mostram so o total
function linhasDesconto(p) {
    const linha = (rotulo, valor) => valor > 0 ? `<div class="pedido__linha"><span class="mudo">${rotulo}</span><span>- ${brl(valor)}</span></div>` : ''
    const detalhado = p.descontoProgressivo + p.descontoCupom + p.descontoPix
    if (!detalhado) return linha(`Desconto${p.cupom ? ' (' + esc(p.cupom.codigo) + ')' : ''}`, p.desconto)
    return linha('Desconto progressivo', p.descontoProgressivo) + linha(`Cupom${p.cupom ? ' ' + esc(p.cupom.codigo) : ''}`, p.descontoCupom) + linha('PIX', p.descontoPix)
}
const PASSOS = [['PREPARANDO', 'Preparando'], ['EM_TRANSITO', 'Em trânsito'], ['ENTREGUE', 'Entregue']]

async function carregar() {
    const el = $('#lista')
    const r = await api('/pedidos/meus-pedidos', { auth: true })
    if (!r.ok) { el.innerHTML = `<p class="vazio">${esc(r.dados?.message || 'Erro ao carregar pedidos')}</p>`; return }
    if (!r.dados.length) { el.innerHTML = '<p class="vazio">Você ainda não fez pedidos. <a href="catalogo.html" style="border-bottom:1px solid">Ver os relógios</a></p>'; return }
    el.innerHTML = r.dados.map((p) => {
        const e = p.entrega
        const idx = e ? PASSOS.findIndex((x) => x[0] === e.status) : -1
        const passos = e && e.status !== 'CANCELADA'
            ? `<div class="passos">${PASSOS.map((x, i) => `<div class="passo ${i <= idx ? 'feito' : ''}">${x[1]}</div>`).join('')}</div>` : ''
        return `<article class="pedido">
          <div class="pedido__cab">
            <div><b>Pedido nº ${p.codPedido}</b><div class="mudo">${dataBR(p.criadoEm)}</div></div>
            <div>${selo(p.status)} ${e ? selo(e.status) : ''}</div>
          </div>
          <div class="pedido__corpo">
            ${p.itens.map((i) => `<div class="pedido__linha"><span>${i.quantidade} x ${esc(i.produto?.nome)}</span><span>${brl(i.precoUnitario * i.quantidade)}</span></div>`).join('')}
            <div class="pedido__linha"><span class="mudo">Subtotal</span><span>${brl(p.subtotal)}</span></div>
            ${linhasDesconto(p)}
            <div class="pedido__linha"><b>Total</b><b>${brl(p.total)}</b></div>
            ${passos}
            ${e ? `<p class="mudo" style="margin-top:12px">${e.transportadora ? esc(e.transportadora) + '. ' : ''}${e.codigoRastreio ? 'Rastreio: ' + esc(e.codigoRastreio) + '. ' : ''}${e.previsaoEntrega ? 'Previsão: ' + dataBR(e.previsaoEntrega + 'T12:00:00') + '.' : ''}</p>` : ''}
            ${p.endereco ? `<p class="mudo">Entrega em ${esc(p.endereco.rua)}, ${esc(p.endereco.numero)} - ${esc(p.endereco.cidade)}/${esc(p.endereco.uf)}</p>` : ''}
          </div></article>`
    }).join('')
}
