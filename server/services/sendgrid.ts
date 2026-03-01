import { MailService } from '@sendgrid/mail';

/**
 * IMPORTANTE: Para usar o SendGrid, é necessário:
 * 1. Obter uma chave de API do SendGrid e configurar como variável de ambiente SENDGRID_API_KEY
 * 2. Verificar o domínio de email que será usado como remetente no SendGrid
 *    - Emails não verificados serão rejeitados pelo SendGrid
 *    - Você pode verificar um email ou domínio inteiro no painel do SendGrid em: 
 *      Settings > Sender Authentication > Verify a Single Sender
 * 3. Configurar as variáveis de ambiente:
 *    - FEEDBACK_RECIPIENT_EMAIL: Email para onde os feedbacks serão enviados
 *    - FEEDBACK_SENDER_EMAIL: Email que aparecerá como remetente (deve ser verificado)
 */

// Em desenvolvimento, o app pode rodar sem SENDGRID_API_KEY (envio de email ficará desabilitado)
const mailService = process.env.SENDGRID_API_KEY
  ? (() => {
      const svc = new MailService();
      svc.setApiKey(process.env.SENDGRID_API_KEY!);
      return svc;
    })()
  : null;

interface EmailParams {
  to: string;
  from: string;
  subject: string;
  text: string;
  html: string;
  attachments?: {
    content: string;
    filename: string;
    type: string;
    disposition: string;
  }[];
}

export async function sendEmail(params: EmailParams): Promise<boolean> {
  if (!mailService) {
    console.warn(
      'SendGrid não configurado (SENDGRID_API_KEY ausente). Email não enviado para:',
      params.to
    );
    return false;
  }
  try {
    const mailConfig: any = {
      to: params.to,
      from: params.from,
      subject: params.subject,
      text: params.text,
      html: params.html,
    };
    
    // Adicionar anexos se existirem
    if (params.attachments && params.attachments.length > 0) {
      mailConfig.attachments = params.attachments;
      console.log('Enviando email com anexos:', params.attachments.length);
    }
    
    await mailService.send(mailConfig);
    console.log('Email enviado com sucesso para:', params.to);
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}

export interface FeedbackEmailParams {
  subject: string;
  message: string;
  phone: string;
  mediaFile?: string; // URL ou Base64 da mídia
  username?: string;
  email?: string;
}

export async function sendFeedbackEmail(
  toEmail: string,
  fromEmail: string,
  params: FeedbackEmailParams
): Promise<boolean> {
  // Construir o HTML do email
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563eb; border-bottom: 1px solid #e5e7eb; padding-bottom: 10px;">Feedback do Usuário</h2>
      
      <div style="margin: 20px 0;">
        <p><strong>Assunto:</strong> ${params.subject}</p>
        <p><strong>Mensagem:</strong></p>
        <div style="background-color: #f9fafb; padding: 15px; border-radius: 4px; margin: 10px 0;">
          ${params.message.replace(/\n/g, '<br>')}
        </div>
        
        <p><strong>Telefone para contato:</strong> ${params.phone || 'Não informado'}</p>
        
        ${params.username ? `<p><strong>Usuário:</strong> ${params.username}</p>` : ''}
        ${params.email ? `<p><strong>Email:</strong> ${params.email}</p>` : ''}
      </div>
      
      ${params.mediaFile ? `
      <div style="margin-top: 20px;">
        <p><strong>Arquivo de mídia anexado:</strong></p>
        ${params.mediaFile.startsWith('data:image') ? 
          `<img src="${params.mediaFile}" alt="Imagem anexada" style="max-width: 100%; max-height: 300px; border: 1px solid #e5e7eb; border-radius: 4px;">` : 
          params.mediaFile.startsWith('data:video') ? 
          `<p>Vídeo anexado (disponível para download)</p>` :
          `<p>Arquivo anexado (disponível para download)</p>`
        }
      </div>
      ` : ''}
      
      <div style="margin-top: 30px; padding-top: 15px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #6b7280;">
        <p>Este e-mail foi enviado automaticamente pelo sistema Boltdesk.</p>
      </div>
    </div>
  `;

  const text = `
    Feedback do Usuário
    
    Assunto: ${params.subject}
    Mensagem: ${params.message}
    Telefone para contato: ${params.phone || 'Não informado'}
    ${params.username ? `Usuário: ${params.username}` : ''}
    ${params.email ? `Email: ${params.email}` : ''}
    ${params.mediaFile ? 'Arquivo de mídia anexado.' : ''}
    
    Este e-mail foi enviado automaticamente pelo sistema Boltdesk.
  `;

  // Configurar os parâmetros do email
  const emailConfig: EmailParams = {
    to: toEmail,
    from: fromEmail,
    subject: `Feedback Boltdesk: ${params.subject}`,
    html,
    text,
  };
  
  // Adicionar o anexo se houver um arquivo de mídia
  if (params.mediaFile) {
    // Extrair tipo de mídia e conteúdo de base64
    const mediaType = params.mediaFile.split(';')[0].split(':')[1];
    const base64Content = params.mediaFile.split(',')[1];
    
    // Determinar um nome de arquivo com base no tipo de mídia
    let filename = '';
    if (mediaType.includes('image/png')) {
      filename = 'image.png';
    } else if (mediaType.includes('image/jpeg')) {
      filename = 'image.jpg';
    } else if (mediaType.includes('image/gif')) {
      filename = 'image.gif';
    } else if (mediaType.includes('video')) {
      filename = 'video.mp4';
    } else {
      filename = 'attachment.file';
    }
    
    // Configurar o anexo
    emailConfig.attachments = [{
      content: base64Content,
      filename,
      type: mediaType,
      disposition: 'attachment'
    }];
    
    console.log(`Anexando arquivo ${filename} do tipo ${mediaType}`);
  }
  
  return sendEmail(emailConfig);
}