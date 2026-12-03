import { getAuthHeaders, readAiError } from './apiAuth';

/** Mesmos limites da rota /api/format-markdown (api/_lib/markdownFormat.js). */
export const FORMAT_TEXT_LIMITS = { minChars: 15, maxChars: 6000 };

/** Confere o texto no navegador, antes de gastar uma chamada. Devolve a mensagem de erro ou ''. */
export const checkTextBeforeFormat = (text) => {
    const clean = String(text || '').trim();
    if (!clean) return 'Escreva o texto antes de formatar.';
    if (clean.length < FORMAT_TEXT_LIMITS.minChars) return 'O texto é curto demais para formatar.';
    if (clean.length > FORMAT_TEXT_LIMITS.maxChars) return `O texto passa de ${FORMAT_TEXT_LIMITS.maxChars} caracteres. Divida em partes menores.`;
    return '';
};

/**
 * Organiza o texto em Markdown com o Claude Haiku (rota /api/format-markdown).
 * @returns {Promise<string>} o texto em Markdown
 * @throws {Error} com mensagem pronta para mostrar à pessoa
 */
export const formatMarkdownWithAI = async (text) => {
    const problem = checkTextBeforeFormat(text);
    if (problem) throw new Error(problem);

    const headers = await getAuthHeaders();
    let response;
    try {
        response = await fetch('/api/format-markdown', { method: 'POST', headers, body: JSON.stringify({ text }) });
    } catch {
        throw new Error('Sem conexão com o servidor. Verifique a internet e tente de novo.');
    }

    let data = null;
    try { data = await response.json(); } catch { data = null; }

    if (!response.ok) {
        throw new Error(readAiError(response.status, data).message);
    }
    const markdown = String(data?.markdown || '').trim();
    if (!markdown) throw new Error('A IA não devolveu um texto. Tente de novo.');
    return markdown;
};
