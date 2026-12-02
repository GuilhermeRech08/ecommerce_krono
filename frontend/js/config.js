// Troque a URL de producao pela do seu servico no Railway (sem barra no final).
const API_URL = (location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname))
    ? 'http://localhost:3000'
    : 'https://SEU-BACKEND.up.railway.app'
