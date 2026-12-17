import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Modal, ModalFrame } from './Modal';

describe('ui/Modal e ModalFrame', () => {
    it('Modal aberto expõe role=dialog, aria-modal e título ligado por aria-labelledby', () => {
        const html = renderToStaticMarkup(<Modal isOpen onClose={() => {}} title="Editar item" description="Detalhes">conteúdo</Modal>);
        expect(html).toContain('role="dialog"');
        expect(html).toContain('aria-modal="true"');
        expect(html).toMatch(/aria-labelledby="([^"]+)"/);
        const id = html.match(/aria-labelledby="([^"]+)"/)[1];
        expect(html).toContain(`id="${id}"`);
        expect(html).toContain('aria-label="Fechar modal"');
    });

    it('Modal fechado não renderiza nada', () => {
        expect(renderToStaticMarkup(<Modal isOpen={false} onClose={() => {}} title="x">y</Modal>)).toBe('');
    });

    it('ModalFrame mantém as classes do fundo e marca o diálogo', () => {
        const html = renderToStaticMarkup(
            <ModalFrame onClose={() => {}} className="fixed inset-0 z-[80]" labelledBy="t1"><h2 id="t1">Oi</h2></ModalFrame>
        );
        expect(html).toContain('fixed inset-0 z-[80]');
        expect(html).toContain('role="dialog"');
        expect(html).toContain('aria-labelledby="t1"');
        expect(html).toContain('aria-modal="true"');
    });

    it('ModalFrame aceita alertdialog e nome direto', () => {
        const html = renderToStaticMarkup(<ModalFrame onClose={() => {}} role="alertdialog" label="Confirmar saída">x</ModalFrame>);
        expect(html).toContain('role="alertdialog"');
        expect(html).toContain('aria-label="Confirmar saída"');
    });
});
