/* Colagens em SVG (recorte de papel): montadas com os relogios do catalogo.
   Uso: <div data-colagem="banner|faixa|lado"></div>  ou  colagem('cat', lista, { indice, categoria }) */
const COR = { azul: "#1a1a1a", azulEscuro: "#000", azulClaro: "#0d0d0d", laranja: "#2b2b2b", preto: "#000", branco: "#fff", cinza: "#efefef" }

// escolhe relogios variados (um por categoria primeiro), com deslocamento para variar entre colagens
function variados(lista, deslocar = 0) {
    const vistos = new Set(), unicos = [], resto = []
    lista.forEach((p) => { const k = p.categoria?.nome; if (vistos.has(k)) resto.push(p); else { vistos.add(k); unicos.push(p) } })
    const todos = unicos.concat(resto)
    return todos.slice(deslocar).concat(todos.slice(0, deslocar))
}
// "foto impressa": moldura branca, sombra, fita adesiva e o relogio dentro
function foto(p, x, y, w, rot) {
    if (!p) return ''
    const h = w * 1.25, borda = w * 0.06
    const miolo = relogioSVG(p).replace('<svg ', `<svg x="${borda}" y="${borda}" width="${w}" height="${h}" `)
    return `<g transform="translate(${x} ${y}) rotate(${rot} ${(w + 2 * borda) / 2} ${(h + 3 * borda) / 2})">
      <rect x="6" y="9" width="${w + 2 * borda}" height="${h + 3.2 * borda}" fill="#000" opacity=".16"/>
      <rect width="${w + 2 * borda}" height="${h + 3.2 * borda}" fill="#fff"/>${miolo}
      <rect x="${w / 2 - 6}" y="${-borda * 1.6}" width="${w * 0.34}" height="${borda * 2.4}" fill="#fff" opacity=".72" stroke="#c9c9c9" stroke-width=".6" transform="rotate(-4 ${w / 2} 0)"/></g>`
}
const costura = (d, cor = "#555") => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="2.4" stroke-dasharray="9 7" stroke-linecap="round"/>`
const nota = (t, x, y, tam, cor, rot = -4) => `<text x="${x}" y="${y}" font-family="'Archivo Black', sans-serif" font-size="${tam*0.7}" letter-spacing="1" fill="${cor}" transform="rotate(${rot} ${x} ${y})">${esc(t)}</text>`
const selinho = (x, y, t, r = 46) => `<g transform="rotate(-12 ${x} ${y})"><circle cx="${x}" cy="${y}" r="${r}" fill="${COR.laranja}"/><circle cx="${x}" cy="${y}" r="${r - 6}" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="4 4"/>
  <text x="${x}" y="${y + 6}" text-anchor="middle" font-size="${r * 0.42}" font-weight="700" fill="#fff">${esc(t)}</text></g>`
// seta desenhada a mao
const seta = (x, y, cor) => `<path d="M${x} ${y} q 40 -50 90 -20 m-16 -4 l16 4 l-8 16" fill="none" stroke="${cor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`

function colagem(tipo, lista, op = {}) {
    const v = variados(lista || [], op.deslocar || 0)
    const [a, b, c, d] = v
    const abre = (w, h, rotulo) => `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(rotulo)}" preserveAspectRatio="xMidYMid slice">`
    if (tipo === 'banner') return abre(800, 600, 'Colagem com relógios do catálogo') +
        `<rect width="800" height="600" fill="${COR.azulClaro}"/>
        <polygon points="0,0 470,0 380,600 0,600" fill="${COR.azul}"/>
        <circle cx="590" cy="360" r="170" fill="${COR.laranja}"/>
        <rect x="470" y="-60" width="46" height="720" fill="#000" transform="rotate(12 490 300)"/>
        <rect x="560" y="40" width="190" height="14" fill="${COR.azulEscuro}" transform="rotate(-6 650 47)"/>
        ${costura('M20 560 C 220 520, 420 590, 780 545')}
        ${foto(a, 50, 70, 210, -8)}${foto(b, 330, 150, 190, 6)}${foto(c, 520, 330, 150, -5)}
        ${selinho(700, 120, '5% PIX', 52)}
        ${nota('feito pra durar', 40, 500, 54, '#fff', -5)}`
    if (tipo === 'faixa') return abre(1200, 240, 'Faixa de colagem') +
        `<rect width="1200" height="240" fill="${COR.azulEscuro}"/>
        <circle cx="140" cy="130" r="150" fill="${COR.laranja}"/>
        <polygon points="520,0 1200,0 1200,240 440,240" fill="${COR.azul}"/>
        ${costura('M0 214 C 300 190, 700 236, 1200 206', '#fff')}
        ${nota('ponteiro por ponteiro', 150, 138, 78, '#fff', -3)}
        ${foto(a, 640, 14, 100, -7)}${foto(b, 800, 24, 100, 5)}${foto(c, 960, 10, 100, -4)}${foto(d, 1090, 30, 90, 8)}`
    if (tipo === 'lado') {
        // painel preto limpo: um relogio grande e o titulo em caixa alta
        const miolo = a ? relogioSVG(a).replace('<svg ', '<svg x="150" y="40" width="300" height="375" ') : ''
        return abre(600, 760, 'Relógio em destaque') +
            `<rect width="600" height="760" fill="#000"/>
            <text x="300" y="330" text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="260" fill="#141414">001</text>
            ${miolo}
            <text x="40" y="560" font-family="'Archivo Black', sans-serif" font-size="62" fill="#fff">TEMPO</text>
            <text x="40" y="622" font-family="'Archivo Black', sans-serif" font-size="62" fill="#fff">BEM GASTO.</text>
            <line x1="40" y1="670" x2="560" y2="670" stroke="#333"/>
            <text x="40" y="705" font-family="'IBM Plex Mono', monospace" font-size="14" letter-spacing="2.5" fill="#8a8a8a">${esc((a?.marca?.nome || '').toUpperCase())} · ${esc((a?.nome || '').toUpperCase())}</text>`
    }
    if (tipo === 'cat') {
        const fundos = [COR.azul, COR.laranja, '#000', COR.azulClaro, COR.azulEscuro]
        const bg = fundos[(op.indice || 0) % fundos.length]
        const claro = bg === COR.azulClaro
        const p = lista.find((x) => x.categoria?.nome === op.categoria) || a
        return abre(400, 300, `Relógios da coleção ${op.categoria || ''}`) +
            `<rect width="400" height="300" fill="${bg}"/>
            <circle cx="${(op.indice || 0) % 2 ? 90 : 310}" cy="250" r="110" fill="${claro ? COR.laranja : COR.azulClaro}" opacity="${claro ? 1 : .9}"/>
            ${costura('M16 20 H384 V280 H16 Z', claro ? COR.azul : '#fff')}
            ${foto(p, (op.indice || 0) % 2 ? 190 : 80, 30, 130, (op.indice || 0) % 2 ? 7 : -7)}`
    }
    return ''
}

// preenche automaticamente os blocos com data-colagem (busca o catalogo uma vez)
;(async () => {
    const els = [...document.querySelectorAll('[data-colagem]')]
    if (!els.length) return
    const r = await api('/produtos')
    const lista = r.ok ? r.dados : []
    els.forEach((el, i) => { el.innerHTML = colagem(el.dataset.colagem, lista, { deslocar: i }) })
})()
