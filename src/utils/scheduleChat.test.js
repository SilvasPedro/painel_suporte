import { describe, it, expect } from 'vitest';
import { buildChatMessage, previewText, sortChatMessages, countUnreadChat, SCHEDULE_CHAT_MAX_LENGTH } from './scheduleChat';

describe('chat de dúvidas da escala 5x2', () => {
    const actor = { id: 'u1', name: 'Ana', role: 'Operacional' };

    it('monta a mensagem com autor, texto cortado e anexos', () => {
        const att = { id: 'a', url: 'https://x.supabase.co/storage/v1/object/public/painel-anexos/a.png', name: 'a.png', type: 'image/png' };
        const m = buildChatMessage({ text: `  ${'x'.repeat(2000)} `, attachments: [att, { name: 'sem url' }], actor, now: new Date('2026-12-10T10:00:00Z') });
        expect(m).toMatchObject({ authorId: 'u1', authorName: 'Ana', isStaff: false, createdAt: '2026-12-10T10:00:00.000Z' });
        expect(m.content).toHaveLength(SCHEDULE_CHAT_MAX_LENGTH);
        expect(m.attachments).toHaveLength(1);
        expect(m.replyTo).toBeUndefined();
    });

    it('resposta guarda autor e trecho sem Markdown', () => {
        const m = buildChatMessage({
            text: 'Resolvido', actor, isStaff: true,
            replyTo: { id: 'm1', authorName: 'Beto', content: '**Posso** trocar a [folga](http://a.b) de sábado?' }
        });
        expect(m.isStaff).toBe(true);
        expect(m.replyTo).toEqual({ id: 'm1', authorName: 'Beto', preview: 'Posso trocar a folga de sábado?' });
    });

    it('previewText corta textos longos e nomeia mensagens só com anexo', () => {
        expect(previewText({ content: 'a'.repeat(300) })).toHaveLength(140);
        expect(previewText({ content: '', attachments: [{ url: 'u' }] })).toBe('Anexo');
    });

    it('ordena do mais antigo ao mais novo e ignora vazias', () => {
        const list = sortChatMessages([
            { id: 2, content: 'b', createdAt: '2026-12-10T11:00:00Z' },
            { id: 1, content: 'a', createdAt: '2026-12-10T10:00:00Z' },
            { id: 3, content: '', createdAt: '2026-12-10T12:00:00Z' }
        ]);
        expect(list.map((m) => m.id)).toEqual([1, 2]);
    });

    it('conta só mensagens novas de outras pessoas', () => {
        const list = [
            { authorId: 'u1', createdAt: '2026-12-10T12:00:00Z' },
            { authorId: 'u2', createdAt: '2026-12-10T09:00:00Z' },
            { authorId: 'u2', createdAt: '2026-12-10T13:00:00Z' }
        ];
        expect(countUnreadChat(list, '2026-12-10T10:00:00Z', 'u1')).toBe(1);
        expect(countUnreadChat(list, '', 'u1')).toBe(2);
    });
});
