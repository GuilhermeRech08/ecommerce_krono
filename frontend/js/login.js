const form = $('#form'), msg = $('#msg')
form.addEventListener('submit', async (e) => {
    e.preventDefault()
    mostrar(msg, '')
    const email = $('#email').value.trim(), senha = $('#senha').value
    if (!email || !senha) return mostrar(msg, 'Informe e-mail e senha.', 'erro')
    const r = await api('/login', { metodo: 'POST', corpo: { email, senha } })
    if (!r.ok) return mostrar(msg, r.dados?.message || 'Erro ao entrar.', 'erro')
    salvarSessao(r.dados)
    const voltar = new URLSearchParams(location.search).get('voltar')
    if (voltar && /^[\w-]+\.html$/.test(voltar)) location.href = voltar
    else location.href = r.dados.perfil === 'ADMIN' ? 'admin-vendas.html' : home()
})
