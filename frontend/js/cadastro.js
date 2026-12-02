const form = $('#form'), msg = $('#msg')
const camposEnd = ['rua', 'bairro', 'cidade', 'uf'].map((id) => $('#' + id))

$('#cpf').addEventListener('input', (e) => { e.target.value = mascaraCPF(e.target.value); $('#erroCpf').textContent = '' })
$('#cpf').addEventListener('blur', () => {
    const v = $('#cpf').value
    $('#erroCpf').textContent = v && !validarCPF(v) ? 'CPF inválido. Confira os números.' : ''
})
$('#uf').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase() })

// ViaCEP: ao completar 8 digitos preenche rua, bairro, cidade e UF
$('#cep').addEventListener('input', async (e) => {
    e.target.value = mascaraCEP(e.target.value)
    $('#erroCep').textContent = ''
    if (e.target.value.length !== 9) return
    const d = await buscarCEP(e.target.value)
    if (!d) {
        $('#erroCep').textContent = 'CEP não encontrado. Preencha o endereço manualmente.'
        camposEnd.forEach((c) => { c.readOnly = false })
        return
    }
    $('#rua').value = d.logradouro || ''; $('#bairro').value = d.bairro || ''
    $('#cidade').value = d.localidade || ''; $('#uf').value = d.uf || ''
    camposEnd.forEach((c) => { c.readOnly = !!c.value }) // campos autocompletados ficam travados
    $('#numero').focus()
})

form.addEventListener('submit', async (e) => {
    e.preventDefault()
    mostrar(msg, '')
    const v = (id) => $('#' + id).value.trim()
    const obrig = ['nome', 'email', 'cpf', 'senha', 'cep', 'rua', 'numero', 'bairro', 'cidade', 'uf']
    if (obrig.some((id) => !v(id))) return mostrar(msg, 'Preencha todos os campos obrigatórios, inclusive o endereço.', 'erro')
    if (!validarCPF(v('cpf'))) { $('#erroCpf').textContent = 'CPF inválido. Confira os números.'; return mostrar(msg, 'CPF inválido.', 'erro') }
    if (v('senha').length < 6) return mostrar(msg, 'A senha deve ter ao menos 6 caracteres.', 'erro')
    if (v('senha') !== $('#senha2').value.trim()) return mostrar(msg, 'As senhas não conferem.', 'erro')
    const corpo = {
        nome: v('nome'), email: v('email'), cpf: v('cpf'), telefone: v('telefone'), senha: v('senha'),
        endereco: { cep: v('cep'), rua: v('rua'), numero: v('numero'), complemento: v('complemento'), bairro: v('bairro'), cidade: v('cidade'), uf: v('uf') }
    }
    const r = await api('/usuarios', { metodo: 'POST', corpo })
    if (!r.ok) return mostrar(msg, r.dados?.message || 'Erro ao cadastrar.', 'erro')
    mostrar(msg, 'Conta criada. Redirecionando para o login...', 'ok')
    setTimeout(() => { location.href = 'login.html' }, 1200)
})
