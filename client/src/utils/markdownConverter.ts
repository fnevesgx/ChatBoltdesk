/**
 * Função utilitária para converter texto simples com formatação markdown básica para HTML
 * Suporta: **negrito**, *itálico*, _itálico_, __negrito__, listas (-), links, e quebras de linha
 */
export function convertMarkdownToHtml(text: string): string {
  if (!text) return '';
  
  // Escape caracteres HTML para evitar XSS
  let html = escapeHtml(text);
  
  // Cuidado para não dar match em caso de asteríscos dentro de URLs, etc.
  // Negrito com **texto** ou __texto__
  html = html.replace(/(\*\*|__)(.*?)(\*\*|__)/g, '<strong>$2</strong>');
  
  // Itálico com *texto* ou _texto_ - mas apenas se não estiver já dentro de um negrito
  html = html.replace(/(?<!\*)\*(?!\*)(.*?)(?<!\*)\*(?!\*)/g, '<em>$1</em>');
  html = html.replace(/(?<!_)_(?!_)(.*?)(?<!_)_(?!_)/g, '<em>$1</em>');
  
  // Código inline com `texto`
  html = html.replace(/`(.*?)`/g, '<code>$1</code>');
  
  // Lista não ordenada com - item ou * item
  let hasListItems = false;
  html = html.replace(/^(?:- |\* )(.*?)$/gm, (match, content) => {
    hasListItems = true;
    return `<li>${content}</li>`;
  });
  
  if (hasListItems) {
    // Agrupar itens de lista em um <ul>
    html = html.replace(/(<li>.*?<\/li>)(?:\s*<li>)/g, '$1\n<li>');
    html = html.replace(/(<li>.*?<\/li>)(?!\n<li>)/g, '<ul>$1</ul>');
    
    // Juntar <ul>s adjacentes
    html = html.replace(/<\/ul>\s*<ul>/g, '');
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