import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import CommentMarkdown from './CommentMarkdown';

const html = (text) => renderToString(<CommentMarkdown text={text} />);

describe('CommentMarkdown', () => {
    it('reconhece negrito, itálico, sublinhado e riscado', () => {
        const out = html('**forte** *suave* ++sublinhado++ ~~riscado~~');
        expect(out).toContain('<strong');
        expect(out).toContain('forte');
        expect(out).toContain('<em');
        expect(out).toContain('<u ');
        expect(out).toContain('sublinhado');
        expect(out).toContain('<del');
        expect(out).not.toContain('++');
    });

    it('combina estilos e mantém quebras de linha de comentários antigos', () => {
        expect(html('**++tudo++**')).toMatch(/<strong[^>]*><u /);
        expect(html('linha 1\nlinha 2')).toContain('whitespace-pre-line');
    });

    it('não transforma ++ dentro de código nem soma isolada', () => {
        expect(html('`a ++b++ c`')).toContain('++b++');
        expect(html('2 ++ 3')).toContain('2 ++ 3');
    });

    it('lista, citação e link seguro', () => {
        expect(html('- um\n- dois')).toContain('<li');
        expect(html('> aviso')).toContain('<blockquote');
        const link = html('[site](https://exemplo.com)');
        expect(link).toContain('href="https://exemplo.com"');
        expect(link).toContain('rel="noopener noreferrer"');
    });

    it('bloqueia HTML, scripts, javascript: e imagens', () => {
        expect(html('<script>alert(1)</script>oi')).not.toContain('<script');
        expect(html('<img src=x onerror=alert(1)>')).not.toContain('<img');
        expect(html('[x](javascript:alert(1))')).not.toContain('javascript:');
        expect(html('![foto](https://exemplo.com/a.png)')).not.toContain('<img');
        expect(html('# Título')).not.toContain('<h1');
    });

    it('texto vazio não renderiza nada', () => {
        expect(html('   ')).toBe('');
        expect(html(undefined)).toBe('');
    });
});
