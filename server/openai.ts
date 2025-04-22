import OpenAI from "openai";
import fs from "fs";
import path from "path";
import os from "os";
import { log } from "./vite";

// Inicializar cliente OpenAI
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * Transcreve um arquivo de áudio para texto usando a API Whisper da OpenAI
 * @param audioBuffer Buffer contendo os dados de áudio
 * @param filename Nome do arquivo temporário a ser criado
 * @param language Código do idioma para transcrição (ex: 'pt', 'en', 'es')
 * @returns Texto transcrito do áudio
 */
export async function transcribeAudio(audioBuffer: Buffer, filename: string, language: string = 'pt'): Promise<string> {
  try {
    // Criar um arquivo temporário para o áudio
    const tempDir = os.tmpdir();
    const tempFilePath = path.join(tempDir, filename);
    
    // Escrever o buffer para o arquivo
    fs.writeFileSync(tempFilePath, audioBuffer);
    
    // Abrir o arquivo para envio à API
    const audioFile = fs.createReadStream(tempFilePath);
    
    // Formatar o código do idioma conforme o esperado pela API
    // Whisper aceita códigos de idioma de 2 letras (ISO 639-1)
    const langCode = language ? language.substring(0, 2) : 'pt';
    
    // Chamar a API de transcrição
    const transcription = await openai.audio.transcriptions.create({
      file: audioFile,
      model: "whisper-1",
      language: langCode,
      response_format: "text"
    });
    
    // Limpar o arquivo temporário
    fs.unlinkSync(tempFilePath);
    
    log(`Áudio transcrito com sucesso: ${transcription}`, "openai");
    return transcription;
  } catch (error: any) {
    const errorMessage = error.message || 'Erro desconhecido';
    log(`Erro ao transcrever áudio: ${errorMessage}`, "openai");
    throw new Error(`Falha na transcrição: ${errorMessage}`);
  }
}