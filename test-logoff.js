// Script para testar a geração de curl da requisição de logoff
const fetch = require('node-fetch');

async function testLogoff() {
  try {
    console.log('Testando logoff...');
    
    // Se você estiver autenticado, substituir este token pelo real
    const token = "seu-token-aqui";
    
    // Fazer a requisição para /api/boltapi/logoff
    const response = await fetch('http://localhost:5000/api/boltapi/logoff', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': 'connect.sid=seu-session-id-aqui' // Substituir pelo cookie real se necessário
      }
    });
    
    // Verificar resposta
    const data = await response.text();
    console.log('Status:', response.status);
    console.log('Resposta:', data);
    
  } catch (error) {
    console.error('Erro:', error);
  }
}

testLogoff();