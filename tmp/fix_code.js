// Esse código inclui o tratamento correto de erro para sessão expirada no método boltApiService

// No nível básico, vamos ter um try/catch ao redor da chamada da API:
app.get("/api/users/:userId/contacts", ensureAuthenticated, async (req, res) => {
  try {
    // Código existente...
    
    // Verificar se o usuário tem autenticação RuBOT válida
    if (req.user?.rubotAuth?.token && req.user.rubotAuth.campanhaAtual?.EncurtadorURLGUID) {
      // Código para buscar contatos do RuBOT...
      
      try {
        const response = await boltApiService.listaContatos(encurtadorURLGUID, params);
        
        // Código para processar resposta...
      } catch (error) {
        // Verificar se é um erro de sessão expirada
        if (error instanceof Error) {
          const errorMessage = error.message.toLowerCase();
          if (
            (errorMessage.includes('sessão') && 
            (errorMessage.includes('expirada') || errorMessage.includes('finalizada'))) ||
            errorMessage.includes('401') || 
            errorMessage.includes('faça login novamente')
          ) {
            // Se for erro de sessão expirada, responder com status 401
            return res.status(401).json({ 
              error: 'SESSION_EXPIRED',
              message: 'A sessão do usuário expirou. Faça login novamente.'
            });
          }
        }
        
        // Para outros erros, usar o fallback
        console.error("Erro ao buscar contatos da API RuBOT:", error);
        
        // Código fallback...
      }
    } else {
      // Código para usuário sem autenticação RuBOT...
    }
  } catch (error) {
    console.error("Erro inesperado ao processar requisição:", error);
    return res.status(500).json({
      error: "INTERNAL_ERROR",
      message: "Erro interno do servidor ao processar a requisição."
    });
  }
});