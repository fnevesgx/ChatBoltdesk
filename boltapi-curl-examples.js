/**
 * Este script demonstra exemplos de comandos curl equivalentes às chamadas do BoltAPI
 * 
 * Ele não faz requisições reais, apenas mostra como seria o formato dos comandos curl
 * para diferentes endpoints da API Boltapi.chat
 */

// Função auxiliar para gerar comandos curl
function generateCurlCommand(method, url, headers, body = null) {
  let curlCommand = `curl -X ${method} "${url}"`;
  
  // Adicionar headers
  Object.entries(headers).forEach(([key, value]) => {
    curlCommand += ` \\\n  -H "${key}: ${value}"`;
  });
  
  // Adicionar body se existir
  if (body && method !== "GET") {
    const bodyJson = JSON.stringify(body, null, 2);
    curlCommand += ` \\\n  -d '${bodyJson}'`;
  }
  
  return curlCommand;
}

// Exemplo de autenticação (valores fictícios)
const baseUrl = "https://rubot.com.br";
const token = "seu-token-oauth-aqui";
const userGuid = "seu-user-guid-aqui";
const campanhaGuid = "guid-da-campanha-aqui";

/* 
 * AUTENTICAÇÃO RuBOT
 * 
 * Este endpoint é usado para autenticar usuários na plataforma RuBOT.
 * A senha deve ser codificada em base64 usando a função btoa() após aplicar escape e encodeURIComponent.
 * 
 * Na resposta, você receberá um token de autenticação e o userGuid, que serão necessários
 * para fazer chamadas para os demais endpoints.
 * 
 * Exemplo de codificação da senha no JavaScript do navegador:
 * const senha = "minhasenha123";
 * const senhaCodeificada = btoa(unescape(encodeURIComponent(senha)));
 */
console.log("\n=== Autenticação RuBOT ===");
console.log(
  generateCurlCommand(
    "POST", 
    `${baseUrl}/gxgam/login`,
    {"Content-Type": "application/json"},
    {
      "UserName": "seu-usuario",
      "UserPassword": "sua-senha-codificada-em-base64", // Use btoa(unescape(encodeURIComponent(senha))) para codificar
      "Namespace": "NS1",
      "AdditionalData": {}
    }
  )
);

// Headers padrão
const standardHeaders = {
  "Content-Type": "application/json",
  "Authorization": `OAuth ${token}`
};

// 1. Exemplo: Listar campanhas
console.log("\n=== Listar Campanhas ===");
console.log(
  generateCurlCommand(
    "GET", 
    `${baseUrl}/Boltapi/chat/v1/ListaCampanhas`,
    standardHeaders
  )
);

// 2. Exemplo: Listar campanhas por ID
console.log("\n=== Listar Campanha Específica ===");
console.log(
  generateCurlCommand(
    "GET", 
    `${baseUrl}/Boltapi/chat/v1/ListaCampanha/${campanhaGuid}`,
    standardHeaders
  )
);

// 3. Exemplo: Listar usuários
console.log("\n=== Listar Usuários ===");
console.log(
  generateCurlCommand(
    "GET", 
    `${baseUrl}/Boltapi/chat/v1/ListaUsuarios`,
    standardHeaders
  )
);

// 4. Exemplo: Listar contatos de uma campanha
console.log("\n=== Listar Contatos ===");
console.log(
  generateCurlCommand(
    "POST", 
    `${baseUrl}/Boltapi/chat/v1/ListaContatos/${campanhaGuid}`,
    standardHeaders,
    {
      "domStatusAtendimento": "",
      "AtendimentoFila": "",
      "Pesquisa": ""
    }
  )
);

// 5. Exemplo: Listar mensagens
console.log("\n=== Listar Mensagens ===");
console.log(
  generateCurlCommand(
    "POST", 
    `${baseUrl}/Boltapi/chat/v1/ListaMensagens/${campanhaGuid}`,
    standardHeaders,
    {
      "AtendimentoId": "id-do-atendimento",
      "ContatoId": "id-do-contato"
    }
  )
);

