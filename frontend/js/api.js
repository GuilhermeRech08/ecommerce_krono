/* ===== utilidades compartilhadas por todas as paginas ===== */
const EM_HTML = location.pathname.includes('/html/')
const pagina = (nome) => (EM_HTML ? '' : 'html/') + nome
const home = () => (EM_HTML ? '../index.html' : 'index.html')

const brl = (n) => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const $ = (sel, raiz = document) => raiz.querySelector(sel)

/* ---------- sessao (JWT) ---------- */
const getToken = () => localStorage.getItem('ap_token')
const getUsuario = () => { try { return JSON.parse(localStorage.getItem('ap_usuario')) } catch { return null } }
const salvarSessao = (d) => {
    localStorage.setItem('ap_token', d.token)
    localStorage.setItem('ap_usuario', JSON.stringify({ codUsuario: d.codUsuario, nome: d.nome, perfil: d.perfil }))
}
function sair(redirecionar = true) {
    localStorage.removeItem('ap_token'); localStorage.removeItem('ap_usuario')
    if (redirecionar) location.href = home()
}
// controle de rotas privadas no frontend
function exigirLogin() {
    if (!getToken()) {
        location.href = pagina('login.html') + '?voltar=' + encodeURIComponent(location.pathname.split('/').pop())
        return false
    }
    return true
}
function exigirAdmin() {
    if (!exigirLogin()) return false
    const u = getUsuario()
    if (!u || u.perfil !== 'ADMIN') {
        alert('Área restrita a administradores.')
        location.href = home()
        return false
    }
    return true
}

/* ---------- chamadas a API ---------- */
async function api(caminho, { metodo = 'GET', corpo, auth = false } = {}) {
    const headers = {}
    if (corpo !== undefined) headers['Content-Type'] = 'application/json'
    if (auth && getToken()) headers.Authorization = 'Bearer ' + getToken()
    let resp
    try {
        resp = await fetch(API_URL + caminho, { method: metodo, headers, body: corpo !== undefined ? JSON.stringify(corpo) : undefined })
    } catch (e) {
        return { ok: false, status: 0, dados: { message: 'Não foi possível conectar ao servidor.' } }
    }
    let dados = null
    try { dados = await resp.json() } catch { dados = null }
    if (resp.status === 401 && auth) { // token ausente, invalido ou expirado
        sair(false)
        location.href = pagina('login.html') + '?voltar=' + encodeURIComponent(location.pathname.split('/').pop())
    }
    return { ok: resp.ok, status: resp.status, dados }
}
function mostrar(el, texto, tipo = '') {
    el.className = 'msg' + (tipo ? ' msg--' + tipo : '')
    el.textContent = texto || ''
}
function toast(texto, acao) {
    document.querySelectorAll(".toast").forEach((x) => x.remove())
    const t = document.createElement("div")
    t.className = "toast"; t.setAttribute("role", "status"); t.textContent = texto
    if (acao) { const a = document.createElement("a"); a.href = acao.href; a.textContent = acao.texto; t.append(document.createElement("br"), a) }
    document.body.appendChild(t)
    setTimeout(() => t.remove(), 3600)
}

/* ---------- CPF (validacao matematica) e ViaCEP ---------- */
function validarCPF(cpf) {
    cpf = String(cpf || '').replace(/\D/g, '')
    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false
    const dv = (base, peso) => {
        let soma = 0
        for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (peso - i)
        const r = (soma * 10) % 11
        return r === 10 ? 0 : r
    }
    return dv(cpf.slice(0, 9), 10) === Number(cpf[9]) && dv(cpf.slice(0, 10), 11) === Number(cpf[10])
}
const mascaraCPF = (v) => v.replace(/\D/g, '').slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2')
const mascaraCEP = (v) => v.replace(/\D/g, '').slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2')
async function buscarCEP(cep) {
    cep = String(cep).replace(/\D/g, '')
    if (cep.length !== 8) return null
    try {
        const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
        const d = await r.json()
        return d.erro ? null : d // { logradouro, bairro, localidade, uf }
    } catch { return null }
}

