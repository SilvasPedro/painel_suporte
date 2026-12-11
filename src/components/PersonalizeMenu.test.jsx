import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ThemeProvider } from '../context/ThemeContext';
import PersonalizeMenu from './PersonalizeMenu';

describe('PersonalizeMenu', () => {
    it('mostra um único botão de personalização, com o menu fechado', () => {
        const html = renderToString(<ThemeProvider><PersonalizeMenu /></ThemeProvider>);
        expect(html).toContain('id="btn-personalize"');
        expect(html).toContain('aria-expanded="false"');
        expect(html).not.toContain('Fonte do sistema');
    });
});
