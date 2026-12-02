/* ===== pagina inicial ===== */
const esqueleto = (n) => Array.from({ length: n }, () =>
    '<article class="card esqueleto" aria-hidden="true"><div class="card__img"></div><div class="card__nome">&nbsp;</div><div class="card__preco">&nbsp;</div></article>').join('')
const destaques = $('#destaques')
destaques.innerHTML = esqueleto(6)

// faixa rolante: o texto e duplicado para o loop nao ter emenda
const FRASES = ['Frete segurado grátis', 'Revisão gratuita no 1º ano', 'Certificado de autenticidade', '5% off no PIX', 'Troca em 30 dias', 'Distribuidor autorizado']
$('#letreiro').innerHTML = [...FRASES, ...FRASES].map((f) => `<span>${f}</span>`).join('')

/* ---------- hero: alterna entre tres relogios em destaque ---------- */
function montarHero(lista) {
    const refs = ['FW-ROL-01', 'CR-OME-01', 'FW-HAM-01']
    let escolha = refs.map((r) => lista.find((p) => p.referencia === r)).filter(Boolean)
    if (escolha.length < 3) escolha = lista.filter((p) => p.disponivel > 0).slice(0, 3)
    if (!escolha.length) return
    const palco = $('#palco'), seletor = $('#seletor'), legenda = $('#legenda')
    let atual = 0, timer
    seletor.innerHTML = escolha.map((p, i) => `<button role="tab" aria-label="${esc(p.nome)}" data-i="${i}"></button>`).join('')
    function mostrarHero(i) {
        atual = i
        const p = escolha[i]
        palco.querySelectorAll(':scope > svg, :scope > img').forEach((x) => x.remove())
        palco.classList.toggle('hero__palco--foto', fotosProduto(p).length > 0)
        palco.insertAdjacentHTML('beforeend', imagemProduto(p).replace('loading="lazy"', 'fetchpriority="high"'))
        legenda.innerHTML = `<div><span>${String(i + 1).padStart(2, '0')} / ${String(escolha.length).padStart(2, '0')} · ${esc(p.marca?.nome)}</span><br><a href="${urlProduto(p)}">${esc(p.nome)}</a></div><span>${brl(p.preco)}</span>`
        seletor.querySelectorAll('button').forEach((b, j) => { b.classList.toggle('ativo', j === i); b.setAttribute('aria-selected', j === i) })
    }
    const girar = () => { clearInterval(timer); timer = setInterval(() => mostrarHero((atual + 1) % escolha.length), 5500) }
    seletor.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { mostrarHero(Number(b.dataset.i)); girar() } })
    mostrarHero(0)
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) girar()
}

/* ---------- grade de destaques com abas por colecao ---------- */
function montarDestaques(lista, categorias) {
    const abas = $('#abasHome')
    abas.insertAdjacentHTML('beforeend', categorias.map((c) => `<a href="#" data-cat="${c.codCategoria}">${esc(c.nome)}</a>`).join(''))
    // disponiveis primeiro, para a vitrine nao abrir com "esgotado"
    const ordenada = [...lista].sort((a, b) => (b.disponivel > 0) - (a.disponivel > 0))
    function desenhar(cat) {
        const nome = categorias.find((c) => String(c.codCategoria) === cat)?.nome
        const filtrada = cat ? ordenada.filter((p) => String(p.codCategoria ?? p.categoria?.codCategoria) === cat) : ordenada
        $('#migalhaSub').textContent = nome ? `Coleção ${nome}` : 'Destaques da semana'
        destaques.innerHTML = filtrada.length ? filtrada.slice(0, 6).map(cardProduto).join('') : '<p class="vazio">Nenhum relógio nesta coleção por enquanto.</p>'
    }
    abas.addEventListener('click', (e) => {
        const a = e.target.closest('a[data-cat]'); if (!a) return
        e.preventDefault()
        abas.querySelectorAll('a').forEach((x) => x.classList.toggle('ativo', x === a))
        desenhar(a.dataset.cat)
    })
    desenhar('')
}

/* ---------- colecoes (um relogio representativo por categoria) ---------- */
function montarColecoes(lista, categorias) {
    $('#listaColecoes').style.gridTemplateColumns = innerWidth > 900 ? `repeat(${Math.min(Math.max(categorias.length, 1), 5)}, 1fr)` : ''
    $('#listaColecoes').innerHTML = categorias.map((c, i) => {
        const daCat = lista.filter((p) => p.categoria?.nome === c.nome)
        const capa = daCat.find((p) => p.disponivel > 0) || daCat[0]
        return `<a href="${pagina('catalogo.html')}?categoria=${c.codCategoria}">
          <span class="colecoes__n">${String(i + 1).padStart(2, '0')} — ${daCat.length} ${daCat.length === 1 ? 'modelo' : 'modelos'}</span>
          <div class="colecoes__img">${capa ? imagemProduto(capa) : ''}</div>
          <strong>${esc(c.nome)}</strong><small>${esc(c.descricao || '')}</small></a>`
    }).join('')
}

/* ---------- lookbook: field watches (campo / militar) ---------- */
function montarLookbook(lista, categorias) {
    const mergulho = categorias.find((c) => /field|campo/i.test(c.nome))
    let pecas = mergulho ? lista.filter((p) => p.categoria?.nome === mergulho.nome) : []
    if (pecas.length < 3) pecas = pecas.concat(lista.filter((p) => !pecas.includes(p))).slice(0, 3)
    pecas = pecas.slice(0, 3)
    $('#lookImgs').innerHTML = pecas.map((p) => `<div>${imagemProduto(p)}</div>`).join('')
    $('#lookLista').innerHTML = pecas.map((p) => `<li><a href="${urlProduto(p)}">${esc(p.nome)}</a><span>${brl(p.preco)}</span></li>`).join('')
    if (mergulho) $('#lookBtn').href = `${pagina('catalogo.html')}?categoria=${mergulho.codCategoria}`
}

/* ---------- marcas ---------- */
function montarMarcas(marcas) {
    $('#listaMarcas').innerHTML = marcas.map((m) =>
        `<a href="${pagina('catalogo.html')}?marca=${m.codMarca}"><b>${esc(m.nome)}</b><small>${esc(m.pais || '')}</small></a>`).join('')
}

;(async () => {
    const [r, c, m] = await Promise.all([api('/produtos'), api('/categorias'), api('/marcas'), carregarRegras()])
    if (!r.ok) {
        destaques.innerHTML = `<p class="vazio">${esc(r.dados?.message || 'Não foi possível carregar os relógios.')} Verifique se o servidor está no ar.</p>`
        return
    }
    const lista = r.dados, categorias = c.ok ? c.dados : []
    montarHero(lista)
    montarDestaques(lista, categorias)
    montarColecoes(lista, categorias)
    montarLookbook(lista, categorias)
    if (m.ok) montarMarcas(m.dados)
})()