/* ---------- carrinho (LocalStorage) ---------- */
const CHAVE_CARRINHO = 'ap_carrinho'
const carrinhoLer = () => { try { return JSON.parse(localStorage.getItem(CHAVE_CARRINHO)) || [] } catch { return [] } }
function carrinhoSalvar(c) { localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(c)); atualizarBadge() }
const carrinhoTotalItens = () => carrinhoLer().reduce((s, i) => s + i.qtd, 0)
const carrinhoSubtotal = () => carrinhoLer().reduce((s, i) => s + i.qtd * i.preco, 0)
function carrinhoAdicionar(p, qtd = 1) {
    // regra de negocio: estoque zerado bloqueia a acao com alerta
    if (!p.disponivel || p.disponivel <= 0) {
        alert(`Estoque zerado: "${p.nome}" não pode ser adicionado ao carrinho.`)
        return false
    }
    const c = carrinhoLer()
    const item = c.find((i) => i.codProduto === p.codProduto)
    const nova = (item ? item.qtd : 0) + qtd
    if (nova > p.disponivel) {
        alert(`Há apenas ${p.disponivel} unidade(s) disponível(is) de "${p.nome}".`)
        return false
    }
    if (item) { item.qtd = nova; item.disponivel = p.disponivel; item.preco = p.preco }
    else c.push({
        codProduto: p.codProduto, nome: p.nome, preco: p.preco, qtd, disponivel: p.disponivel,
        marca: { nome: p.marca?.nome }, categoria: { nome: p.categoria?.nome },
        corCaixa: p.corCaixa, corMostrador: p.corMostrador, corPulseira: p.corPulseira, imagemUrl: p.imagemUrl, imagens: fotosProduto(p).slice(0, 1)
    })
    carrinhoSalvar(c)
    return true
}
function carrinhoAlterar(cod, delta) {
    const c = carrinhoLer(); const i = c.find((x) => x.codProduto === cod)
    if (!i) return
    const nova = i.qtd + delta
    if (nova > i.disponivel) { alert(`Há apenas ${i.disponivel} unidade(s) disponível(is).`); return }
    if (nova <= 0) return carrinhoRemover(cod)
    i.qtd = nova; carrinhoSalvar(c)
}
function carrinhoRemover(cod) { carrinhoSalvar(carrinhoLer().filter((i) => i.codProduto !== cod)) }
const carrinhoLimpar = () => carrinhoSalvar([])

