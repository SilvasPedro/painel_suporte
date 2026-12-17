import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { DraftRestoreBanner, DraftCloseDialog } from './DraftUi';

describe('DraftUi', () => {
    it('faixa não aparece sem rascunho e mostra a hora quando há', () => {
        expect(renderToStaticMarkup(<DraftRestoreBanner pending={null} />)).toBe('');
        const html = renderToStaticMarkup(<DraftRestoreBanner pending={{ savedAt: new Date(2026, 11, 17, 14, 32).getTime() }} />);
        expect(html).toContain('Rascunho encontrado');
        expect(html).toContain('17/12 14:32');
        expect(html).toContain('Restaurar');
    });
    it('aviso de saída só existe aberto e oferece as três saídas', () => {
        expect(renderToStaticMarkup(<DraftCloseDialog open={false} />)).toBe('');
        const html = renderToStaticMarkup(<DraftCloseDialog open />);
        expect(html).toContain('role="alertdialog"');
        expect(html).toContain('aria-modal="true"');
        expect(html).toContain('Continuar editando');
        expect(html).toContain('Sair e manter rascunho');
        expect(html).toContain('Descartar tudo');
    });
});
