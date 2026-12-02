const ENT = {
    categorias: {
        rotulo: 'Categoria', rota: '/categorias', pk: 'codCategoria',
        campos: [{ id: 'nome', rotulo: 'Nome', obrig: true }, { id: 'descricao', rotulo: 'Descrição' }],
        cols: [['nome', 'Nome'], ['descricao', 'Descrição']]
    },
    marcas: {
        rotulo: 'Marca', rota: '/marcas', pk: 'codMarca',
        campos: [{ id: 'nome', rotulo: 'Nome', obrig: true }, { id: 'pais', rotulo: 'País' }, { id: 'descricao', rotulo: 'Descrição' }],
        cols: [['nome', 'Nome'], ['pais', 'País'], ['descricao', 'Descrição']]
    },
    cupons: {
        rotulo: 'Cupom', rota: '/cupons', pk: 'codCupom',
        campos: [
            { id: 'codigo', rotulo: 'Código', obrig: true }, { id: 'tipo', rotulo: 'Tipo', obrig: true, opcoes: [['PERCENTUAL', 'Percentual (%)'], ['VALOR', 'Valor fixo (R$)']] },
            { id: 'valor', rotulo: 'Valor', tipo: 'number', obrig: true }, { id: 'valorMinimo', rotulo: 'Pedido mínimo (R$)', tipo: 'number' },
            { id: 'validade', rotulo: 'Validade', tipo: 'date' }, { id: 'usosMaximos', rotulo: 'Limite de usos', tipo: 'number' },
            { id: 'ativo', rotulo: 'Situação', opcoes: [['true', 'Ativo'], ['false', 'Inativo']] }
        ],
        cols: [['codigo', 'Código'], ['tipo', 'Tipo'], ['valor', 'Valor'], ['valorMinimo', 'Mínimo'], ['validade', 'Validade'], ['usos', 'Usos'], ['ativo', 'Situação']]
    }
}
let atual = 'categorias', dados = [], editando = null
const msg = $('#msg')
if (exigirAdmin()) { abas(); trocar('categorias') }

function abas() {
    $('#abas').innerHTML = Object.entries(ENT).map(([k, v]) => `<button data-k="${k}">${v.rotulo}s</button>`).join('')
    $('#abas').addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (b) trocar(b.dataset.k) })
}
function trocar(k) {
    atual = k; editando = null; mostrar(msg, '')
    document.querySelectorAll('#abas button').forEach((b) => b.classList.toggle('ativo', b.dataset.k === k))
    const ent = ENT[k]
    $('#tituloForm').textContent = 'Novo(a) ' + ent.rotulo.toLowerCase()
    $('#form').innerHTML = ent.campos.map((c) => `<div class="campo"><label for="f_${c.id}">${c.rotulo}${c.obrig ? ' *' : ''}</label>` +
        (c.opcoes ? `<select id="f_${c.id}">${c.opcoes.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`
            : `<input id="f_${c.id}" type="${c.tipo || 'text'}" ${c.tipo === 'number' ? 'step="0.01" min="0"' : ''}>`) + '</div>').join('') +
        '<button class="btn" type="submit">Salvar</button> <button class="btn btn--claro" type="button" id="cancelar">Limpar</button>'
    $('#cancelar').addEventListener('click', () => trocar(atual))
    $('#cab').innerHTML = `<tr>${ent.cols.map((c) => `<th>${c[1]}</th>`).join('')}<th></th></tr>`
    listar()
}
async function listar() {
    const ent = ENT[atual]
    const r = await api(ent.rota, { auth: true })
    if (!r.ok) return mostrar(msg, r.dados?.message || 'Erro ao listar', 'erro')
    dados = r.dados
    const cel = (it, c) => {
        if (c === 'usos') return `${it.usosAtuais}${it.usosMaximos !== null ? ' / ' + it.usosMaximos : ''}`
        if (c === 'ativo') return it.ativo ? 'Ativo' : 'Inativo'
        if (c === 'valor' && atual === 'cupons') return it.tipo === 'PERCENTUAL' ? Number(it.valor) + '%' : brl(it.valor)
        if (c === 'valorMinimo') return brl(it.valorMinimo)
        return esc(it[c] ?? '-')
    }
    $('#tabela').innerHTML = dados.length ? dados.map((it) => `<tr>${ent.cols.map((c) => `<td>${cel(it, c[0])}</td>`).join('')}
        <td><div class="acoes-linha"><button class="btn btn--claro btn--pequeno" data-a="editar" data-id="${it[ent.pk]}">Editar</button>
        <button class="btn btn--perigo btn--pequeno" data-a="excluir" data-id="${it[ent.pk]}">Excluir</button></div></td></tr>`).join('')
        : `<tr><td colspan="${ent.cols.length + 1}" class="vazio">Nada cadastrado ainda.</td></tr>`
}
$('#form').addEventListener('submit', async (e) => {
    e.preventDefault(); mostrar(msg, '')
    const ent = ENT[atual]; const corpo = {}
    for (const c of ent.campos) {
        let v = $('#f_' + c.id).value.trim()
        if (c.obrig && !v) return mostrar(msg, `Preencha: ${c.rotulo}`, 'erro')
        if (c.id === 'codigo') v = v.toUpperCase()
        if (c.tipo === 'number') v = v === '' ? (c.id === 'valorMinimo' ? 0 : null) : Number(v)
        else if (c.id === 'ativo') v = v === 'true'
        else if (v === '') v = null
        corpo[c.id] = v
    }
    const r = editando
        ? await api(`${ent.rota}/${editando}`, { metodo: 'PUT', auth: true, corpo })
        : await api(ent.rota, { metodo: 'POST', auth: true, corpo })
    if (!r.ok) return mostrar(msg, r.dados?.message || 'Erro ao salvar', 'erro')
    toast(editando ? `${ent.rotulo} atualizado(a)` : `${ent.rotulo} cadastrado(a)`)
    trocar(atual)
})
$('#tabela').addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-a]'); if (!b) return
    const ent = ENT[atual]; const it = dados.find((x) => String(x[ent.pk]) === b.dataset.id); if (!it) return
    if (b.dataset.a === 'editar') {
        editando = it[ent.pk]; $('#tituloForm').textContent = 'Editar ' + ent.rotulo.toLowerCase()
        ent.campos.forEach((c) => { $('#f_' + c.id).value = it[c.id] ?? '' })
        window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
        if (!confirm(`Excluir este(a) ${ent.rotulo.toLowerCase()}?`)) return
        const r = await api(`${ent.rota}/${it[ent.pk]}`, { metodo: 'DELETE', auth: true })
        mostrar(msg, r.dados?.message || '', r.ok ? 'ok' : 'erro'); if (r.ok) listar()
    }
})
