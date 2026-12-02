let usuario = null
if (exigirLogin()) carregar()

async function carregar() {
    const r = await api('/usuarios/perfil', { auth: true })
    if (!r.ok) return mostrar($('#msg'), r.dados?.message || 'Erro ao carregar perfil', 'erro')
    usuario = r.dados
    $('#nome').value = usuario.nome; $('#email').value = usuario.email
    $('#cpf').value = mascaraCPF(usuario.cpf); $('#telefone').value = usuario.telefone || ''
    desenharEnderecos(usuario.enderecos)
}
function desenharEnderecos(lista) {
    $('#enderecos').innerHTML = lista.length ? lista.map((e) => `<div class="pedido__linha">
        <span>${esc(e.rua)}, ${esc(e.numero)}${e.complemento ? ' ' + esc(e.complemento) : ''} - ${esc(e.bairro)}, ${esc(e.cidade)}/${esc(e.uf)} (${mascaraCEP(e.cep)})${e.principal ? ' <span class="status">principal</span>' : ''}</span>
        <span><button class="btn btn--perigo btn--pequeno" data-del="${e.codEndereco}">Remover</button></span></div>`).join('')
        : '<p class="vazio">Nenhum endereço cadastrado.</p>'
}

$('#cpf').addEventListener('input', (e) => { e.target.value = mascaraCPF(e.target.value) })
$('#form').addEventListener('submit', async (e) => {
    e.preventDefault()
    const msg = $('#msg'); mostrar(msg, '')
    if (!validarCPF($('#cpf').value)) return mostrar(msg, 'CPF inválido.', 'erro')
    const r = await api('/usuarios/' + usuario.codUsuario, { metodo: 'PUT', auth: true, corpo: {
        nome: $('#nome').value.trim(), email: $('#email').value.trim(), cpf: $('#cpf').value, telefone: $('#telefone').value.trim()
    } })
    if (!r.ok) return mostrar(msg, r.dados?.message || 'Erro ao salvar', 'erro')
    const s = getUsuario(); s.nome = r.dados.nome; localStorage.setItem('ap_usuario', JSON.stringify(s))
    mostrar(msg, 'Dados atualizados.', 'ok')
})
$('#formSenha').addEventListener('submit', async (e) => {
    e.preventDefault()
    const msg = $('#msgSenha'); const senha = $('#novaSenha').value
    if (senha.length < 6) return mostrar(msg, 'A senha deve ter ao menos 6 caracteres.', 'erro')
    const r = await api('/usuarios/' + usuario.codUsuario, { metodo: 'PATCH', auth: true, corpo: { senha } })
    if (!r.ok) return mostrar(msg, r.dados?.message || 'Erro ao alterar senha', 'erro')
    $('#novaSenha').value = ''; mostrar(msg, 'Senha alterada.', 'ok')
})

// enderecos
$('#eCep').addEventListener('input', async (e) => {
    e.target.value = mascaraCEP(e.target.value)
    if (e.target.value.length !== 9) return
    const d = await buscarCEP(e.target.value)
    if (!d) return mostrar($('#msgEnd'), 'CEP não encontrado. Preencha manualmente.', 'erro')
    mostrar($('#msgEnd'), '')
    $('#eRua').value = d.logradouro || ''; $('#eBairro').value = d.bairro || ''; $('#eCidade').value = d.localidade || ''; $('#eUf').value = d.uf || ''
    $('#eNumero').focus()
})
$('#formEnd').addEventListener('submit', async (e) => {
    e.preventDefault()
    const msg = $('#msgEnd'); const v = (id) => $('#' + id).value.trim()
    if (!v('eCep') || !v('eRua') || !v('eNumero') || !v('eBairro') || !v('eCidade') || !v('eUf')) return mostrar(msg, 'Preencha CEP, rua, número, bairro, cidade e UF.', 'erro')
    const r = await api('/enderecos', { metodo: 'POST', auth: true, corpo: {
        cep: v('eCep'), rua: v('eRua'), numero: v('eNumero'), complemento: v('eComp'), bairro: v('eBairro'), cidade: v('eCidade'), uf: v('eUf'), principal: $('#ePrincipal').checked
    } })
    if (!r.ok) return mostrar(msg, r.dados?.message || 'Erro ao salvar endereço', 'erro')
    e.target.reset(); mostrar(msg, 'Endereço salvo.', 'ok'); carregar()
})
$('#enderecos').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-del]'); if (!b) return
    if (!confirm('Remover este endereço?')) return
    const r = await api('/enderecos/' + b.dataset.del, { metodo: 'DELETE', auth: true })
    mostrar($('#msgEnd'), r.dados?.message || '', r.ok ? 'ok' : 'erro')
    if (r.ok) carregar()
})
