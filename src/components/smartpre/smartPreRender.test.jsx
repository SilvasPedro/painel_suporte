import React from 'react';
import { describe, it, expect, vi } from 'vitest';

vi.mock('../../services/firebase', () => ({ db: {} }));
vi.mock('../../services/easyAuthService', () => ({ getEasyAuthInfo: vi.fn(), revealEasyAuthPassword: vi.fn(), saveEasyAuthCredentials: vi.fn() }));
vi.mock('../../context/NotificationContext', () => ({ useNotification: () => ({ showToast: vi.fn() }) }));
import { renderToString } from 'react-dom/server';
import SmartPreDashboard from './SmartPreDashboard';
import SmartPreFormModal from './SmartPreFormModal';
import PillSelect from './PillSelect';
import SmartPreProtocols from './SmartPreProtocols';
import SmartPreDetailModal from './SmartPreDetailModal';
import EasyAuthShortcut from './EasyAuthShortcut';

const clients = [
    {
        id: '1', clientName: 'Ana Souza', installedAt: '2026-11-01', comments: [],
        protocols: [{ id: 'p1', protocol: '2611.001', openedAt: '2026-11-03', classification: 'slow', status: 'open' }]
    },
    { id: '2', clientName: 'Bruno', installedAt: '2026-11-02', protocols: [], comments: [] }
];

