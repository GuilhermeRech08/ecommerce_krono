let produtos = [], editando = null
const msg = $('#msg')
const CAMPOS_TXT = ['nome', 'referencia', 'preco', 'movimento', 'materialCaixa', 'diametroMm', 'resistenciaAgua', 'descricao', 'corCaixa', 'corMostrador', 'corPulseira', 'faixa']

if (exigirAdmin()) iniciar()

async function iniciar() {
    const [c, m] = await Promise.all([api('/categorias'), api('/marcas')])
    if (c.ok) $('#codCategoria').innerHTML = c.dados.map((x) => `<option value="${x.codCategoria}">${esc(x.nome)}</option>`).join('')
    if (m.ok) $('#codMarca').innerHTML = m.dados.map((x) => `<option value="${x.codMarca}">${esc(x.nome)}</option>`).join('')
    await listar()
    preview()
}
async function listar() {
    const r = await api('/produtos/admin/todos', { auth: true })
    if (!r.ok) return mostrar(msg, r.dados?.message || 'Erro ao listar produtos', 'erro')
    produtos = r.dados
    desenhar()
}
function desenhar() {
    const f = $('#filtro').value.trim().toLowerCase()
    const lista = produtos.filter((p) => !f || p.nome.toLowerCase().includes(f) || p.referencia.toLowerCase().includes(f))
    $('#tabela').innerHTML = lista.length ? lista.map((p) => `<tr>
      <td><b>${esc(p.nome)}</b><div class="mudo">${esc(p.referencia)}, ${esc(p.marca?.nome)}</div></td>
      <td>${esc(p.categoria?.nome)}<div class="mudo">${esc(FAIXA[p.faixa] || '')}</div></td><td>${brl(p.preco)}</td><td>${p.disponivel}</td>
      <td>${p.ativo ? '<span class="status status--ok">Ativo</span>' : '<span class="status">Inativo</span>'}</td>
      <td><div class="acoes-linha">
        <button class="btn btn--claro btn--pequeno" data-a="editar" data-id="${p.codProduto}">Editar</button>
        <button class="btn btn--claro btn--pequeno" data-a="ativo" data-id="${p.codProduto}">${p.ativo ? 'Desativar' : 'Ativar'}</button>
        <button class="btn btn--perigo btn--pequeno" data-a="excluir" data-id="${p.codProduto}">Excluir</button></div></td></tr>`).join('')
        : '<tr><td colspan="6" class="vazio">Nenhum produto encontrado.</td></tr>'
}
const fotos = () => $('#imagens').value.split(/\n+/).map((x) => x.trim()).filter(Boolean)
function preview() {
    const sel = (id) => { const s = $('#' + id); return s.options[s.selectedIndex]?.text || '' }
    $('#preview').innerHTML = imagemProduto({
        imagens: fotos(), nome: $('#nome').value || 'Relógio', corCaixa: $('#corCaixa').value, corMostrador: $('#corMostrador').value, corPulseira: $('#corPulseira').value,
        marca: { nome: sel('codMarca') }, categoria: { nome: sel('codCategoria') }
    })
}
function limpar() {
    editando = null
    $('#form').reset(); $('#codProduto').value = ''
    $('#tituloForm').textContent = 'Novo relógio'; $('#blocoQtd').hidden = false
    mostrar(msg, ''); preview()
}
$('#form').addEventListener('input', preview)
$('#filtro').addEventListener('input', desenhar)
$('#limpar').addEventListener('click', limpar)

$('#form').addEventListener('submit', async (e) => {
    e.preventDefault(); mostrar(msg, '')
    const v = (id) => $('#' + id).value.trim()
    if (!v('nome') || !v('referencia') || !v('preco')) return mostrar(msg, 'Informe nome, referência e preço.', 'erro')
    const corpo = {
        codCategoria: Number($('#codCategoria').value), codMarca: Number($('#codMarca').value),
        nome: v('nome'), referencia: v('referencia'), preco: Number(v('preco')), movimento: v('movimento'),
        materialCaixa: v('materialCaixa') || null, diametroMm: v('diametroMm') ? Number(v('diametroMm')) : null,
        resistenciaAgua: v('resistenciaAgua') ? Number(v('resistenciaAgua')) : null, descricao: v('descricao') || null,
        corCaixa: v('corCaixa'), corMostrador: v('corMostrador'), corPulseira: v('corPulseira'), faixa: v('faixa'), imagens: fotos(), imagemUrl: fotos()[0] || null
    }
    let r
    if (editando) r = await api('/produtos/' + editando, { metodo: 'PUT', auth: true, corpo })
    else { corpo.quantidade = Number(v('quantidade') || 0); r = await api('/produtos', { metodo: 'POST', auth: true, corpo }) }
    if (!r.ok) return mostrar(msg, r.dados?.message || 'Erro ao salvar', 'erro')
    toast(editando ? 'Produto atualizado' : 'Produto cadastrado')
    limpar(); listar()
})

$('#tabela').addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-a]'); if (!b) return
    const p = produtos.find((x) => x.codProduto === Number(b.dataset.id)); if (!p) return
    if (b.dataset.a === 'editar') {
        editando = p.codProduto
        CAMPOS_TXT.forEach((c) => { $('#' + c).value = p[c] ?? '' })
        $('#imagens').value = fotosProduto(p).join('\n')
        $('#codCategoria').value = p.codCategoria; $('#codMarca').value = p.codMarca
        $('#tituloForm').textContent = `Editar: ${p.nome}`; $('#blocoQtd').hidden = true
        preview(); window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    if (b.dataset.a === 'ativo') {
        const r = await api('/produtos/' + p.codProduto, { metodo: 'PATCH', auth: true, corpo: { ativo: !p.ativo } })
        mostrar(msg, r.ok ? '' : (r.dados?.message || 'Erro'), 'erro'); if (r.ok) listar()
    }
    if (b.dataset.a === 'excluir') {
        if (!confirm(`Excluir "${p.nome}"? Produtos já vendidos serão apenas desativados.`)) return
        const r = await api('/produtos/' + p.codProduto, { metodo: 'DELETE', auth: true })
        mostrar(msg, r.dados?.message || '', r.ok ? 'ok' : 'erro'); if (r.ok) listar()
    }
})