/* ---------- relogio desenhado em SVG (quando o produto nao tem imagemUrl) ---------- */
let _svgSeq = 0
function ajustar(hex, pct) {
    let h = String(hex || '#888888').replace('#', '')
    if (h.length === 3) h = h.split('').map((c) => c + c).join('')
    const n = parseInt(h, 16); const alvo = pct < 0 ? 0 : 255; const t = Math.abs(pct) / 100
    const mix = (c) => Math.round((alvo - c) * t + c)
    const r = mix((n >> 16) & 255), g = mix((n >> 8) & 255), b = mix(n & 255)
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)
}
function claro(hex) {
    const h = String(hex || '#000').replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
    return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > 0.55
}
function relogioSVG(p) {
    const id = 'r' + (++_svgSeq)
    const caixa = p.corCaixa || '#C9CCD1', dial = p.corMostrador || '#1B1F2A', tira = p.corPulseira || '#2B2B2B'
    const tinta = claro(dial) ? '#141414' : '#f2efe8'
    const cat = (p.categoria?.nome || '').toLowerCase()
    const cx = 150, cy = 187.5
    const pol = (a, r) => { const rad = (a - 90) * Math.PI / 180; return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)] }
    let marcas = ''
    for (let i = 0; i < 12; i++) {
        const q = i % 3 === 0; const [x1, y1] = pol(i * 30, q ? 44 : 49); const [x2, y2] = pol(i * 30, 55)
        marcas += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${tinta}" stroke-width="${q ? 3 : 1.6}"/>`
    }
    let extra = ''
    if (cat.includes('crono')) {
        extra = [[127, 197], [173, 197]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="${tinta}" stroke-opacity=".55" stroke-width="1"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - 9}" stroke="${tinta}" stroke-width="1.2"/>`).join('')
    } else if (cat.includes('alta')) {
        extra = `<circle cx="${cx}" cy="216" r="11" fill="${ajustar(dial, -35)}" stroke="${tinta}" stroke-opacity=".5"/><circle cx="154" cy="216" r="4.5" fill="#f3e4a6"/>`
    }
    const bisel = cat.includes('mergulho')
        ? `<circle cx="${cx}" cy="${cy}" r="66" fill="none" stroke="${ajustar(caixa, -55)}" stroke-width="9"/>` +
          Array.from({ length: 12 }, (_, i) => { const [a, b] = pol(i * 30, 66); return `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${i === 0 ? 2.8 : 1.4}" fill="${i === 0 ? '#ff5a1f' : '#f2efe8'}"/>` }).join('')
        : `<circle cx="${cx}" cy="${cy}" r="64" fill="none" stroke="${ajustar(caixa, -28)}" stroke-width="1.5"/>`
    const ponteiro = (ang, comp, larg, cor) => `<line x1="${cx}" y1="${cy + 6}" x2="${cx}" y2="${cy - comp}" stroke="${cor}" stroke-width="${larg}" stroke-linecap="round" transform="rotate(${ang} ${cx} ${cy})"/>`
    const marca = esc((p.marca?.nome || '').toUpperCase())
    return `<svg viewBox="0 0 300 375" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(p.nome)}">
<defs>
<linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${ajustar(caixa, 38)}"/><stop offset=".5" stop-color="${caixa}"/><stop offset="1" stop-color="${ajustar(caixa, -32)}"/></linearGradient>
<radialGradient id="${id}d" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient>
</defs>
<polygon points="108,0 192,0 186,128 114,128" fill="${tira}"/>
<polygon points="114,247 186,247 192,375 108,375" fill="${tira}"/>
<polyline points="116,0 120.5,128" fill="none" stroke="#ff5a1f" stroke-width="1.1" stroke-dasharray="4 3"/>
<polyline points="184,0 179.5,128" fill="none" stroke="#ff5a1f" stroke-width="1.1" stroke-dasharray="4 3"/>
<polyline points="120.5,247 116,375" fill="none" stroke="#ff5a1f" stroke-width="1.1" stroke-dasharray="4 3"/>
<polyline points="179.5,247 184,375" fill="none" stroke="#ff5a1f" stroke-width="1.1" stroke-dasharray="4 3"/>
<g fill="${ajustar(tira, -35)}"><circle cx="150" cy="292" r="2.6"/><circle cx="150" cy="312" r="2.6"/><circle cx="150" cy="332" r="2.6"/><circle cx="150" cy="352" r="2.6"/></g>
<rect x="216" y="177" width="12" height="21" rx="2" fill="${ajustar(caixa, -18)}"/>
<polygon points="112,118 126,118 130,142 112,136" fill="${ajustar(caixa, -10)}"/><polygon points="188,118 174,118 170,142 188,136" fill="${ajustar(caixa, -10)}"/>
<polygon points="112,257 126,257 130,233 112,239" fill="${ajustar(caixa, -10)}"/><polygon points="188,257 174,257 170,233 188,239" fill="${ajustar(caixa, -10)}"/>
<circle cx="${cx}" cy="${cy}" r="73" fill="url(#${id}c)"/>
${bisel}
<circle cx="${cx}" cy="${cy}" r="58" fill="${dial}"/><circle cx="${cx}" cy="${cy}" r="58" fill="url(#${id}d)"/>
${marcas}
<text x="${cx}" y="${cy - 22}" text-anchor="middle" font-size="6.5" letter-spacing="1.2" fill="${tinta}" fill-opacity=".8">${marca}</text>
${extra}
${ponteiro(304, 28, 3.4, tinta)}${ponteiro(48, 42, 2.4, tinta)}${ponteiro(150, 46, 1, '#ff5a1f')}
<circle cx="${cx}" cy="${cy}" r="3.4" fill="${tinta}"/><circle cx="${cx}" cy="${cy}" r="1.3" fill="#ff5a1f"/>
</svg>`
}
// fotos do catalogo ficam em frontend/img/...; caminhos relativos sao ajustados para paginas dentro de /html
const urlImagem = (u) => /^(https?:|data:|\/)/.test(u) ? u : (EM_HTML ? "../" : "") + u
const fotosProduto = (p) => (Array.isArray(p.imagens) && p.imagens.length ? p.imagens : (p.imagemUrl ? [p.imagemUrl] : []))
const imagemProduto = (p, i = 0) => {
    const f = fotosProduto(p)[i]
    return f ? `<img src="${esc(urlImagem(f))}" alt="${esc(p.nome)}" loading="lazy" class="foto">` : relogioSVG(p)
}
const FAIXA = { BASICO: "Básico", MEDIO: "Médio", LUXO: "Luxo" }