describe('telas do Smart Pre (renderização)', () => {
    it('dashboard mostra os indicadores principais e a fila de protocolos em aberto', () => {
        const html = renderToString(<SmartPreDashboard clients={clients} allClients={clients} onOpenClient={() => {}} />);
        expect(html).toContain('Saúde do serviço');
        expect(html).toContain('Clientes na base');
        expect(html).toContain('Tempo médio até o contato');
        expect(html).toContain('Protocolos finalizados');
        expect(html).toContain('Em tratativa agora');
        expect(html).toContain('Ana Souza');
        expect(html).toContain('#2611.001');
    });

    it('dashboard sem clientes mostra o estado vazio', () => {
        const html = renderToString(<SmartPreDashboard clients={[]} allClients={[]} onOpenClient={() => {}} />);
        expect(html).toContain('Nenhum cliente no período');
    });

    it('cadastro do cliente não pergunta sobre contato', () => {
        const novo = renderToString(<SmartPreFormModal isOpen onClose={() => {}} client={null} onSave={() => {}} saving={false} />);
        expect(novo).toContain('Novo cliente Smart Pre');
        ['Nome do cliente', 'Código da conexão', 'Código do contrato', 'Username (PPPoE)', 'Data de adesão', 'Celular', 'E-mail', 'Cidade', 'Bairro', 'Complemento']
            .forEach(label => expect(novo).toContain(label));
        expect(novo).toContain('(00) 00000-0000');
        expect(novo).not.toContain('entrou em contato');
        const edicao = renderToString(<SmartPreFormModal isOpen onClose={() => {}} client={clients[0]} onSave={() => {}} saving={false} />);
        expect(edicao).toContain('Editar cliente Smart Pre');
        expect(edicao).toContain('Ana Souza');
    });

    const detailProps = {
        onClose: () => {}, onEdit: () => {}, onDelete: () => {}, onSaveProtocol: async () => true,
        onDeleteProtocol: async () => true, onSubmitComment: async () => true, authorName: 'Maria'
    };

    it('detalhe lista protocolos, relatos e permite abrir novo protocolo para quem edita', () => {
        const client = { ...clients[0], comments: [{ id: 'c', authorName: 'Maria', authorRole: 'Apoio', content: 'Cliente ligou', createdAt: '2026-11-04T10:00:00.000Z' }] };
        const html = renderToString(<SmartPreDetailModal client={client} canEdit {...detailProps} />);
        expect(html).toContain('Protocolos de atendimento');
        expect(html).toContain('#2611.001');
        expect(html).toContain('Em aberto');
        expect(html).toContain('Novo protocolo');
        expect(html).toContain('Cliente ligou');
        expect(html).toContain('Registre um relato');
    });

    it('detalhe de cliente sem atendimento orienta a registrar o primeiro protocolo', () => {
        const html = renderToString(<SmartPreDetailModal client={clients[1]} canEdit {...detailProps} />);
        expect(html).toContain('Nenhum atendimento registrado');
        expect(html).toContain('Ainda não entrou em contato');
    });

    it('atalho do EasyAuth abre o portal em nova aba e mantém as credenciais recolhidas', () => {
        const html = renderToString(<EasyAuthShortcut canConfigure={false} />);
        expect(html).toContain('href="https://app.easyauth.net/signin"');
        expect(html).toContain('target="_blank"');
        expect(html).toContain('rel="noopener noreferrer"');
        expect(html).toContain('alt="EasyAuth"');
        expect(html).toContain('Ver credenciais');
        expect(html).not.toContain('Copiar senha'); // painel fechado: nada de senha na tela
    });

    it('detalhe com muitos atendimentos recolhe a lista e oferece editar/excluir relato', () => {
        const many = {
            ...clients[0],
            protocols: Array.from({ length: 7 }, (_, i) => ({ id: `p${i}`, protocol: `26${i}`, openedAt: '2026-11-03', classification: 'slow', status: i % 2 ? 'closed' : 'open', closedAt: '2026-11-04', resolutionType: 'remote' })),
            comments: Array.from({ length: 12 }, (_, i) => ({ id: `c${i}`, authorName: 'Maria', content: `Relato ${i}`, createdAt: `2026-11-${String(i + 1).padStart(2, '0')}T10:00:00.000Z` }))
        };
        const html = renderToString(<SmartPreDetailModal client={many} canEdit {...detailProps} />);
        const text = html.replace(/<!-- -->/g, '');
        expect(text).toContain('Mostrar todos os protocolos (3 a mais)');
        expect(text).toContain('Mostrar mais relatos (7 restantes)');
        expect(html).toContain('Buscar nos relatos');
        expect(html).toContain('Editar relato');
        expect(html).toContain('Excluir relato');
        expect(html).toContain('Relato 11');
        expect(html).not.toContain('Relato 0<');
        const readOnly = renderToString(<SmartPreDetailModal client={many} canEdit={false} {...detailProps} />);
        expect(readOnly).not.toContain('Editar relato');
        expect(readOnly).not.toContain('Excluir relato');
    });

    it('quem só consulta não vê botões nem campos de edição', () => {
        const html = renderToString(<SmartPreDetailModal client={clients[0]} canEdit={false} {...detailProps} />);
        expect(html).toContain('somente de leitura');
        expect(html).not.toContain('Novo protocolo');
        expect(html).not.toContain('Registre um relato');
        expect(html).not.toContain('Editar protocolo');
    });

    it('seletor de classificação usa mini pílulas e mostra a opção escolhida', () => {
        const options = [{ id: 'a', label: 'Alfa' }, { id: 'feedback', label: 'Feedback' }];
        const closed = renderToString(<PillSelect value="feedback" onChange={() => {}} options={options} placeholder="Selecione" />);
        expect(closed).toContain('Feedback');
        expect(closed).toContain('rounded-2xl');
        expect(closed).not.toContain('role="option"'); // lista só aparece ao abrir
        expect(renderToString(<PillSelect value="" onChange={() => {}} options={options} placeholder="Selecione" />)).toContain('Selecione');
    });

    it('aba Atendimentos consolida os protocolos de todos os clientes com contadores', () => {
        const html = renderToString(<SmartPreProtocols clients={clients} onOpenClient={() => {}} />);
        expect(html).toContain('Total de atendimentos');
        expect(html).toContain('Em aberto');
        expect(html).toContain('Finalizados');
        expect(html).toContain('#2611.001');
        expect(html).toContain('Ana Souza');
        expect(renderToString(<SmartPreProtocols clients={[]} onOpenClient={() => {}} />)).toContain('Nenhum atendimento registrado');
    });
});
