const msg = $('#msg')
const charts = []
const mesBR = (m) => { const [a, n] = m.split('-'); return new Date(a, n - 1, 1).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace('.', '') }
if (exigirAdmin()) carregar()

async function carregar() {
    const [rel, ped] = await Promise.all([api('/relatorios/vendas', { auth: true }), api('/pedidos', { auth: true })])
    if (rel.ok) { try { graficos(rel.dados) } catch (e) { mostrar(msg, 'Não foi possível carregar o Chart.js (verifique a conexão).', 'erro') } }
    else mostrar(msg, rel.dados?.message || 'Erro ao carregar relatórios', 'erro')
    if (ped.ok) tabela(ped.dados)
}
function graficos(d) {
    charts.forEach((c) => c.destroy()); charts.length = 0
    const fmt = (v) => 'R$ ' + Number(v).toLocaleString('pt-BR')
    const opcoes = { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { callback: fmt } } } }
    charts.push(new Chart($('#gCategoria'), {
        type: 'bar',
        data: { labels: d.porCategoria.map((x) => x.categoria), datasets: [{ data: d.porCategoria.map((x) => x.total), backgroundColor: '#3f4b33' }] },
        options: opcoes
    }))
    charts.push(new Chart($('#gMensal'), {
        type: 'line',
        data: { labels: d.faturamentoMensal.map((x) => mesBR(x.mes)), datasets: [{ data: d.faturamentoMensal.map((x) => x.total), borderColor: '#3f4b33', backgroundColor: '#3f4b33', borderWidth: 2, tension: 0.2 }] },
        options: opcoes
    }))
}
function tabela(lista) {
    const validos = lista.filter((p) => p.status !== 'CANCELADO')
    const fat = validos.reduce((s, p) => s + p.total, 0)
    $('#kpis').innerHTML = [
        ['Faturamento', brl(fat)], ['Pedidos válidos', validos.length],
        ['Ticket médio', brl(validos.length ? fat / validos.length : 0)], ['Aguardando pagamento', lista.filter((p) => p.status === 'AGUARDANDO_PAGAMENTO').length]
    ].map(([t, v]) => `<div class="kpi"><span class="mudo">${t}</span><b>${v}</b></div>`).join('')
    const opt = (lista, atual) => lista.map(([v, t]) => `<option value="${v}" ${v === atual ? 'selected' : ''}>${t}</option>`).join('')
    $('#pedidos').innerHTML = lista.length ? lista.map((p) => `<tr>
      <td>#${p.codPedido}</td><td>${dataBR(p.criadoEm)}</td><td>${esc(p.usuario?.nome)}<div class="mudo">${esc(p.usuario?.email)}</div></td>
      <td>${p.itens.map((i) => `${i.quantidade} x ${esc(i.produto?.nome)}`).join('<br>')}</td>
      <td>${brl(p.total)}</td><td>${p.formaPagamento}</td>
      <td><select data-pedido="${p.codPedido}" aria-label="Status do pedido ${p.codPedido}">${opt([['AGUARDANDO_PAGAMENTO', 'Aguardando pagamento'], ['PAGO', 'Pago'], ['CANCELADO', 'Cancelado']], p.status)}</select></td>
      <td>${p.entrega ? `<select data-entrega="${p.entrega.codEntrega}" aria-label="Entrega do pedido ${p.codPedido}">${opt([['PREPARANDO', 'Preparando'], ['EM_TRANSITO', 'Em trânsito'], ['ENTREGUE', 'Entregue'], ['CANCELADA', 'Cancelada']], p.entrega.status)}</select>
         ${p.entrega.codigoRastreio ? `<div class="mudo">${esc(p.entrega.codigoRastreio)}</div>` : ''}` : '-'}</td></tr>`).join('')
        : '<tr><td colspan="8" class="vazio">Nenhum pedido registrado.</td></tr>'
}
$('#pedidos').addEventListener('change', async (e) => {
    const s = e.target
    mostrar(msg, '')
    if (s.dataset.pedido) {
        if (s.value === 'CANCELADO' && !confirm('Cancelar este pedido? Os itens voltam ao estoque.')) return carregar()
        const r = await api('/pedidos/' + s.dataset.pedido, { metodo: 'PATCH', auth: true, corpo: { status: s.value } })
        mostrar(msg, r.ok ? 'Pedido atualizado.' : (r.dados?.message || 'Erro'), r.ok ? 'ok' : 'erro')
    } else if (s.dataset.entrega) {
        const corpo = { status: s.value }
        if (s.value === 'EM_TRANSITO') { const c = prompt('Código de rastreio (opcional):'); if (c) corpo.codigoRastreio = c.trim() }
        const r = await api('/entregas/' + s.dataset.entrega, { metodo: 'PATCH', auth: true, corpo })
        mostrar(msg, r.ok ? 'Entrega atualizada.' : (r.dados?.message || 'Erro'), r.ok ? 'ok' : 'erro')
    }
    carregar()
})