/* ---------- card de produto (grade da loja) ---------- */
const _catalogo = new Map() // codProduto -> produto, usado pelo botao "adicionar"
const urlProduto = (p) => `${pagina('produto.html')}?id=${p.codProduto}`
const precoPix = (v) => Math.round(Number(v || 0) * 0.95 * 100) / 100

/* ---------- regras de desconto (vêm da API, para o front não repetir a regra) ---------- */
let REGRAS = null
const REGRAS_PADRAO = { faixasProgressivas: [], pixPercentual: 5 }
let _regrasPromessa = null
function carregarRegras() {
    if (!_regrasPromessa) {
        _regrasPromessa = api("/pedidos/regras-desconto").then((r) => { REGRAS = r.ok ? r.dados : REGRAS_PADRAO; return REGRAS })
    }
    return _regrasPromessa
}
// percentual progressivo que um valor atinge (maior faixa ultrapassada)
function percentualProgressivo(valor) {
    const faixa = (REGRAS || REGRAS_PADRAO).faixasProgressivas.find((f) => Number(valor) > f.acimaDe)
    return faixa ? faixa.percentual : 0
}
// preço de UM relógio pago no PIX, já com o desconto progressivo que ele atinge sozinho
function precoFinalPix(preco) {
    const regras = REGRAS || REGRAS_PADRAO
    const pct = percentualProgressivo(preco)
    const valor = Number(preco) * (1 - pct / 100) * (1 - regras.pixPercentual / 100)
    return { valor: Math.round(valor * 100) / 100, pct }
}
// "10% acima de R$ 10.000 · 15% acima de R$ 30.000"
function textoFaixas() {
    return [...(REGRAS || REGRAS_PADRAO).faixasProgressivas].reverse()
        .map((f) => `${f.percentual}% off acima de R$ ${(f.acimaDe / 1000).toLocaleString("pt-BR")} mil`).join(" · ")
}
function etiqueta(p) {
    if (!p.disponivel || p.disponivel <= 0) return '<span class="card__tag">Esgotado</span>'
    if (p.disponivel <= 2) return '<span class="card__tag card__tag--claro">Últimas unidades</span>'
    return ''
}
function linhaPix(preco) {
    const { valor, pct } = precoFinalPix(preco)
    return `${brl(valor)} no PIX${pct ? ` · com ${pct}% off progressivo` : ''}`
}
function cardProduto(p) {
    _catalogo.set(p.codProduto, p)
    const esgotado = !p.disponivel || p.disponivel <= 0
    const max = Math.min(p.disponivel || 0, 5)
    const opcoes = esgotado ? '<option>— indisponível —</option>'
        : Array.from({ length: max }, (_, i) => `<option value="${i + 1}">— quantidade: ${i + 1} —</option>`).join('')
    return `<article class="card">
  <a class="card__img ${fotosProduto(p).length > 1 ? 'card__img--duas' : ''}" href="${urlProduto(p)}" tabindex="-1" aria-hidden="true">${imagemProduto(p)}${fotosProduto(p).length > 1 ? imagemProduto(p, 1).replace('class="foto"', 'class="foto foto--alt"') : ''}${etiqueta(p)}</a>
  <div class="card__marca">${esc(p.marca?.nome)}${p.faixa ? ' · ' + esc(FAIXA[p.faixa] || p.faixa) : ''}</div>
  <h3 class="card__nome"><a href="${urlProduto(p)}">${esc(p.nome)}</a></h3>
  ${p.categoria?.nome ? `<div class="card__categoria">${esc(p.categoria.nome)}</div>` : ''}
  <div class="card__preco">${brl(p.preco)}</div>
  <div class="card__pix">${linhaPix(p.preco)}</div>
  <div class="card__compra">
    <div class="seletor"><select data-qtd aria-label="Quantidade de ${esc(p.nome)}" ${esgotado ? 'disabled' : ''}>${opcoes}</select></div>
    <button class="btn-carrinho" type="button" data-add="${p.codProduto}" ${esgotado ? 'aria-disabled="true"' : ''}>${esgotado ? 'Esgotado' : 'Adicionar ao carrinho'}</button>
  </div>
</article>`
}
// clique em qualquer "adicionar ao carrinho" de um card
document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]'); if (!b) return
    const p = _catalogo.get(Number(b.dataset.add)); if (!p) return
    const qtd = Number(b.closest('.card')?.querySelector('[data-qtd]')?.value) || 1
    if (carrinhoAdicionar(p, qtd)) toast(`${p.nome} adicionado ao carrinho`, { href: pagina('carrinho.html'), texto: 'Ver carrinho' })
})

