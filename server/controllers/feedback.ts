import { Request, Response } from 'express';
import { sendFeedbackEmail } from '../services/sendgrid';
import multer from 'multer';
import fs from 'fs';
import path from 'path';

// Configuração para armazenamento de arquivos temporários
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = path.join(process.cwd(), 'tmp');
    // Garantir que o diretório existe
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, 'feedback-' + uniqueSuffix + ext);
  }
});

// Filtro para verificar se o arquivo é uma imagem ou vídeo
const fileFilter = (req: Express.Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'video/mp4', 'video/webm'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Formato de arquivo não suportado. Use apenas JPEG, PNG, GIF ou vídeos MP4/WebM.'));
  }
};

export const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // Limite de 10MB
  },
  fileFilter: fileFilter
});

// Email para onde os feedbacks serão enviados (a partir de variáveis de ambiente ou valores padrão)
const FEEDBACK_RECIPIENT_EMAIL = process.env.FEEDBACK_RECIPIENT_EMAIL || 'alexandre@thdesenvolvimento.com.br';
// Email que aparecerá como remetente (deve ser verificado no SendGrid)
const FEEDBACK_SENDER_EMAIL = process.env.FEEDBACK_SENDER_EMAIL || 'admin@rubot.com.br';

// Função para converter um arquivo para base64
function fileToBase64(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    fs.readFile(filePath, (err, data) => {
      if (err) {
        return reject(err);
      }
      
      const mimeType = path.extname(filePath).toLowerCase() === '.png' 
        ? 'image/png' 
        : path.extname(filePath).toLowerCase() === '.gif'
          ? 'image/gif'
          : path.extname(filePath).toLowerCase() === '.mp4' || path.extname(filePath).toLowerCase() === '.webm'
            ? 'video/mp4'
            : 'image/jpeg';
      
      const base64Data = `data:${mimeType};base64,${data.toString('base64')}`;
      resolve(base64Data);
    });
  });
}

export const submitFeedback = async (req: Request, res: Response) => {
  try {
    // Capturar os campos do novo formulário - mapeando para os campos esperados pelo serviço
    const { title, description, type, email } = req.body;
    
    // Adaptar os novos campos para o formato esperado
    const subject = title ? `${type ? `[${type.toUpperCase()}] ` : ''}${title}` : '';
    const message = description || '';
    const phone = ''; // Não temos mais o campo telefone no novo formulário
    
    if (!subject || !message) {
      return res.status(400).json({ success: false, message: 'Título e descrição são obrigatórios' });
    }
    
    let mediaFileBase64 = undefined;
    
    // Se um arquivo foi enviado, converte para base64
    if (req.file && req.file.path) {
      try {
        console.log("Processando arquivo anexo:", req.file.path);
        mediaFileBase64 = await fileToBase64(req.file.path);
        
        // Limpar o arquivo após converter para base64
        fs.unlink(req.file.path, (err) => {
          if (err) console.error('Erro ao remover arquivo temporário:', err);
        });
      } catch (error) {
        console.error('Erro ao processar arquivo:', error);
      }
    } else if (req.file) {
      console.error('Arquivo recebido mas sem caminho definido:', req.file);
    }
    
    // Obter informações do usuário se estiver logado
    const username = req.user ? req.user.username : undefined;
    const userEmail = req.user && req.user.email ? req.user.email : undefined;
    
    // Enviar email
    const emailParams = {
      subject,
      message,
      phone: phone || 'Não informado',
      ...(mediaFileBase64 ? { mediaFile: mediaFileBase64 } : {}),
      ...(username ? { username } : {}),
      // Se o email foi fornecido no formulário, usá-lo, senão usar o email do usuário logado se disponível
      ...(email ? { email: email } : userEmail ? { email: userEmail } : {})
    };
    
    const success = await sendFeedbackEmail(
      FEEDBACK_RECIPIENT_EMAIL,
      FEEDBACK_SENDER_EMAIL,
      emailParams
    );
    
    if (success) {
      return res.status(200).json({ success: true, message: 'Feedback enviado com sucesso' });
    } else {
      return res.status(500).json({ success: false, message: 'Erro ao enviar feedback' });
    }
  } catch (error) {
    console.error('Erro ao processar feedback:', error);
    return res.status(500).json({ success: false, message: 'Erro interno ao processar feedback' });
  }
};