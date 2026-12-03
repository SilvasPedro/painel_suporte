import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';

vi.mock('../../../services/firebase', () => ({ db: {}, auth: {} }));

import TaskFormModal from '../TaskFormModal';
import AttachmentGallery from '../attachments/AttachmentGallery';
import CollapsibleContent from '../detail/CollapsibleContent';
import { isLongContent } from '../detail/contentLength';
import {
    buildInitialFormState, validateTaskForm, buildTaskPayload, isFormDirty, toLocalISODate, addDaysISO, taskFormKey
} from './formConfig';

const savedReport = {
    id: 'rep12345-abcdef',
    title: 'Falha na OLT central',
    description: 'Clientes da região Sul sem conexão desde as 10h.',
    category: 'error_analysis',
    priority: 'Alta',
    due_date: '2026-12-10',
    affectedClient: 'Sim',
    clientName: 'Maria de Souza Lima',
    howAffected: 'Sem internet por 40 minutos',
    needsProtocol: 'Sim',
    analysisProtocol: '#984321',
    assignedTo: { id: 'u-pedro', name: 'Pedro Souza', email: 'p@x.com', role: 'Apoio' },
    watchers: [{ id: 'u-lucas', name: 'Lucas' }],
    attachments: [{ id: 'a1', path: 'report-attachments/u1/a1.webp', url: 'https://abc123.supabase.co/storage/v1/object/public/painel-anexos/report-attachments/u1/a1.webp', name: 'print.webp', type: 'image/webp', size: 90000 }]
};

const collaborators = [
    { id: 'u-pedro', name: 'Pedro Souza', role: 'Apoio' },
    { id: 'u-lucas', name: 'Lucas', role: 'Operacional' }
];
const manager = { id: 'u-rafael', uid: 'u-rafael', name: 'Rafael', role: 'Gestor' };

describe('Editar: o formulário abre preenchido (bug do formulário em branco)', () => {
    it('buildInitialFormState traz tudo o que está salvo no chamado', () => {
        const f = buildInitialFormState(savedReport, manager);
        expect(f).toMatchObject({
            title: 'Falha na OLT central',
            description: 'Clientes da região Sul sem conexão desde as 10h.',
            type: 'error_analysis',
            priority: 'Alta',
            dueDate: '2026-12-10',
            assigneeId: 'u-pedro',
            affectedClient: 'Sim',
            clientName: 'Maria de Souza Lima',
            howAffected: 'Sem internet por 40 minutos',
            needsProtocol: 'Sim',
            analysisProtocol: '#984321'
        });
        expect(f.watchers).toHaveLength(1);
        expect(f.attachments).toHaveLength(1);
    });

    it('chamado novo começa vazio, com prazo de hoje no fuso local', () => {
        const today = new Date(2026, 11, 3, 22, 30); // 3/12 às 22h30: toISOString diria dia 4
        const f = buildInitialFormState(null, { department: 'Suporte' }, toLocalISODate(today));
        expect(f.title).toBe('');
        expect(f.description).toBe('');
        expect(f.dueDate).toBe('2026-12-03');
        expect(f.affectedClient).toBe('');
        expect(f.needsProtocol).toBe('');
        expect(f.attachments).toEqual([]);
    });

    it('a chave muda de um chamado para outro, e o modal recém-aberto nasce preenchido', () => {
        expect(taskFormKey(null)).toBe('new');
        expect(taskFormKey(savedReport)).toBe('edit-rep12345-abcdef');
        expect(taskFormKey(savedReport)).not.toBe(taskFormKey({ ...savedReport, id: 'outro' }));

        const html = renderToString(
            <TaskFormModal isOpen onClose={() => {}} onSave={() => {}} editingReport={savedReport} user={manager} collaborators={collaborators} />
        );
        expect(html).toContain('Editar solicitação');
        expect(html).toContain('REP12345');
        expect(html).toContain('value="Falha na OLT central"');
        expect(html).toContain('Clientes da região Sul sem conexão desde as 10h.');
        expect(html).toContain('value="Maria de Souza Lima"');
        expect(html).toContain('value="#984321"');
        expect(html).toContain('value="2026-12-10"');
        expect(html).toContain('Salvar alterações');
    });

    it('fechado não renderiza nada e novo aparece vazio', () => {
        expect(renderToString(<TaskFormModal isOpen={false} editingReport={savedReport} />)).toBe('');
        const html = renderToString(<TaskFormModal isOpen onClose={() => {}} onSave={() => {}} user={manager} collaborators={collaborators} />);
        expect(html).toContain('Nova solicitação');
        expect(html).toContain('Criar solicitação');
        expect(html).not.toContain('Falha na OLT central');
    });

    it('mostra o campo de anexos e o botão de formatar com IA', () => {
        const html = renderToString(<TaskFormModal isOpen onClose={() => {}} onSave={() => {}} user={manager} collaborators={collaborators} />);
        expect(html).toContain('Formatar com IA');
        expect(html).toContain('Cole um print');
        expect(html).toContain('Escolher arquivo');
    });

    it('um chamado salvo mostra as miniaturas no formulário de edição', () => {
        const html = renderToString(<TaskFormModal isOpen onClose={() => {}} onSave={() => {}} editingReport={savedReport} user={manager} collaborators={collaborators} />);
        expect(html).toContain('print.webp');
        expect(html).toContain('Remover print.webp');
    });
});