/* ---------- marca (logotipo) e icones ---------- */
const LOGO = `<svg viewBox="0 0 158 40" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Krono">
<circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" stroke-width="3"/>
<line x1="20" y1="20" x2="20" y2="7" stroke="currentColor" stroke-width="3"/>
<line x1="20" y1="20" x2="29" y2="25" stroke="currentColor" stroke-width="3"/>
<line x1="20" y1="22" x2="12" y2="10" style="stroke:var(--musgo-vivo)" stroke-width="1.6"/>
<circle cx="20" cy="20" r="2.4" fill="currentColor"/>
<text x="46" y="31" font-family="'Archivo Black', 'Arial Black', sans-serif" font-size="25" letter-spacing="1" fill="currentColor">KRONO</text>
</svg>`
const ICONE = {
    sacola: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M9 12a3 3 0 0 0 6 0"/></svg>',
    busca: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/></svg>'
}

/* ---------- cabecalho e rodape (navegacao sempre no topo) ---------- */
function atualizarBadge() {
    const el = $('#carrinhoN'); if (!el) return
    const n = carrinhoTotalItens(); el.textContent = n; el.dataset.n = n
}
function renderLayout() {
    const atual = document.body.dataset.pagina || ''
    const u = getUsuario()
    const admin = u && u.perfil === 'ADMIN'
    const link = (href, rotulo, chave, extra = '') => `<a href="${href}" class="${atual === chave ? 'ativo' : ''} ${extra}">${rotulo}</a>`
    const topo = $('#topo')
    if (topo) topo.innerHTML = `
<header class="topo"><div class="topo__in">
  <button class="burger" aria-label="Abrir menu" aria-expanded="false" aria-controls="menu" id="burger"><span></span><span></span><span></span></button>
  <nav class="menu" id="menu" aria-label="Principal">
    ${link(home(), 'Início', 'home')}
    ${link(pagina('catalogo.html'), 'Loja', 'catalogo')}
    ${admin ? '' : link(home() + '#colecoes', 'Coleções', '') + link(home() + '#marcas', 'Marcas', '')}
    ${u ? '' : link(home() + '#servicos', 'Serviços', '')}
    ${u ? link(pagina('pedidos.html'), 'Pedidos', 'pedidos') : ''}
    ${link(pagina('admin-vendas.html'), 'Vendas', 'admin-vendas') + link(pagina('admin-produtos.html'), 'Produtos', 'admin-produtos')}
    ${u ? link(pagina('perfil.html'), 'Minha conta', 'perfil', 'so-mobile') + '<a href="#" class="so-mobile" data-sair>Sair</a>'
        : link(pagina('login.html'), 'Entrar', 'login', 'so-mobile') + link(pagina('cadastro.html'), 'Criar conta', 'cadastro', 'so-mobile')}
  </nav>
  <a class="logo" href="${home()}" aria-label="Krono, página inicial">${LOGO}</a>
  <div class="acoes">
    <div class="acoes__grupo">
      ${u ? `<a class="pilula ativo" href="${pagina('perfil.html')}">${esc(u.nome.split(' ')[0])}</a><button class="pilula" type="button" data-sair>Sair</button>`
          : `<a class="pilula ${atual === 'cadastro' ? '' : 'ativo'}" href="${pagina('login.html')}">Entrar</a><a class="pilula ${atual === 'cadastro' ? 'ativo' : ''}" href="${pagina('cadastro.html')}">Criar conta</a>`}
    </div>
    <a class="icone" href="${pagina('catalogo.html')}#busca" aria-label="Buscar relógios">${ICONE.busca}</a>
    <a class="icone" href="${pagina('carrinho.html')}" aria-label="Carrinho">${ICONE.sacola}<span class="carrinho-n" id="carrinhoN"></span></a>
    <a class="lookbook" href="${home()}#lookbook">Coleção 001 · Lookbook</a>
  </div>
</div></header>
<div class="aviso" role="note"><div class="aviso__trilho">
  ${[0, 1].map((d) => `<span class="${d ? 'dup' : ''}">Frete segurado grátis</span><span class="${d ? 'dup' : ''}">5% off no PIX</span><span class="${d ? 'dup' : ''} js-faixas" hidden></span><span class="${d ? 'dup' : ''}">Primeira compra: cupom BEMVINDO10</span>`).join('')}
</div></div>`
    const rod = $('#rodape')
    if (rod) rod.innerHTML = `<footer class="rodape">
  <div class="rodape__in">
    <div class="rodape__marca">${LOGO}<p>Relógios de alto padrão, autenticados por relojoeiro e entregues com seguro. Compre uma vez, conserve por gerações.</p></div>
    <div><h4>Loja</h4><ul>
      <li><a href="${pagina('catalogo.html')}">Todos os relógios</a></li>
      <li><a href="${home()}#colecoes">Coleções</a></li>
      <li><a href="${home()}#marcas">Marcas</a></li>
      <li><a href="${pagina('carrinho.html')}">Carrinho</a></li></ul></div>
    <div><h4>Conta</h4><ul>
      ${u ? `<li><a href="${pagina('perfil.html')}">Minha conta</a></li><li><a href="${pagina('pedidos.html')}">Meus pedidos</a></li>`
          : `<li><a href="${pagina('login.html')}">Entrar</a></li><li><a href="${pagina('cadastro.html')}">Criar conta</a></li>`}
      ${admin ? `<li><a href="${pagina('admin-estoque.html')}">Painel administrativo</a></li>` : ''}</ul></div>
    <div><h4>Atendimento</h4><ul>
      <li><a href="${home()}#servicos">Revisão gratuita</a></li>
      <li><a href="${home()}#servicos">Certificado de autenticidade</a></li>
      <li><a href="${home()}#servicos">Troca em 30 dias</a></li></ul></div>
  </div>
  <div class="rodape__gigante" aria-hidden="true">KRONO</div>
  <div class="rodape__base"><span>© ${new Date().getFullYear()} Krono</span><span>PIX · Cartão de crédito · Boleto</span></div>
</footer>`
    const b = $('#burger'), m = $('#menu')
    if (b) b.addEventListener('click', () => { const a = m.classList.toggle('aberto'); b.setAttribute('aria-expanded', a) })
    document.querySelectorAll('[data-sair]').forEach((s) => s.addEventListener('click', (e) => { e.preventDefault(); sair() }))
    atualizarBadge()
    // as faixas do desconto progressivo entram na barra preta assim que a API responder
    carregarRegras().then(() => {
        const texto = textoFaixas()
        document.querySelectorAll('.js-faixas').forEach((el) => { el.textContent = texto; el.hidden = !texto })
    })
}
function renderAdminNav() {
    const el = $('#adminNav'); if (!el) return
    const atual = document.body.dataset.pagina
    const l = (arq, rot, ch) => `<a href="${pagina(arq)}" class="${atual === ch ? 'ativo' : ''}">${rot}</a>`
    el.className = 'admin-nav'
    el.innerHTML = l('admin-vendas.html', 'Movimentação de vendas', 'admin-vendas') + l('admin-produtos.html', 'Produtos', 'admin-produtos') +
        l('admin-estoque.html', 'Estoque', 'admin-estoque') + l('admin-cadastros.html', 'Categorias, marcas e cupons', 'admin-cadastros')
}
renderLayout()
renderAdminNav()

/* ---------- rotulos de status ---------- */
const ROTULO = {
    AGUARDANDO_PAGAMENTO: ['Aguardando pagamento', 'alerta'], PAGO: ['Pago', 'ok'], CANCELADO: ['Cancelado', 'erro'],
    PREPARANDO: ['Preparando', 'alerta'], EM_TRANSITO: ['Em trânsito', 'alerta'], ENTREGUE: ['Entregue', 'ok'], CANCELADA: ['Cancelada', 'erro']
}
const selo = (s) => { const [t, c] = ROTULO[s] || [s, '']; return `<span class="status status--${c}">${t}</span>` }
const dataBR = (d) => new Date(d).toLocaleDateString('pt-BR')
