// Função para buscar mensagens da API do RuBOT
async function fetchRuBOTMessages(user: User, contact: User): Promise<Message[]> {
  // Verifica se o contato tem os metadados necessários
  if (!contact.metadata) {
    throw new Error('Contato sem metadados necessários');
  }
  
  // Parse dos metadados do contato
  const metadata = JSON.parse(contact.metadata as string);
  const { celular, chatId, campanhaGuid } = metadata;
  
  if (!celular || !campanhaGuid) {
    throw new Error('Metadados do contato incompletos');
  }
  
  // Obter a URL do serviço RuBOT
  const urlService = getUrlService('rubot.com.br'); // Usando o domínio padrão
  
  // Configuração do cabeçalho com token de autenticação
  const config = {
    headers: {
      "Content-Type": "application/json",
      Authorization: `OAuth ${user.rubotAuth.token}`,
      "Accept": "application/json, text/plain, */*",
    },
  };
  
  // Parâmetros da requisição
  const params = {
    ClienteCodigo: user.rubotAuth.clienteCodigo || "0",
    MensagemTms: "",
    EncurtadorURLGUID: campanhaGuid,
    MensagemCelular: celular,
    PageNumber: 1
  };
  
  console.log(`Buscando mensagens do RuBOT para celular=${celular}, campanhaGuid=${campanhaGuid}`);
  console.log(`Parâmetros para API PrChatMessageReact:`, JSON.stringify(params, null, 2));
  
  // Fazer a requisição para a API do RuBOT
  const response = await axios.post(
    `${urlService}REST/PrChatMessageReact`,
    params,
    config
  );
  
  console.log(`Resposta da API de mensagens recebida. Total de mensagens: ${response.data?.SdtChatMessageReact?.length || 0}`);
  
  // Mapear as mensagens da API para o formato da nossa aplicação
  const messages: Message[] = [];
  
  if (response.data && response.data.SdtChatMessageReact) {
    // Converter e retornar as mensagens
    response.data.SdtChatMessageReact.forEach((msg: any) => {
      const isFromClient = msg.corner === "P"; // P = cliente, A = atendente
      
      // Determinar o tipo de mensagem
      let mediaType: string | null = null;
      let mediaUrl: string | null = null;
      
      switch(msg.type) {
        case "I":
          mediaType = "image";
          mediaUrl = msg.thumb || msg.body;
          break;
        case "A":
          mediaType = "audio";
          mediaUrl = msg.body;
          break;
        case "V":
          mediaType = "video";
          mediaUrl = msg.body;
          break;
        case "F":
          mediaType = "file";
          mediaUrl = msg.body;
          break;
        default:
          // Tipo de mensagem de texto
          mediaType = null;
          mediaUrl = null;
      }
      
      // Extrair o conteúdo real da mensagem (remover prefixo com nome se existir)
      let content = msg.body;
      const colonIndex = content.indexOf(': ');
      if (colonIndex > 0) {
        content = content.substring(colonIndex + 2);
      }
      
      // Criar objeto de mensagem no formato da aplicação
      messages.push({
        id: parseInt(msg.mensagemcodigo) || Date.now() + Math.floor(Math.random() * 1000),
        senderId: isFromClient ? contact.id : user.id,
        receiverId: isFromClient ? user.id : contact.id,
        content: mediaType ? '' : content,
        mediaUrl: mediaUrl,
        mediaType: mediaType,
        timestamp: new Date(msg.date),
        isRead: true,
        replyToId: null,
        transcription: null
      });
    });
  }
  
  // Ordenar mensagens por data
  return messages.sort((a, b) => 
    new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
}