describe('validateTaskForm', () => {
    const empty = buildInitialFormState(null, null, '2026-12-03');

    it('chamado novo vazio acusa os campos obrigatórios', () => {
        const e = validateTaskForm(empty, { canAssign: true });
        expect(Object.keys(e)).toEqual(expect.arrayContaining(['title', 'description', 'assignee', 'needsProtocol', 'affectedClient']));
    });

    it('chamado salvo passa sem erros', () => {
        expect(validateTaskForm(buildInitialFormState(savedReport, manager), { canAssign: true })).toEqual({});
    });

    it('impacto no cliente exige nome e descrição do impacto', () => {
        const f = { ...buildInitialFormState(savedReport, manager), clientName: '', howAffected: '' };
        const e = validateTaskForm(f, { canAssign: true });
        expect(e.howAffected).toBeTruthy();
    });

    it('sem permissão de atribuir, o responsável não é obrigatório', () => {
        const f = { ...buildInitialFormState(savedReport, manager), assigneeId: '' };
        expect(validateTaskForm(f, { canAssign: false }).assignee).toBeUndefined();
        expect(validateTaskForm(f, { canAssign: true }).assignee).toBeTruthy();
    });
});

describe('buildTaskPayload', () => {
    it('mantém os campos antigos e leva os anexos', () => {
        const form = buildInitialFormState(savedReport, manager);
        const payload = buildTaskPayload(form, { collaborators, user: manager, editingReport: savedReport });
        expect(payload).toMatchObject({
            title: 'Falha na OLT central', category: 'error_analysis', priority: 'Alta', due_date: '2026-12-10',
            assignedToId: 'u-pedro', assignedToName: 'Pedro Souza', watcherIds: ['u-lucas'],
            affectedClient: 'Sim', clientName: 'Maria de Souza Lima', analysisProtocol: '#984321'
        });
        expect(payload.attachments).toHaveLength(1);
        expect(payload.metadata.category).toBe('error_analysis');
    });

    it('Não ao impacto/protocolo limpa os campos dependentes', () => {
        const form = { ...buildInitialFormState(savedReport, manager), affectedClient: 'Não', needsProtocol: 'Não' };
        const payload = buildTaskPayload(form, { collaborators, user: manager, editingReport: savedReport });
        expect(payload).toMatchObject({ howAffected: '', clientName: '', analysisProtocol: '' });
    });

    it('remover todos os anexos grava lista vazia (e não mantém os antigos)', () => {
        const form = { ...buildInitialFormState(savedReport, manager), attachments: [] };
        expect(buildTaskPayload(form, { collaborators, user: manager, editingReport: savedReport }).attachments).toEqual([]);
    });
});

