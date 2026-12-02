const alvo = $('#produto')
const id = new URLSearchParams(location.search).get('id')
const MOV = { AUTOMATICO: 'Automático', MANUAL: 'Corda manual', QUARTZO: 'Quartzo' }

async function carregar() {
    if (!id) { alvo.innerHTML = '<p class="vazio">Relógio não informado. <a href="catalogo.html">Voltar à loja</a></p>'; return }
    const [r] = await Promise.all([api('/produtos/' + encodeURIComponent(id)), carregarRegras()])
    if (!r.ok) { alvo.innerHTML = `<p class="vazio">${esc(r.dados?.message || 'Relógio não encontrado.')} <a href="catalogo.html">Voltar à loja</a></p>`; return }
    const p = r.dados
    document.title = `${p.nome} | Krono`
    const zerado = !p.disponivel || p.disponivel <= 0
    const mov = MOV[p.movimento] || p.movimento
    const chips = [p.diametroMm && `${p.diametroMm} mm`, mov, p.materialCaixa, p.resistenciaAgua && `${p.resistenciaAgua} m`].filter(Boolean)
    const estoque = zerado ? 'Esgotado no momento' : p.disponivel <= 2 ? `Últimas ${p.disponivel} unidade${p.disponivel > 1 ? 's' : ''}` : `${p.disponivel} em estoque · pronta entrega`
    alvo.innerHTML = `<a class="voltar" href="catalogo.html">← Voltar à loja</a>
    <div class="produto">
      <div class="produto__galeria"><div class="produto__img" id="fotoPrincipal">${imagemProduto(p)}</div>
        ${fotosProduto(p).length > 1 ? `<div class="produto__miniaturas" id="miniaturas">${fotosProduto(p).map((_, i) => `<button type="button" data-i="${i}" class="${i ? '' : 'ativo'}" aria-label="Foto ${i + 1} de ${fotosProduto(p).length}">${imagemProduto(p, i)}</button>`).join('')}</div>` : ''}</div>
      <div class="produto__info">
        <div class="produto__marca">${esc(p.marca?.nome)} · ${esc(p.categoria?.nome)}${p.faixa ? `<span class="faixa-selo">${esc(FAIXA[p.faixa] || p.faixa)}</span>` : ''}</div>
        <h1>${esc(p.nome)}</h1>
        <p class="produto__preco">${brl(p.preco)}</p>
        <p class="produto__pix">${linhaPix(p.preco)}</p>
        ${textoFaixas() ? `<p class="produto__pix">Desconto progressivo no pedido: ${textoFaixas()}</p>` : ''}

        <div class="rotulo">Especificações:</div>
        <div class="chips">${chips.map((c, i) => `<span class="chip ${i === 0 ? 'ativo' : ''}">${esc(c)}</span>`).join('')}</div>

        <div class="compra">
          <input type="number" id="qtd" min="1" max="${Math.max(1, p.disponivel || 1)}" value="1" aria-label="Quantidade" ${zerado ? 'disabled' : ''}>
          <button class="btn-carrinho" id="add" ${zerado ? 'aria-disabled="true"' : ''}>${zerado ? 'Esgotado' : 'Adicionar ao carrinho'}</button>
        </div>
        <div class="estoque-info ${zerado ? 'zerado' : p.disponivel <= 2 ? 'pouco' : ''}">${estoque}</div>

        <div class="descricao">
          <div class="rotulo">Descrição</div>
          <p>${esc(p.nome)}</p>
          <p>${esc(p.descricao || 'Relógio selecionado e revisado pelo nosso relojoeiro antes do envio.')}</p>
          <p>Cada peça é conferida por relojoeiro antes do envio, acompanha certificado de autenticidade e caixa original, e tem revisão gratuita no primeiro ano de uso.</p>
          <div class="rotulo" style="margin-top:28px">Detalhes</div>
          <table class="ficha"><tbody>
            <tr><td>Referência</td><td>${esc(p.referencia)}</td></tr>
            <tr><td>Categoria</td><td>${esc(p.categoria?.nome || '-')}${p.categoria?.descricao ? ' — ' + esc(p.categoria.descricao) : ''}</td></tr>
            <tr><td>Classificação</td><td>${esc(FAIXA[p.faixa] || '-')}</td></tr>
            <tr><td>Movimento</td><td>${esc(mov)}</td></tr>
            <tr><td>Material da caixa</td><td>${esc(p.materialCaixa || '-')}</td></tr>
            <tr><td>Diâmetro</td><td>${p.diametroMm ? p.diametroMm + ' mm' : '-'}</td></tr>
            <tr><td>Resistência à água</td><td>${p.resistenciaAgua ? p.resistenciaAgua + ' m' : '-'}</td></tr>
            <tr><td>Origem</td><td>${esc(p.marca?.pais || '-')}</td></tr>
          </tbody></table>
        </div>
        <div class="garantias">
          <div><b>Frete segurado</b>Grátis para todo o Brasil</div>
          <div><b>Autenticidade</b>Certificado assinado</div>
          <div><b>Troca</b>Em até 30 dias</div>
        </div>
      </div>
    </div>
    <section aria-labelledby="tRel"><div class="migalha"><h2 id="tRel" style="font-size:15px">Você também pode gostar</h2><span>${esc(p.categoria?.nome || '')}</span></div><div class="grade" id="relacionados"></div></section>`

    $('#add').addEventListener('click', () => {
        const qtd = Math.max(1, parseInt($('#qtd').value, 10) || 1)
        if (carrinhoAdicionar(p, qtd)) toast(`${p.nome} adicionado ao carrinho`, { href: 'carrinho.html', texto: 'Ver carrinho' })
    })
    const mini = $('#miniaturas')
    if (mini) mini.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-i]'); if (!b) return
        $('#fotoPrincipal').innerHTML = imagemProduto(p, Number(b.dataset.i))
        mini.querySelectorAll('button').forEach((x) => x.classList.toggle('ativo', x === b))
    })
    relacionados(p)
}

// tres relogios: primeiro da mesma colecao, depois completa com outros disponiveis
async function relacionados(p) {
    const r = await api('/produtos')
    const el = $('#relacionados')
    if (!r.ok) { el.closest('section').remove(); return }
    const outros = r.dados.filter((x) => x.codProduto !== p.codProduto)
    const mesma = outros.filter((x) => x.categoria?.nome === p.categoria?.nome)
    const resto = outros.filter((x) => !mesma.includes(x) && x.disponivel > 0)
    const escolha = [...mesma, ...resto].slice(0, 3)
    if (!escolha.length) { el.closest('section').remove(); return }
    el.innerHTML = escolha.map(cardProduto).join('')
}
carregar()