// 6. Exemplo: Enviar mensagem com template
console.log("\n=== Enviar Mensagem com Template ===");
console.log(
  generateCurlCommand(
    "POST", 
    `${baseUrl}/Boltapi/chat/v1/EnviarMensagemTemplate/${campanhaGuid}`,
    standardHeaders,
    {
      "AtendimentoId": "id-do-atendimento",
      "ContatoId": "id-do-contato",
      "MensagemId": "id-do-template",
      "Mensagem": "Texto da mensagem"
    }
  )
);

/* 
 * ATUALIZAR STATUS DO USUÁRIO
 * 
 * Este endpoint é usado para alterar o status do usuário no chat entre Online e Ocupado.
 * 
 * Parâmetros:
 * - userGuid: GUID do usuário que está tendo o status alterado
 * - UserChatStatus: 
 *   - 1 = Online (disponível para receber atendimentos)
 *   - 2 = Ocupado (não disponível para receber novos atendimentos)
 * 
 * Esta chamada é importante para controlar a disponibilidade do atendente no sistema
 * e afeta a distribuição de novos atendimentos.
 */
console.log("\n=== Atualizar Status do Usuário ===");
console.log(
  generateCurlCommand(
    "POST", 
    `${baseUrl}/Boltapi/chat/v1/User/${userGuid}/UpdateStatus`,
    standardHeaders,
    {
      "UserChatStatus": 1  // 1 = Online, 2 = Ocupado
    }
  )
);

// 8. Exemplo: Logoff
console.log("\n=== Logoff ===");
console.log(
  generateCurlCommand(
    "GET", 
    `${baseUrl}/Boltapi/chat/v1/logoff`,
    standardHeaders
  )
);

// 9. Exemplo: Assumir atendimento na fila
console.log("\n=== Assumir Atendimento na Fila ===");
console.log(
  generateCurlCommand(
    "POST", 
    `${baseUrl}/Boltapi/chat/v1/AssumirFila/${campanhaGuid}`,
    standardHeaders,
    {
      "ContatoId": "id-do-contato",
      "UsuarioId": userGuid
    }
  )
);

// 10. Exemplo: Atualizar contato
console.log("\n=== Atualizar Contato ===");
console.log(
  generateCurlCommand(
    "POST", 
    `${baseUrl}/Boltapi/chat/v1/AtualizaContato/${campanhaGuid}`,
    standardHeaders,
    {
      "ContatoId": "id-do-contato",
      "Tags": ["tag1", "tag2"],
      "UltimoStatus": "status-do-contato",
      "DataHoraEvento": new Date().toISOString()
    }
  )
);

// 11. Exemplo: Marcar mensagens como visualizadas
console.log("\n=== Marcar Mensagens como Visualizadas ===");
console.log(
  generateCurlCommand(
    "POST", 
    `${baseUrl}/Boltapi/chat/v1/MarcarVisualizado/${campanhaGuid}`,
    standardHeaders,
    {
      "ContatoId": "id-do-contato",
      "AtendimentoId": "id-do-atendimento",
      "MensagemIds": ["id-mensagem-1", "id-mensagem-2"]
    }
  )
);

// 12. Exemplo: Encerrar atendimento
console.log("\n=== Encerrar Atendimento ===");
console.log(
  generateCurlCommand(
    "POST", 
    `${baseUrl}/Boltapi/chat/v1/EncerrarAtendimento/${campanhaGuid}`,
    standardHeaders,
    {
      "ContatoId": "id-do-contato",
      "AtendimentoId": "id-do-atendimento",
      "UsuarioId": userGuid
    }
  )
);

// 13. Exemplo: Retornar Tags
console.log("\n=== Retornar Tags ===");
console.log(
  generateCurlCommand(
    "GET", 
    `${baseUrl}/Boltapi/chat/v1/RetornaTags/${campanhaGuid}`,
    standardHeaders
  )
);

// 14. Exemplo: Obter Respostas Rápidas
console.log("\n=== Obter Respostas Rápidas ===");
console.log(
  generateCurlCommand(
    "GET", 
    `${baseUrl}/Boltapi/chat/v1/RapidResponses/${campanhaGuid}`,
    standardHeaders
  )
);

// 15. Exemplo: Obter Modelos de Mensagens
console.log("\n=== Obter Modelos de Mensagens ===");
console.log(
  generateCurlCommand(
    "GET", 
    `${baseUrl}/Boltapi/chat/v1/ModeloMensagens/${campanhaGuid}`,
    standardHeaders
  )
);