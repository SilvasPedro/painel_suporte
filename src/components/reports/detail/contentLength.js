/** Texto grande o bastante para valer a pena recolher (sem medir a tela, para funcionar também no servidor). */
export const isLongContent = (text, { chars = 900, lines = 16 } = {}) => {
    const value = String(text || '');
    return value.length > chars || value.split('\n').length > lines;
};
