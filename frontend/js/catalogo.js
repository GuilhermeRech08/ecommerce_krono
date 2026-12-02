const fNome = $('#fNome'), fMarca = $('#fMarca'), fFaixa = $('#fFaixa'), fOrdem = $('#fOrdem'), abas = $('#abas')
const lista = $('#lista'), contagem = $('#contagem')
let fCat = '' // categoria escolhida nas abas
let categorias = []

const esqueleto = (n) => Array.from({ length: n }, () =>
    '<article class="card esqueleto" aria-hidden="true"><div class="card__img"></div><div class="card__nome">&nbsp;</div><div class="card__preco">&nbsp;</div></article>').join('')

async function carregarFiltros() {
    const [c, m] = await Promise.all([api('/categorias'), api('/marcas'), carregarRegras()])
    if (c.ok) {
        categorias = c.dados
        abas.insertAdjacentHTML('beforeend', c.dados.map((x) => `<a href="catalogo.html?categoria=${x.codCategoria}" data-cat="${x.codCategoria}">${esc(x.nome)}</a>`).join(''))
    }
    if (m.ok) m.dados.forEach((x) => fMarca.insertAdjacentHTML('beforeend', `<option value="${x.codMarca}">${esc(x.nome)}</option>`))
    const q = new URLSearchParams(location.search)
    fCat = q.get('categoria') || ''; fMarca.value = q.get('marca') || ''; fFaixa.value = q.get('faixa') || ''; fNome.value = q.get('nome') || ''
    marcarAba()
    if (location.hash === '#busca') fNome.focus()
}
function marcarAba() {
    abas.querySelectorAll('a').forEach((a) => a.classList.toggle('ativo', a.dataset.cat === fCat))
    const nome = categorias.find((c) => String(c.codCategoria) === fCat)?.nome
    $('#migalhaSub').textContent = nome || 'Todos os relógios'
    document.title = `${nome || 'Relógios'} | Krono`
}
// mantem a URL em sincronia para o link poder ser compartilhado
function atualizarURL() {
    const q = new URLSearchParams()
    if (fCat) q.set('categoria', fCat)
    if (fMarca.value) q.set('marca', fMarca.value)
    if (fFaixa.value) q.set('faixa', fFaixa.value)
    if (fNome.value.trim()) q.set('nome', fNome.value.trim())
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''))
}
async function listar() {
    atualizarURL()
    const q = new URLSearchParams()
    if (fNome.value.trim()) q.set('nome', fNome.value.trim())
    if (fCat) q.set('categoria', fCat)
    if (fMarca.value) q.set('marca', fMarca.value)
    if (fFaixa.value) q.set('faixa', fFaixa.value)
    q.set('ordem', fOrdem.value)
    const r = await api('/produtos/buscar?' + q.toString())
    if (!r.ok) { lista.innerHTML = `<p class="vazio">${esc(r.dados?.message || 'Erro ao carregar')}</p>`; contagem.textContent = ''; return }
    contagem.textContent = r.dados.length === 1 ? '1 relógio' : `${r.dados.length} relógios`
    lista.innerHTML = r.dados.length ? r.dados.map(cardProduto).join('') : '<p class="vazio">Nenhum relógio encontrado. Tente outro nome ou <a href="catalogo.html">limpe os filtros</a>.</p>'
}
abas.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-cat]'); if (!a) return
    e.preventDefault()
    fCat = a.dataset.cat; marcarAba(); listar()
})
let tempo
fNome.addEventListener('input', () => { clearTimeout(tempo); tempo = setTimeout(listar, 300) })
;[fMarca, fFaixa, fOrdem].forEach((el) => el.addEventListener('change', listar))
lista.innerHTML = esqueleto(6)
carregarFiltros().then(listar) // a listagem carrega automaticamente ao abrir a tela
