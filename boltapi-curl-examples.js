/**
 * Este script demonstra exemplos de comandos curl equivalentes às chamadas do BoltAPI
 * 
 * Ele não faz requisições reais, apenas mostra como seria o formato dos comandos curl
 * para diferentes endpoints da API Boltapi.chat
 * 
 * Para executar este script:
 * 1. Tenha o Node.js instalado
 * 2. Execute o comando: node boltapi-curl-examples.js
 * 3. Veja os exemplos de comandos curl no terminal
 * 
 * Para usar com dados reais:
 * 1. Substitua as variáveis no início do script (baseUrl, token, userGuid, campanhaGuid)
 * 2. Execute o script para gerar comandos curl com seus próprios dados
 * 3. Copie e cole os comandos em um terminal para fazer requisições reais
 * 
 * ⚠️ ATENÇÃO: Este script é apenas informativo e não faz requisições reais.
 * Para fazer requisições reais, use os comandos curl gerados em um terminal.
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

/* 
 * LISTAR MENSAGENS
 * 
 * Este endpoint retorna as mensagens trocadas com um contato específico.
 * 
 * Parâmetros:
 * - campanhaGuid: GUID da campanha
 * - AtendimentoId: ID do atendimento atual
 * - ContatoId: ID do contato do qual se deseja obter as mensagens
 * 
 * A resposta inclui todas as mensagens da conversa, ordenadas cronologicamente,
 * com informações detalhadas como:
 * - ID da mensagem
 * - Texto da mensagem (pode estar em base64, verifique o campo IsBase64)
 * - Timestamp
 * - Autor da mensagem (se foi enviada pelo atendente ou pelo contato)
 * - Tipo de mensagem (texto, imagem, áudio, etc.)
 * - Status da mensagem (enviada, entregue, visualizada)
 */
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

/* 
 * ENVIAR MENSAGEM COM TEMPLATE
 * 
 * Este endpoint é usado para enviar mensagens para um contato usando um template predefinido.
 * 
 * Parâmetros:
 * - campanhaGuid: GUID da campanha
 * - AtendimentoId: ID do atendimento atual
 * - ContatoId: ID do contato que receberá a mensagem
 * - MensagemId: ID do template de mensagem (pode ser obtido via endpoint ModeloMensagens)
 * - Mensagem: Texto da mensagem, que pode usar variáveis do template
 * 
 * Templates de mensagem contêm variáveis que são substituídas com dados do contato
 * ou valores personalizados fornecidos nesta chamada.
 * 
 * A mensagem enviada é automaticamente registrada no histórico de conversas e
 * pode ser recuperada posteriormente com o endpoint ListaMensagens.
 */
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

/* 
 * LOGOFF DO SISTEMA
 * 
 * Este endpoint é usado para encerrar a sessão do usuário na plataforma RuBOT.
 * É essencial chamar este endpoint quando o usuário faz logout da aplicação para:
 * 
 * 1. Liberar recursos no servidor
 * 2. Atualizar o status do usuário para offline na plataforma RuBOT
 * 3. Encerrar adequadamente a sessão e evitar problemas de autenticação futuros
 * 4. Parar de receber notificações e mensagens push para esse usuário
 * 
 * Após chamar este endpoint, o token de autenticação será invalidado e será
 * necessário fazer login novamente para obter um novo token.
 */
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

// Informação sobre como este script se relaciona com o BoltDesk
console.log(`
=============================
INFORMAÇÕES SOBRE O BOLTDESK
=============================

Este script documenta as chamadas de API usadas pelo aplicativo BoltDesk para se comunicar
com o backend do RuBOT. Todos os endpoints documentados aqui são utilizados em 
diferentes partes do aplicativo:

1. Autenticação: Realizada no login do usuário
2. Listagem de campanhas: Exibido no seletor de campanhas no cabeçalho
3. Listar contatos: Utilizados para popular a lista de contatos
4. Listar mensagens: Carregado quando um contato é selecionado
5. Enviar mensagens: Usado quando o usuário envia uma mensagem pelo chat
6. Atualizar status: Chamado quando o usuário altera seu status
7. Logoff: Executado durante o processo de logout
8. Assumir atendimento: Usado quando um atendente assume um novo atendimento
9. Atualizar contatos: Chamado quando tags ou informações são atualizadas
10. Marcar como visualizado: Executado automaticamente ao ler novas mensagens
11. Encerrar atendimento: Usado quando um atendimento é finalizado

Para debugar problemas de comunicação com a API, você pode:
1. Verificar os logs do aplicativo
2. Usar as ferramentas de desenvolvedor do navegador para inspecionar chamadas de rede
3. Testar chamadas específicas usando curl como mostrado neste arquivo
4. Validar credenciais e tokens de autenticação

O arquivo server/services/boltapi.ts contém a implementação do cliente que consome estes endpoints.
`);