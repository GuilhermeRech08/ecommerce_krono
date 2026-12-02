const msg = $('#msg')
let grafico = null
if (exigirAdmin()) carregar()

async function carregar() {
    const [p, e, rel] = await Promise.all([
        api('/produtos/admin/todos', { auth: true }), api('/estoque', { auth: true }), api('/relatorios/estoque', { auth: true })
    ])
    if (p.ok) $('#codProduto').innerHTML = p.dados.map((x) => `<option value="${x.codProduto}">${esc(x.nome)} (${esc(x.referencia)})</option>`).join('')
    if (e.ok) {
        $('#tabela').innerHTML = e.dados.map((x) => {
            const situ = x.quantidade === 0 ? '<span class="status status--erro">Esgotado</span>'
                : x.quantidade <= x.quantidadeMinima ? '<span class="status status--alerta">Abaixo do mínimo</span>' : '<span class="status status--ok">Normal</span>'
            return `<tr><td><b>${esc(x.produto?.nome)}</b></td><td>${esc(x.produto?.referencia)}</td><td>${x.quantidade}</td><td>${x.quantidadeMinima}</td><td>${situ}</td>
              <td><button class="btn btn--claro btn--pequeno" data-id="${x.codEstoque}" data-min="${x.quantidadeMinima}">Alterar mínimo</button></td></tr>`
        }).join('')
    }
    if (rel.ok) grafico = desenharGrafico(rel.dados.itens)
}
function desenharGrafico(itens) {
    if (grafico) grafico.destroy()
    return new Chart($('#gEstoque'), {
        type: 'bar',
        data: {
            labels: itens.map((i) => i.nome),
            datasets: [
                { label: 'Saldo', data: itens.map((i) => i.quantidade), backgroundColor: itens.map((i) => (i.baixo ? '#ff5a1f' : '#3f4b33')) },
                { type: 'line', label: 'Mínimo', data: itens.map((i) => i.quantidadeMinima), borderColor: '#000', borderDash: [6, 4], pointRadius: 0 }
            ]
        },
        options: { responsive: true, scales: { y: { beginAtZero: true, ticks: { precision: 0 } }, x: { ticks: { autoSkip: false, maxRotation: 70 } } } }
    })
}
$('#form').addEventListener('submit', async (e) => {
    e.preventDefault(); mostrar(msg, '')
    const r = await api('/estoque', { metodo: 'POST', auth: true, corpo: {
        codProduto: Number($('#codProduto').value), tipo: $('#tipo').value, quantidade: Number($('#quantidade').value)
    } })
    if (!r.ok) return mostrar(msg, r.dados?.message || 'Erro na movimentação', 'erro')
    mostrar(msg, `Movimentação registrada. Novo saldo: ${r.dados.quantidade}.`, 'ok')
    carregar()
})
$('#tabela').addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-id]'); if (!b) return
    const v = prompt('Novo estoque mínimo:', b.dataset.min); if (v === null) return
    const r = await api('/estoque/' + b.dataset.id, { metodo: 'PATCH', auth: true, corpo: { quantidadeMinima: Number(v) } })
    mostrar(msg, r.ok ? 'Mínimo atualizado.' : (r.dados?.message || 'Erro'), r.ok ? 'ok' : 'erro'); if (r.ok) carregar()
})