describe('isFormDirty', () => {
    it('só acusa alteração quando algo mudou de verdade', () => {
        const initial = buildInitialFormState(savedReport, manager);
        expect(isFormDirty({ ...initial }, initial)).toBe(false);
        expect(isFormDirty({ ...initial, title: '  Falha na OLT central  ' }, initial)).toBe(false);
        expect(isFormDirty({ ...initial, title: 'Outro título' }, initial)).toBe(true);
        expect(isFormDirty({ ...initial, attachments: [] }, initial)).toBe(true);
    });
});

describe('datas locais', () => {
    it('toLocalISODate e addDaysISO usam o dia do navegador', () => {
        expect(toLocalISODate(new Date(2026, 11, 3, 23, 59))).toBe('2026-12-03');
        expect(addDaysISO(2, new Date(2026, 11, 30))).toBe('2027-01-01');
    });
});

describe('AttachmentGallery', () => {
    const safe = { id: 'a1', url: 'https://abc123.supabase.co/storage/v1/object/public/painel-anexos/report-attachments/u1/a1.webp', name: 'print.webp', type: 'image/webp' };
    const pdf = { id: 'a2', url: 'https://abc123.supabase.co/storage/v1/object/public/painel-anexos/report-attachments/u1/a2.pdf', name: 'laudo.pdf', type: 'application/pdf', size: 204800 };
    const unsafe = { id: 'a3', url: 'https://evil.example.com/p.png', name: 'rastreio.png', type: 'image/png' };

    it('mostra miniatura clicável das imagens e link para PDF', () => {
        const html = renderToString(<AttachmentGallery attachments={[safe, pdf]} title="Anexos" />);
        expect(html).toContain('Ampliar print.webp');
        expect(html).toContain('loading="lazy"');
        expect(html).toContain('laudo.pdf');
        expect(html).toContain('rel="noopener noreferrer"');
        expect(html).toContain('(<!-- -->2<!-- -->)');
    });

    it('ignora anexos que não vêm do Storage do projeto', () => {
        const html = renderToString(<AttachmentGallery attachments={[safe, unsafe]} />);
        expect(html).not.toContain('evil.example.com');
        expect(html).not.toContain('rastreio.png');
    });

    it('sem anexos válidos não renderiza nada; botão de remover só com onRemove', () => {
        expect(renderToString(<AttachmentGallery attachments={[]} />)).toBe('');
        expect(renderToString(<AttachmentGallery attachments={[unsafe]} />)).toBe('');
        expect(renderToString(<AttachmentGallery attachments={[safe]} />)).not.toContain('Remover');
        expect(renderToString(<AttachmentGallery attachments={[safe]} onRemove={() => {}} />)).toContain('Remover print.webp');
    });
});

describe('CollapsibleContent', () => {
    it('só recolhe textos longos', () => {
        expect(isLongContent('curto')).toBe(false);
        expect(isLongContent('a'.repeat(901))).toBe(true);
        expect(isLongContent(Array(20).fill('linha').join('\n'))).toBe(true);
    });

    it('texto longo vem recolhido com botão; curto vem inteiro sem botão', () => {
        const long = renderToString(<CollapsibleContent text={'x'.repeat(1000)}><p>conteúdo</p></CollapsibleContent>);
        expect(long).toContain('Ver descrição completa');
        expect(long).toContain('max-h-80');
        const short = renderToString(<CollapsibleContent text="oi"><p>conteúdo</p></CollapsibleContent>);
        expect(short).not.toContain('Ver descrição completa');
        expect(short).not.toContain('max-h-80');
    });
});
