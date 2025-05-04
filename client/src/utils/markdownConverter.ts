/**
 * Função utilitária para converter texto simples com formatação markdown básica para HTML
 * Suporta: **negrito**, *itálico*, _itálico_, __negrito__, listas (-), links, e quebras de linha
 */
export function convertMarkdownToHtml(text: string): string {
  if (!text) return '';
  
  // Escape caracteres HTML para evitar XSS
  let html = escapeHtml(text);
  
  // Negrito com **texto** ou __texto__
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__(.*?)__/g, '<strong>$1</strong>');
  
  // Itálico com *texto* ou _texto_
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  html = html.replace(/_(.*?)_/g, '<em>$1</em>');
  
  // Lista não ordenada com - item
  html = html.replace(/- (.*?)(?:\n|$)/g, '<li>$1</li>');
  if (html.includes('<li>')) {
    html = '<ul>' + html + '</ul>';
    // Corrigir para não ter <ul> dentro de <li>
    html = html.replace(/<\/li><ul>/g, '');
    html = html.replace(/<\/ul><li>/g, '');
  }
  
  // Links com [texto](url)
  html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  
  // Quebras de linha
  html = html.replace(/\n/g, '<br />');
  
  return html;
}

// Helper para escapar caracteres HTML
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}