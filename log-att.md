# Log de Atualizações — Hubdesk (Registro de Modificações de Arquivos)

Este arquivo é um registro contínuo e mandatório de todas as adições, alterações e deleções de arquivos realizadas no projeto Hubdesk.

---

## [03/12/2026] — Versão v4.32.0 (Anexos, formulário refeito e Formatar com IA)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.31.0` para `4.32.0`. |
| **Criado** | `api/attachment.js` / `api/_lib/attachmentStorage.js` | Rota que confere o login Firebase e entrega o envio assinado do Supabase Storage (bucket `painel-anexos`: própria pasta, 10 MB, imagem ou PDF). Substitui o Firebase Storage, que exigia o plano Blaze. |
| **Alterado** | `src/services/firebase.js` | Exporta `storage`. |
| **Criado** | `src/utils/imageCompress.js` / `.test.js` | Compactação de imagem no navegador e testes. |
| **Criado** | `src/services/attachments.js` / `.test.js` | Envio, remoção e validação de anexos; só endereços do bucket de anexos do projeto. |
| **Criado** | `src/components/reports/attachments/AttachmentGallery.jsx` / `ImageLightbox.jsx` | Miniaturas e tela cheia. |
| **Criado** | `src/components/reports/form/` (`formConfig.js`, `MarkdownEditor.jsx`, `AttachmentField.jsx`, `FormatMarkdownButton.jsx`, `taskForm.test.jsx`) | Estado, validação e payload do formulário; editor; campo de anexos; botão de IA; testes. |
| **Alterado** | `src/components/reports/TaskFormModal.jsx` | Reescrito: corpo recriado a cada chamado (corrige Editar em branco), duas colunas, aviso de descarte. |
| **Alterado** | `src/pages/Reports.jsx` | `handleSaveRequest` devolve sucesso ou falha. |
| **Alterado** | `ReportDetailModal.jsx`, `TicketDrawer.jsx`, `detail/Composer.jsx` (`src/components/reports`) | Anexos, descrição recolhida e botão de formatar nos comentários. |
| **Criado** | `src/components/reports/detail/CollapsibleContent.jsx` / `contentLength.js` | Conteúdo longo recolhido. |
| **Criado** | `api/format-markdown.js` / `api/_lib/markdownFormat.js` / `.test.js` | Rota e regras do formatador (Claude Haiku). |
| **Alterado** | `api/_lib/aiGuard.js` / `aiModels.js` e testes | `requireStaff`, `bucket`, `perMinute`; `models` e `remember`. |
| **Alterado** | `server.ts` / `vercel.json` / `.env.example` | Registro da rota e variável opcional `ANTHROPIC_FORMAT_MODEL`. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |


## [03/12/2026] — Versão v4.31.0 (Central de Links em Meu Espaço e ordem dos grupos)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.30.1` para `4.31.0`. |
| **Alterado** | `src/pages/AdminDashboard.jsx` | Seção "Início" removida; "Central de Links" é o primeiro item de Meu Espaço. |
| **Alterado** | `src/utils/menuLayout.js` / `.test.js` | Fixação passa a ser Meu Espaço no topo e Central de Links como primeiro item; teste de layout antigo. |
| **Alterado** | `src/utils/homeLinks.js` / `.test.js` | Novo `moveCategory` e testes da ordem dos grupos. |
| **Alterado** | `src/components/settings/HomeLinksTab.jsx` | Setas para mudar a ordem das categorias e textos. |
| **Alterado** | `src/pages/ThirdPartyAudits.jsx` | Nova classificação "Serviços Adicionais" em Processo Realizado. |
| **Alterado** | `src/pages/Home.jsx` / `src/services/rbac.js` | Textos e nome do módulo "Central de Links". |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |


## [01/12/2026] — Versão v4.30.1 (Férias de 15 dias exigem o outro mês)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.30.0` para `4.30.1`. |
| **Alterado** | `src/pages/VacationSchedule.jsx` | Campo obrigatório do outro mês com 15 dias; salvar e excluir tratam o par. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |


## [01/12/2026] — Versão v4.30.0 (Leitores da Qualidade fora das listas e férias por mês)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.29.3` para `4.30.0`. |
| **Alterado** | `src/services/rbac.js` | Novo `isViewerOnly` (nível Qualidade). |
| **Alterado** | `src/pages/CollaboratorsHub.jsx` | Filtro "Somente Leitores", contador e métricas sem leitores. |
| **Alterado** | `WeeklyMetrics`, `MonthlyEvaluations`, `DailySchedule`, `SundaySchedule`, `DayOffSchedule`, `OperationalSchedules`, `Rankings`, `OrgChart`, `Reports`, `Agenda`, `Audits` (`src/pages`) | Leitores removidos das listas de colaboradores. |
| **Alterado** | `src/utils/vacationSchedule.js` / `.test.js` | Lançamento por mês e duração (15/30), helpers e teste. |
| **Alterado** | `src/pages/VacationSchedule.jsx` / `MyDashboard.jsx` | Formulário, lista, CSV e cartão com mês e dias. |
| **Alterado** | `version.md` / `log-att.md` | Registro da versão. |


## [01/12/2026] — Versão v4.29.3 (Busca de links, edição ao topo e menus recolhidos persistentes)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.29.2` para `4.29.3`. |
| **Alterado** | `src/components/settings/HomeLinksTab.jsx` | Busca nos links, rolagem ao topo e foco no nome ao editar. |
| **Alterado** | `src/utils/menuLayout.js` / `menuLayout.test.js` | Leitura e gravação das seções recolhidas e testes. |
| **Alterado** | `src/pages/AdminDashboard.jsx` | Seções abertas por padrão (inclui Home) e estado recolhido salvo no localStorage. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [01/12/2026] — Versão v4.29.2 (Correção: botão flutuante bloqueava cliques)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.29.1` para `4.29.2`. |
| **Alterado** | `src/components/floating/FloatingHub.jsx` | Contêiner das bolinhas com `pointer-events-none`. |
| **Alterado** | `src/components/floating/floating.test.jsx` | Teste do contêiner sem interceptar cliques. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [01/12/2026] — Versão v4.29.1 (Home fixada no topo)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.29.0` para `4.29.1`. |
| **Alterado** | `src/utils/menuLayout.js` / `menuLayout.test.js` | `pinDraft`: Início e Home sempre no topo, inclusive nas ações de mover; testes. |
| **Alterado** | `src/components/MenuCustomizerModal.jsx` | Setas e troca de seção desabilitadas para a Home. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [01/12/2026] — Versão v4.29.0 (Home: central de links do setor)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.28.0` para `4.29.0`. |
| **Criado** | `src/utils/homeLinks.js` / `homeLinks.test.js` | Normalização, URL segura (http/https), ícones, agrupamento por categoria e testes. |
| **Criado** | `src/services/homeLinks.js` | Leitura e gravação em `system_settings/home_links`. |
| **Criado** | `src/pages/Home.jsx` | Tela Home com boas-vindas, busca, filtro e cartões por categoria. |
| **Criado** | `src/components/home/LinkIcon.jsx` | Ícone do link (favicon, imagem ou ícone da lista). |
| **Criado** | `src/components/settings/HomeLinksTab.jsx` | Aba de gestão de categorias e links. |
| **Alterado** | `src/pages/Settings.jsx` | Aba "Central de Links". |
| **Alterado** | `src/pages/AdminDashboard.jsx` | Seção Início > Home, rota padrão `home`. |
| **Alterado** | `src/services/rbac.js` | Módulo `home` e permissões padrão. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [28/11/2026] — Versão v4.28.0 (Efeito 3D ou Flat)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.27.0` para `4.28.0`. |
| **Criado** | `src/utils/depthMode.js` / `depthMode.test.js` | Preferência 3d/flat (leitura, normalização, atributo no html) e testes. |
| **Criado** | `src/components/DepthSelector.jsx` | Alternador 3D | Flat. |
| **Alterado** | `src/context/ThemeContext.jsx` / `src/main.jsx` | Estado `depth`, persistência e aplicação antecipada. |
| **Alterado** | `src/index.css` | Bloco `html[data-depth="flat"]` com o visual flat. |
| **Alterado** | `src/components/ThemeSelector.jsx` / `ui/CommandPalette.jsx` | Sem rotação 3D no flat; ação de alternar na busca. |
| **Alterado** | `src/pages/AdminDashboard.jsx` / `CollaboratorDashboard.jsx` | Seletor nos cabeçalhos. |
| **Alterado** | `audits/DonutChart.jsx` / `dashboard/KpiHeroCard.jsx` / `floating/FloatingHub.jsx` / `pages/ThirdPartyAudits.jsx` | Marcadores `depth-*` nos efeitos inline. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [28/11/2026] — Versão v4.27.0 (Solicitações: protocolo/ID e nome do cliente)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.26.0` para `4.27.0`. |
| **Alterado** | `src/types/request.types.js` / `request.types.test.js` | `validateProtocolAndClient` e testes. |
| **Alterado** | `src/components/reports/TaskFormModal.jsx` | Pergunta de protocolo/ID e campo de nome completo do cliente. |
| **Alterado** | `src/components/reports/ReportDetailModal.jsx` | Exibe protocolo/ID e nome do cliente no detalhe e no resumo copiado. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [28/11/2026] — Versão v4.26.0 (Análise QA: bloqueio de protocolo duplicado)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.25.0` para `4.26.0`. |
| **Criado** | `src/utils/auditProtocol.js` / `auditProtocol.test.js` | Normalização do protocolo e busca de auditoria duplicada, com testes. |
| **Alterado** | `src/components/audits/AuditFormModal.jsx` | Aviso de protocolo já auditado e salvamento bloqueado. |
| **Alterado** | `src/pages/Audits.jsx` | Passa as auditorias ao modal e repete a checagem ao salvar. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [26/11/2026] — Versão v4.25.0 (Atlas Bot: nome, avatar e prompt de coletor de dados)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.24.2` para `4.25.0`. |
| **Criado** | `src/utils/atlasBot.js` | Nome, título, paleta e geometria da marca do Hubdesk. |
| **Criado** | `src/components/floating/AtlasAvatar.jsx` / `AtlasAvatar.test.jsx` | Avatar do Atlas Bot em SVG e testes. |
| **Criado** | `scripts/generate-atlas-svg.mjs` / `public/atlas-bot.svg` | Gera a imagem do personagem a partir do componente. |
| **Alterado** | `api/_lib/aiPrompts.js` / `api/_lib/aiErrors.test.js` | Prompt de agente coletor de dados, `AI_AGENT_NAME` e testes. |
| **Alterado** | `api/_lib/aiGuard.js` / `src/services/apiAuth.js` | Mensagem 403 com o nome Atlas Bot. |
| **Alterado** | `src/components/floating/ChatPanel.jsx` / `FloatingHub.jsx` | Avatar, nome, título, bolinha do botão e textos. |
| **Alterado** | `src/utils/floatingHub.js` / `floatingHub.test.js` / `floating.test.jsx` | Nome do agente, sugestões objetivas e testes. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [26/11/2026] — Versão v4.24.2 (Chat: selo Claude, redimensionar e janela flutuante)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.24.1` para `4.24.2`. |
| **Criado** | `src/components/floating/ClaudeBadge.jsx` | Logo da Claude em SVG e selo "Powered by Claude AI". |
| **Criado** | `src/utils/chatLayout.js` / `src/utils/chatLayout.test.js` | Limites, arrasto, teclado e armazenamento do tamanho do chat, com testes. |
| **Criado** | `src/utils/chatPip.js` / `src/utils/chatPip.test.js` | Janela flutuante: suporte, cópia de estilos, tema e abertura, com testes. |
| **Alterado** | `src/components/floating/ChatPanel.jsx` | Selo, alça de redimensionar, botão e portal da janela flutuante. |
| **Alterado** | `src/components/floating/FloatingHub.jsx` | Passa `onRestore` ao chat. |
| **Alterado** | `src/components/floating/floating.test.jsx` | Testes do selo, do botão e da alça. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [26/11/2026] — Versão v4.24.1 (Correção da conexão com o banco no assistente e no cron)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.24.0` para `4.24.1`. |
| **Alterado** | `api/_lib/adminDb.js` | API modular do `firebase-admin` v14; novo `getAgendaDb`. |
| **Criado** | `api/_lib/adminDb.test.js` | Teste com o SDK real (sem rede). |
| **Alterado** | `api/cron-agenda-reminders.js` | Usa `getAgendaDb` em vez do `admin.apps` antigo. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [26/11/2026] — Versão v4.24.0 (Chat com Claude e leitura de todo o banco)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.23.1` para `4.24.0`; `@google/genai` removido e `@anthropic-ai/sdk` adicionado. |
| **Criado** | `api/_lib/adminDb.js` | Conexão de leitura com o Firestore (`FIREBASE_AI_SERVICE_ACCOUNT` ou `FIREBASE_SERVICE_ACCOUNT`). |
| **Criado** | `api/_lib/dbTools.js` / `api/_lib/dbTools.test.js` | Ferramentas de leitura (`listar_colecoes`, `ler_documento`, `consultar_colecao`, `agregar`), ocultação de segredos e testes. |
| **Criado** | `api/_lib/aiClient.js` / `api/_lib/aiClient.test.js` | Cliente do Claude, montagem das mensagens e laço de ferramentas com limite de rodadas e tempo. |
| **Alterado** | `api/chat.js` / `api/insights.js` | Trocam o Gemini pelo Claude; o chat usa as ferramentas do banco e devolve `consultas`. |
| **Alterado** | `api/_lib/aiErrors.js` / `api/_lib/aiErrors.test.js` | Erros da Anthropic (`classifyAiError`), chave `sk-ant-` e motivo de resposta vazia. |
| **Alterado** | `api/_lib/aiModels.js` / `api/_lib/aiModels.test.js` | Modelos `claude-sonnet-5-5` e `claude-haiku-5-5`, `ANTHROPIC_MODEL` e salto por 404. |
| **Alterado** | `api/_lib/aiPrompts.js` | Prompt com acesso ao banco, relatórios completos e regras de segurança. |
| **Alterado** | `src/components/floating/ChatPanel.jsx` / `src/utils/floatingHub.js` / `src/components/floating/floating.test.jsx` / `src/services/apiAuth.test.js` | Textos novos, sugestões de relatório e rodapé "Consultou". |
| **Alterado** | `vercel.json` | `maxDuration` de 60 s para as rotas de IA. |
| **Alterado** | `.env.example` / `metadata.json` | Variáveis do Claude e do acesso ao banco; capacidade do Gemini removida. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [25/11/2026] — Versão v4.23.1 (Smart Pre: editar/excluir relato e detalhe do cliente)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.23.0` para `4.23.1`. |
| **Criado** | `src/components/smartpre/SmartPreComments.jsx` | Relatos com editar, excluir (confirmação), busca, paginação e texto longo recolhido. |
| **Alterado** | `src/components/smartpre/SmartPreDetailModal.jsx` | Usa o novo componente; protocolos com filtro e "Mostrar todos"; resumo fixo. |
| **Alterado** | `src/pages/SmartPre.jsx` | `handleEditComment` e `handleDeleteComment` regravam a lista de relatos. |
| **Alterado** | `src/utils/smartPre.js` / `src/utils/smartPre.test.js` / `src/components/smartpre/smartPreRender.test.jsx` | `editComment`, `removeComment`, `filterComments` e testes. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [25/11/2026] — Versão v4.23.0 (Lembretes de eventos da Agenda por DM)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.22.0` para `4.23.0`. |
| **Alterado** | `src/pages/Agenda.jsx` / `src/utils/agenda.js` / `src/utils/agenda.test.js` | Campo `remind` no evento (caixa de lembretes) e `remindersSent` zerado ao reagendar. |
| **Criado** | `api/_lib/agendaReminders.js` / `api/_lib/agendaReminders.test.js` | Regras e envio dos lembretes (15 min antes e no horário de início) e testes. |
| **Criado** | `api/cron-agenda-reminders.js` | Função chamada pelo agendador, protegida por `CRON_SECRET`. |
| **Alterado** | `api/_lib/dm.js` / `src/services/discordDm.js` | Texto da DM `agenda_reminder` e novo item em Configurações > Notificações. |
| **Alterado** | `.env.example` | `CRON_SECRET` e `FIREBASE_SERVICE_ACCOUNT`. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [23/11/2026] — Versão v4.22.0 (Níveis de acesso, tour de Qualidade e menu compacto)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.21.2` para `4.22.0`. |
| **Alterado** | `src/services/rbac.js` / `src/context/PermissionsContext.jsx` / `src/context/AuthContext.jsx` | Cinco níveis de acesso (`accessLevel`), `isReadOnlyLevel` para a Qualidade e `canManageTeam` só para o Supervisor. |
| **Alterado** | `src/pages/CollaboratorsHub.jsx` / `src/components/collaborators/*` | Cargo livre e nível de acesso em cartões, com travas do próprio nível e do último Supervisor. |
| **Alterado** | `src/pages/Reports.jsx` / `src/pages/OrgChart.jsx` / `src/pages/MyProfile.jsx` / `src/services/adminAuth.js` | Deixam de conceder acesso pelo texto do cargo; Qualidade só lê. |
| **Alterado** | `firestore.rules` | Helpers por `accessLevel` com fallback pelo cargo; Líder e Qualidade com escrita restrita. |
| **Criado** | `scripts/migrate-access-levels.mjs` | Migração do `accessLevel` preservando o acesso (simulação por padrão). |
| **Alterado** | `src/data/tourSteps.js` / `src/data/tourSteps.test.js` / `src/components/tour/ProductTour.jsx` | Tour da Qualidade (16 módulos, selo "Somente visualização") e testes. |
| **Alterado** | `src/pages/AdminDashboard.jsx` | "Mais opções" recolhido no rodapé do menu (Senha, Personalizar menu, Tour guiado) e topo mais baixo. |
| **Alterado** | `src/components/ThemeSelector.jsx` | Fundo translúcido, destaque deslizante e ícones com leve 3D na variante compacta. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [17/11/2026] — Versão v4.21.2 (Regras: marcar lido, 1:1 e cargo)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.21.1` para `4.21.2`. |
| **Alterado** | `firestore.rules` | `feedbacks` e `monthly_evaluations`: colaborador marca como lido com os 7 campos de leitura; cargo com `trim().lower()`. |
| **Alterado** | `src/pages/Agenda.jsx` | Mensagem de erro ao salvar distingue `permission-denied` dos demais erros. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [17/11/2026] — Versão v4.21.1 (Contatos obrigatórios no login)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.21.0` para `4.21.1`. |
| **Alterado** | `src/context/AuthContext.jsx` | Procura o cadastro também por `collaborators/{uid}` quando a busca por e-mail não acha; documento sem cargo achado só por uid vira Gestor. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [17/11/2026] — Versão v4.21.0 (Perfil personalizável, Agenda e cartões do Meu Desempenho)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.20.0` para `4.21.0`. |
| **Criado** | `src/utils/profileTheme.js` (+ teste) | Presets, patterns, normalização e estilos do tema do perfil. |
| **Criado** | `src/components/profile/ProfileThemeModal.jsx`, `ProfileThemeLayer.jsx` (+ teste) | Modal de personalização e camada de fundo. |
| **Alterado** | `src/pages/MyProfile.jsx`, `src/services/userProfile.js`, `src/index.css` | Botão Personalizar Perfil, tema aplicado à tela, gravação de `profileTheme`, estilo vidro. |
| **Criado** | `src/pages/Agenda.jsx`, `src/utils/agenda.js` (+ teste) | Tela e regras da Agenda. |
| **Alterado** | `src/pages/AdminDashboard.jsx`, `src/services/rbac.js`, `src/services/dataCache.js` | Menu, módulo `agenda` e limite de 300 eventos. |
| **Alterado** | `api/_lib/dm.js` / `dm.test.js`, `src/services/discordDm.js` | Evento `agenda_invite` e `sendAgendaInviteDm`. |
| **Alterado** | `firestore.rules` | Coleção `agenda_events`. |
| **Alterado** | `src/pages/MyDashboard.jsx`, `src/utils/vacationSchedule.js` | Cartões de Férias e Agenda; `myVacationSummary`. |
| **Alterado** | `firebase.json` | Destino `firestore` para o deploy das regras. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [17/11/2026] — Versão v4.20.0 (Feedbacks completos, contatos, Discord e Escala de Férias)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Versão `4.19.4` para `4.20.0`. |
| **Alterado** | `src/services/dataCache.js` | `limitCount` entra na chave do cache; exporta `getDefaultCollectionLimit`. |
| **Alterado** | `src/pages/DataManager.jsx` | Consulta por colaborador no servidor, aviso de lista truncada e "Carregar mais antigos". |
| **Alterado** | `src/components/collaborators/ReportDashboardModal.jsx` | Feedbacks: coleção geral + consulta por `colabId`, mesclados por id. |
| **Alterado** | `src/components/profile/MandatoryContactModal.jsx` | Exige e-mail de contato além de telefone e ramal. |
| **Alterado** | `src/pages/MyProfile.jsx` | ID do Discord somente leitura e botão de notificações do Bot na DM. |
| **Alterado** | `src/services/userProfile.js` | Grava `discordDmEnabled`; não regrava mais `discordUserId`. |
| **Alterado** | `src/components/collaborators/EditCollaboratorModal.jsx` | Campo de ID do Discord, editável só pela Gestão. |
| **Alterado** | `api/_lib/dm.js` / `dm.test.js`, `src/services/discordDm.js` / `.test.js` | Status `desativado` e novos textos, com testes. |
| **Alterado** | `firestore.rules` | `vacation_schedules` e `discordUserId` restritos à Gestão (`isManager()`). |
| **Criado** | `src/pages/VacationSchedule.jsx`, `src/utils/vacationSchedule.js` (+ teste) | Escala de Férias 2027. |
| **Alterado** | `src/pages/AdminDashboard.jsx`, `src/services/rbac.js` | Menu e permissões da Escala de Férias. |
| **Alterado/Criado** | `src/pages/DashboardOverview.jsx`, `src/components/dashboard/`, `src/utils/dashboardAnalytics.js` (+ teste), `SectorKPIs.jsx`, `DailyDemandLaunch.jsx`, `DailyDemandModal.jsx` | Dashboard analítico e demanda diária em modal. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [16/11/2026] — Versão v4.19.4 (Escala Diária, Barra Lateral e Atalho Analítica 3M)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.19.3` para `4.19.4`. |
| **Alterado** | `src/pages/OperationalSchedules.jsx` | Escalas diária e de plantão gravam só `id`, `name`, `shift` e `role` (sem `photoURL`), sem `merge`, para não passar de 1 MB por documento. |
| **Alterado** | `src/pages/AdminDashboard.jsx` | Removida a tag `v3.11` ao lado do título na barra lateral. |
| **Alterado** | `src/pages/SectorKPIs.jsx` | Botão de atalho para a Analítica 3M com a logo. |
| **Criado** | `.claude/launch.json` | Configuração do servidor de desenvolvimento para o painel de pré-visualização. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [14/11/2026] — Versão v4.19.3 (Modelo da IA Automático)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.19.2` para `4.19.3`. |
| **Criado** | `api/_lib/aiModels.js` / `aiModels.test.js` | Lista de modelos, `GEMINI_MODEL` opcional, salto por 404 e repetição sem `thinkingConfig`. |
| **Alterado** | `api/chat.js` / `api/insights.js` | Usam `generateWithFallback` em vez do modelo fixo. |
| **Alterado** | `api/_lib/aiErrors.js` | Mensagem de modelo indisponível orienta o uso de `GEMINI_MODEL`. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [14/11/2026] — Versão v4.19.2 (Conferência da Chave da IA)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.19.1` para `4.19.2`. |
| **Alterado** | `api/_lib/aiErrors.js` / `aiErrors.test.js` | `inspectApiKey` e tradução do erro de ByteString, com testes. |
| **Alterado** | `api/chat.js` / `api/insights.js` | Conferem a chave antes de criar o cliente do Gemini. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [14/11/2026] — Versão v4.19.1 (Erros da IA Explicados e Novos Prompts)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.19.0` para `4.19.1`. |
| **Criado** | `api/_lib/aiErrors.js` / `aiErrors.test.js` | Classificação das falhas do Gemini com mensagem, detalhe técnico seguro e HTTP adequado. |
| **Criado** | `api/_lib/aiPrompts.js` | Prompts do chat e dos insights (curtos, precisos e seguros). |
| **Alterado** | `api/chat.js` / `api/insights.js` | Usam os novos prompts e erros, limite de saída e resposta vazia tratada. |
| **Alterado** | `src/services/apiAuth.js` / `apiAuth.test.js` / `aiService.js` | `readAiError` para ler o erro das rotas de IA. |
| **Alterado** | `src/components/floating/ChatPanel.jsx` | Balão de erro com detalhe técnico e tentar novamente sem duplicar a pergunta. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [14/11/2026] — Versão v4.19.0 (Botão Flutuante e Novo Chat)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.18.0` para `4.19.0`. |
| **Criado** | `src/components/floating/FloatingHub.jsx` | Botão flutuante com as bolinhas Ramais e Chat IA. |
| **Alterado** | `src/components/floating/ChatPanel.jsx` (era `FloatingChat.jsx`) | Chat reformulado no estilo do projeto. |
| **Alterado** | `src/components/floating/ExtensionsPanel.jsx` (era `FloatingExtensions.jsx`) | Janela de ramais controlada pelo hub. |
| **Criado** | `src/utils/floatingHub.js` / `.test.js` | Permissão do chat, contexto compactado e histórico limitado. |
| **Criado** | `src/components/floating/floating.test.jsx` | Testes de renderização do hub, do chat e dos ramais. |
| **Alterado** | `src/App.jsx` | Passa a montar o `FloatingHub`. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [14/11/2026] — Versão v4.18.0 (Reforço de Segurança)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.17.0` para `4.18.0`. |
| **Criado** | `api/_lib/aiGuard.js` / `aiGuard.test.js` / `aiRoutes.test.js` | Login, perfil da gestão, limite de uso e validação dos corpos das rotas de IA. |
| **Alterado** | `api/chat.js` / `api/insights.js` | Exigem autorização e usam só `GEMINI_API_KEY`. |
| **Criado** | `src/services/apiAuth.js` | Cabeçalho de login e mensagens de erro das rotas de IA. |
| **Alterado** | `src/components/FloatingChat.jsx` / `src/services/aiService.js` | Enviam o login e tratam 401, 403, 413 e 429. |
| **Alterado** | `vercel.json` | Cabeçalhos de segurança. |
| **Alterado** | `.gitignore` / `.env` | `.env` fora do versionamento (arquivo mantido só localmente). |
| **Alterado** | `server.ts` | Limite de corpo de 2 MB. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [14/11/2026] — Versão v4.17.0 (DM de Comentários e Nova Tabela de Tarefas)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.16.1` para `4.17.0`. |
| **Alterado** | `api/_lib/dm.js` / `dm.test.js` | DM de comentário ao solicitante e ao responsável, com o texto (`cleanBlock`), e proteção contra reenvio de comentários antigos. |
| **Alterado** | `src/services/discordDm.js` / `discordDm.test.js` | Destinatários do comentário (solicitante e responsável, menos quem agiu) e textos dos avisos. |
| **Criado** | `src/utils/reportTable.js` / `.test.js` | Responsável, última alteração, tempo relativo, ordenação e filtro por responsável. |
| **Alterado** | `src/pages/Reports.jsx` | Colunas Responsável e Última alteração, ordenação, filtro por responsável, paginação, contador e acessibilidade. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [14/11/2026] — Versão v4.16.1 (Ordem da Linha do Tempo)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.16.0` para `4.16.1`. |
| **Alterado** | `src/components/reports/detail/ActivityFeed.jsx` | Seletor de ordem (Antigos / Recentes) com preferência salva. |
| **Alterado** | `src/utils/reportTimeline.js` / `.test.js` | `sortFeed` e constantes de ordem, com teste. |
| **Alterado** | `reportDetailRender.test.jsx` | Teste do seletor de ordem. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [14/11/2026] — Versão v4.16.0 (Novo Modal de Tarefas)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.15.0` para `4.16.0`. |
| **Alterado** | `src/components/reports/ReportDetailModal.jsx` | Reescrito em duas colunas, com correções de bugs e gravação via `arrayUnion`. |
| **Criado** | `src/components/reports/detail/*` | Badges, passo a passo, linha do tempo, campo de envio e barra lateral. |
| **Criado** | `src/utils/reportTimeline.js` / `.test.js` | Regras de eventos, linha do tempo, datas, tempo parado e validação. |
| **Criado** | `src/components/reports/reportDetailRender.test.jsx` | Testes de renderização do modal. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [11/11/2026] — Versão v4.15.0 (Aba Atendimentos no Smart Pre)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.14.1` para `4.15.0`. |
| **Criado** | `src/components/smartpre/SmartPreProtocols.jsx` | Consolidado de atendimentos com cartões, filtros e paginação. |
| **Alterado** | `src/pages/SmartPre.jsx` | Terceira aba "Atendimentos" com contador. |
| **Alterado** | `src/utils/smartPre.js` / `smartPre.test.js` | `flattenProtocols` e `matchesProtocolSearch` com testes. |
| **Alterado** | `smartPreRender.test.jsx` | Teste de renderização da aba. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [11/11/2026] — Versão v4.14.1 (Atendimentos Retroativos no Smart Pre)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.14.0` para `4.14.1`. |
| **Corrigido** | `src/utils/smartPre.js` | Removida a validação que impedia abertura anterior à adesão do cliente. |
| **Corrigido** | `src/components/smartpre/SmartPreDetailModal.jsx` | Campo de abertura sem data mínima. |
| **Alterado** | `src/utils/smartPre.test.js` | Teste cobre protocolos retroativos. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [11/11/2026] — Versão v4.14.0 (Classificação Feedback e Seletor em Pílulas)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.13.0` para `4.14.0`. |
| **Criado** | `src/components/smartpre/PillSelect.jsx` | Dropdown estilizado com mini pílulas. |
| **Alterado** | `src/components/smartpre/SmartPreDetailModal.jsx` | Seletor de classificação em pílulas e campo para "Outro". |
| **Alterado** | `src/utils/smartPre.js` / `smartPre.test.js` | Classificação Feedback, `classificationOther`, validação e rótulo. |
| **Alterado** | `SmartPreDashboard.jsx` / `smartPreRender.test.jsx` | Rótulo com o texto de "Outro" e teste do seletor. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [11/11/2026] — Versão v4.13.0 (Cadastro Completo no Smart Pre)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.12.0` para `4.13.0`. |
| **Alterado** | `src/components/smartpre/SmartPreFormModal.jsx` | Novos campos (conexão, contrato, PPPoE, e-mail, bairro, complemento) e celular com máscara. |
| **Alterado** | `src/utils/smartPre.js` / `smartPre.test.js` | `formatPhone`, validação de e-mail/celular, payload e busca ampliados. |
| **Alterado** | `SmartPreDetailModal.jsx` / `SmartPre.jsx` | Exibição dos novos dados. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [11/11/2026] — Versão v4.12.0 (Menu Reorganizado e Personalizável)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.11.2` para `4.12.0`. |
| **Criado** | `src/utils/menuLayout.js` / `menuLayout.test.js` | Regras puras de personalização do menu (ordem, nomes, posição dos itens) com testes. |
| **Criado** | `src/components/MenuCustomizerModal.jsx` / `.test.jsx` | Modal "Personalizar menu" e teste de renderização. |
| **Alterado** | `src/pages/AdminDashboard.jsx` | Menu padrão sem "Principal", nova seção "Equipe", persistência e botão de personalização. |
| **Alterado** | `src/data/tourSteps.js` | Seções de referência do tour atualizadas. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [11/11/2026] — Versão v4.11.2 (Smart Pre: Credenciais em Popover)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.11.1` para `4.11.2`. |
| **Alterado** | `src/components/smartpre/EasyAuthShortcut.jsx` | Painel de credenciais como popover absoluto, com fechamento por clique fora e Esc. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [11/11/2026] — Versão v4.11.1 (Smart Pre: Atalho EasyAuth)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.11.0` para `4.11.1`. |
| **Criado** | `src/components/smartpre/EasyAuthShortcut.jsx` | Botão do portal EasyAuth e painel "Ver credenciais" (senha oculta, copiar, cadastro pela gestão). |
| **Criado** | `src/assets/easyauth_logo.png` | Logo da EasyAuth usada no botão. |
| **Alterado** | `src/pages/SmartPre.jsx` | Atalho no cabeçalho da tela. |
| **Alterado** | `firestore.rules` | Regras da coleção `smart_pre_settings`. |
| **Alterado** | `src/components/smartpre/smartPreRender.test.jsx` | Teste do atalho. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [11/11/2026] — Versão v4.11.0 (Smart Pre: Protocolos de Atendimento)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.10.0` para `4.11.0`. |
| **Alterado** | `src/utils/smartPre.js` / `smartPre.test.js` | Modelo cliente + protocolos, situação derivada, validações, indicadores por protocolo e compatibilidade com a v4.10.0. |
| **Alterado** | `src/components/smartpre/SmartPreFormModal.jsx` | Cadastro simplificado (apenas dados da instalação). |
| **Alterado** | `src/components/smartpre/SmartPreDetailModal.jsx` | Protocolos de atendimento (abrir, editar, finalizar, excluir) e relatos. |
| **Alterado** | `src/components/smartpre/SmartPreDashboard.jsx` | Indicadores calculados pelos protocolos. |
| **Alterado** | `src/pages/SmartPre.jsx` | Gravação de protocolos, filtros por situação/encerramento/classificação e busca por protocolo. |
| **Alterado** | `src/components/smartpre/smartPreRender.test.jsx` | Testes de renderização atualizados. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [11/11/2026] — Versão v4.10.0 (Tela Smart Pre)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.9.0` para `4.10.0`. |
| **Criado** | `src/pages/SmartPre.jsx` | Tela principal: cabeçalho, abas Dashboard/Clientes, filtros e gravação no Firestore. |
| **Criado** | `src/components/smartpre/*` | Dashboard, formulário e detalhe com relatos, mais teste de renderização. |
| **Criado** | `src/utils/smartPre.js` / `smartPre.test.js` | Constantes e cálculos puros (taxa de contato, tempos, saúde do serviço) com testes. |
| **Alterado** | `src/services/rbac.js` | Módulo `smart_pre` e permissões padrão por cargo. |
| **Alterado** | `src/pages/AdminDashboard.jsx` / `src/data/tourSteps.js` | Item de menu, rota interna e passo do tour. |
| **Alterado** | `src/services/dataCache.js` | Limite e ordenação de `smart_pre_clients`. |
| **Alterado** | `firestore.rules` | Regras da coleção `smart_pre_clients`. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [10/11/2026] — Versão v4.9.0 (DM ao Solicitante em Tarefas & Relatórios)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.8.2` para `4.9.0`. |
| **Alterado** | `api/_lib/dm.js` / `api/_lib/dm.test.js` | Eventos `report_status` e `report_comment` com leitura do relatório no servidor e testes. |
| **Alterado** | `src/services/discordDm.js` / `discordDm.test.js` | `sendReportDm`, `DM_EVENT_META` e mensagens discretas, com testes. |
| **Alterado** | `src/services/notificationEvents.js` | Novos tipos de DM ativados por padrão. |
| **Alterado** | `src/components/settings/TeamWebhookSettings.jsx` | Toggles dos novos avisos de DM. |
| **Alterado** | `src/pages/Reports.jsx` / `src/components/reports/ReportDetailModal.jsx` | Disparo da DM ao mudar status ou comentar. |
| **Alterado** | `src/data/changelogData.js` / `version.md` / `log-att.md` | Registro da versão. |

---

## [10/11/2026] — Versão v4.8.2 (Aviso de DM Pulada por Configuração)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.8.1` para `4.8.2`. |
| **Alterado** | `src/services/discordDm.js` | Detecção de DM pulada por configuração com contagem de destinatários vinculados, aviso na tela e registro no console. |
| **Alterado** | `src/services/discordDm.test.js` | Novos testes das DMs puladas por configuração e dos textos exibidos. |
| **Alterado** | `src/data/changelogData.js` | `CURRENT_VERSION` para `v4.8.2` e nova entrada do changelog oficial. |
| **Alterado** | `version.md` / `log-att.md` | Notas de lançamento e registro desta atualização. |

---

## [10/11/2026] — Versão v4.8.1 (Diagnóstico do Bot do Discord)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.8.0` para `4.8.1`. |
| **Alterado** | `api/_lib/dm.js` | Limpeza e validação do formato do token, verificação do bot no Discord com cache e motivos nas respostas de erro. |
| **Alterado** | `api/notify-dm.js` | `GET` passa a devolver o estado detalhado do bot. |
| **Alterado** | `src/services/discordDm.js` | Estado detalhado do bot, textos de orientação e passo a passo para corrigir o token. |
| **Alterado** | `src/components/settings/TeamWebhookSettings.jsx` | Estado do bot por cor e texto, com a orientação de correção. |
| **Alterado** | `api/_lib/dm.test.js`, `src/services/discordDm.test.js` | Testes do token, do estado do bot e dos textos. |
| **Alterado** | `src/data/changelogData.js` | `CURRENT_VERSION` para `v4.8.1` e nova entrada do changelog oficial. |
| **Alterado** | `version.md` / `log-att.md` | Notas de lançamento e registro desta atualização. |

---

## [10/11/2026] — Versão v4.8.0 (Avisos por DM no Discord)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.7.2` para `4.8.0`. |
| **Criado** | `api/notify-dm.js` | Função serverless que recebe o pedido de DM (POST) e informa se o bot está configurado (GET). |
| **Criado** | `api/_lib/dm.js` | Validação do login do Firebase, permissões, leitura do ID do Discord no Firestore, mensagens e envio pelo bot com tratamento de erros e limites. |
| **Criado** | `api/_lib/dm.test.js` | Testes da função (token, permissões, envio e erros). |
| **Criado** | `src/services/discordDm.js` | Serviço do app: pedido de envio, regras de ativação, estado do bot e mensagens ao usuário. |
| **Criado** | `src/services/discordDm.test.js` | Testes do serviço do app. |
| **Alterado** | `src/pages/MyProfile.jsx` | Campo de vínculo do Discord, validação, instruções e DM de teste. |
| **Alterado** | `src/services/userProfile.js` | Gravação do `discordUserId` no perfil. |
| **Alterado** | `src/components/settings/TeamWebhookSettings.jsx` | Bloco "DM no Discord (bot)": estado do bot, ativação, eventos e DM de teste. |
| **Alterado** | `src/components/NotificationManager.jsx` | Exibe ao gestor o resultado do envio de DMs. |
| **Alterado** | `src/pages/WeeklyMetrics.jsx`, `src/services/adminAuth.js`, `src/pages/MonthlyEvaluations.jsx` | Disparo das DMs nos três eventos. |
| **Alterado** | `src/services/notificationEvents.js` | Bloco `dm` na configuração padrão do webhook. |
| **Alterado** | `server.ts` / `.env.example` | Rota local de `/api/notify-dm` e documentação das variáveis (sem valores). |
| **Alterado** | `src/data/changelogData.js` | `CURRENT_VERSION` para `v4.8.0` e nova entrada do changelog oficial. |
| **Alterado** | `version.md` / `log-att.md` | Notas de lançamento e registro desta atualização. |

---

## [10/11/2026] — Versão v4.7.2 (Diagnóstico do Webhook do Canal)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.7.1` para `4.7.2`. |
| **Alterado** | `src/services/notificationEvents.js` | Resultado e motivo de cada envio (`describeWebhookResult`, evento `HUBDESK_WEBHOOK_RESULT`), intervalo configurável e cache mais curto para configuração desativada. |
| **Alterado** | `src/components/NotificationManager.jsx` | Exibe ao gestor o resultado do aviso ao canal. |
| **Alterado** | `src/components/settings/TeamWebhookSettings.jsx` | Campo de intervalo, faixa de alerta (desativado ou não salvo) e aviso ao salvar desativado. |
| **Alterado** | `src/services/notificationEvents.test.js` | Novos testes de diagnóstico e do intervalo configurável. |
| **Alterado** | `src/data/changelogData.js` | `CURRENT_VERSION` para `v4.7.2` e nova entrada do changelog oficial. |
| **Alterado** | `version.md` / `log-att.md` | Notas de lançamento e registro desta atualização. |

---

## [10/11/2026] — Versão v4.7.1 (Avisos Genéricos do Webhook)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.7.0` para `4.7.1`. |
| **Alterado** | `src/services/notificationEvents.js` | Mensagens genéricas padrão, `renderWebhookText`, link configurável, Discord em texto simples e proteção contra repetição. |
| **Alterado** | `src/components/settings/TeamWebhookSettings.jsx` | Campos de link e de mensagem por evento, teste com exemplo do aviso real e textos de privacidade. |
| **Alterado** | `src/pages/WeeklyMetrics.jsx`, `src/services/adminAuth.js`, `src/pages/MonthlyEvaluations.jsx` | Disparo do aviso genérico, sem nomes ou dados. |
| **Alterado** | `src/services/notificationEvents.test.js` | Novos testes das mensagens genéricas, do link e da proteção contra repetição. |
| **Alterado** | `src/data/changelogData.js` | `CURRENT_VERSION` para `v4.7.1` e nova entrada do changelog oficial. |
| **Alterado** | `version.md` / `log-att.md` | Notas de lançamento e registro desta atualização. |

---

## [10/11/2026] — Versão v4.7.0 (Notificações: Avisos Pessoais e Webhook do Canal)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.6.0` para `4.7.0`. |
| **Criado** | `src/services/notificationEvents.js` | Eventos, montagem de avisos, marcação de lidos, formatos de webhook por serviço, envio com fallback de CORS e despacho ao canal da equipe. |
| **Criado** | `src/services/notificationEvents.test.js` | Testes dos avisos e do webhook. |
| **Criado** | `src/components/settings/TeamWebhookSettings.jsx` | Tela de configuração do webhook (serviço, URL, eventos, teste e avisos de privacidade). |
| **Alterado** | `firestore.rules` | Regras de `notifications` e `integrations`. |
| **Alterado** | `src/components/NotificationManager.jsx` | Listeners de feedbacks e 1:1 substituídos pela caixa de avisos pessoal. |
| **Alterado** | `src/context/NotificationContext.jsx` | Indicador de Meu Histórico baseado nos avisos pendentes e marcação de lidos ao abrir o histórico. |
| **Alterado** | `src/pages/WeeklyMetrics.jsx` | Aviso pessoal por colaborador no mesmo lote da avaliação e resumo ao canal da equipe. |
| **Alterado** | `src/services/adminAuth.js` | Feedback e aviso gravados em lote e resumo ao canal. |
| **Alterado** | `src/pages/MonthlyEvaluations.jsx` | Aviso pessoal no novo formato e resumo ao canal. |
| **Alterado** | `src/pages/MyHistory.jsx` | Abertura da aba indicada pelo aviso. |
| **Alterado** | `src/pages/Settings.jsx` | Inclusão do cartão de webhook na aba Notificações. |
| **Alterado** | `src/data/changelogData.js` | `CURRENT_VERSION` para `v4.7.0` e nova entrada do changelog oficial. |
| **Alterado** | `version.md` / `log-att.md` | Notas de lançamento e registro desta atualização. |

---

## [09/11/2026] — Versão v4.6.0 (Tour Guiado e Cargo Operacional)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.5.1` para `4.6.0`. |
| **Criado** | `src/components/tour/ProductTour.jsx` | Componente do tour: fundo escurecido, retângulo de destaque, cartão posicionado automaticamente, navegação por teclado e barra de progresso. |
| **Criado** | `src/data/tourSteps.js` | Roteiros (Operacional/Apoio e Gestor/Supervisor), filtro por permissão, versão mobile e chave de persistência. |
| **Criado** | `src/data/tourSteps.test.js` | Testes dos roteiros e do rótulo do cargo Operacional. |
| **Alterado** | `src/pages/AdminDashboard.jsx` | Abertura automática do tour no primeiro acesso, marcadores `data-tour`, gravação da conclusão no perfil e botão "Tour guiado". |
| **Alterado** | `src/services/rbac.js` | Rótulo do cargo para Operacional e função `getRoleLabel`. |
| **Alterado** | `src/context/AuthContext.jsx` | Cargo padrão passa a "Operacional". |
| **Alterado** | `src/components/collaborators/CreateCollaboratorModal.jsx`, `EditCollaboratorModal.jsx`, `ReportDashboardModal.jsx` | Cargo Operacional em cadastro, edição e relatório do colaborador. |
| **Alterado** | `src/pages/CollaboratorsHub.jsx` | Filtro e rótulos do cargo Operacional. |
| **Alterado** | `src/components/reports/ReportDetailModal.jsx`, `TaskFormModal.jsx` | Cargo padrão e exibição do cargo nos comentários de chamados. |
| **Alterado** | `src/data/changelogData.js` | `CURRENT_VERSION` para `v4.6.0` e nova entrada do changelog oficial. |
| **Alterado** | `version.md` | Notas de lançamento da versão `v4.6.0`. |
| **Alterado** | `log-att.md` | Registro desta atualização. |

---

## [09/11/2026] — Versão v4.5.1 (Correção do Changelog)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.5.0` para `4.5.1`. |
| **Alterado** | `src/data/changelogData.js` | Importação do ícone `Target` (ausente na entrada da v4.5.0), `CURRENT_VERSION` para `v4.5.1` e nova entrada do changelog. |
| **Alterado** | `version.md` / `log-att.md` | Registro desta correção. |

---

## [09/11/2026] — Versão v4.5.0 (Meu Desempenho: Aproveitamento, Finalizações e Tipos de Gráfico)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.4.0` para `4.5.0`. |
| **Alterado** | `src/pages/MyDashboard.jsx` | Cartões de aproveitamento Huggy, Huggy finalizados e finalizações com médias; seletor de tipo de gráfico (suave, área, linha, barras e degraus) e componente `EvolutionChart`; novos gráficos de aproveitamento e finalizações. |
| **Alterado** | `src/data/changelogData.js` | `CURRENT_VERSION` para `v4.5.0` e nova entrada do changelog oficial. |
| **Alterado** | `version.md` | Notas de lançamento da versão `v4.5.0`. |
| **Alterado** | `log-att.md` | Registro desta atualização. |

---

## [09/11/2026] — Versão v4.4.0 (Capa Ajustável e Remoção da Biografia)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.3.1` para `4.4.0`. |
| **Alterado** | `src/pages/MyProfile.jsx` | Ajuste da capa (arrastar, posição X/Y e zoom com pré-visualização), componente `ProfileBannerImage` e remoção do campo de biografia. |
| **Alterado** | `src/services/userProfile.js` | Gravação de `bannerPosX`, `bannerPosY` e `bannerZoom` com validação de limites e remoção de `bio` do payload. |
| **Alterado** | `src/services/rbac.js` | Descrição da permissão da tela de perfil sem menção a biografia. |
| **Alterado** | `src/data/changelogData.js` | `CURRENT_VERSION` para `v4.4.0` e nova entrada do changelog oficial. |
| **Alterado** | `version.md` | Notas de lançamento da versão `v4.4.0`. |
| **Alterado** | `log-att.md` | Registro desta atualização. |

---

## [09/11/2026] — Versão v4.3.1 (Modelo de Métricas na Ordem da Tela)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.3.0` para `4.3.1`. |
| **Alterado** | `src/pages/WeeklyMetrics.jsx` | Cabeçalhos e linhas do CSV de modelo reordenados para seguir a tela de lançamento. |
| **Alterado** | `src/data/changelogData.js` | `CURRENT_VERSION` para `v4.3.1` e nova entrada do changelog oficial. |
| **Alterado** | `version.md` | Notas de lançamento da versão `v4.3.1`. |
| **Alterado** | `log-att.md` | Registro desta atualização. |

---

## [09/11/2026] — Versão v4.3.0 (Ligações Realizadas e Huggy Iniciados x Finalizados)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.2.2` para `4.3.0`. |
| **Alterado** | `src/utils/scoringCalculations.js` | Peso das ligações realizadas, função `getHuggyStats` (aproveitamento com 0,5 pt por 1% e modo legado) e atualização de `calculatePerformanceScore` e `calculateScoreBreakdown`. |
| **Alterado** | `src/pages/WeeklyMetrics.jsx` | Colunas Lig. Realizadas, Huggy Iniciados, Huggy Finalizados e % Aproveit.; validação, gravação em lote com os novos campos, modelo CSV e importação por nome de coluna. |
| **Alterado** | `src/pages/Rankings.jsx` | Ligações realizadas e Huggy iniciados/finalizados/aproveitamento em tabela, modal, histórico e CSV. |
| **Alterado** | `src/pages/MyHistory.jsx` | Cartão Realizadas, detalhe e exportação com os novos campos. |
| **Alterado** | `src/components/history/WeeklyMetricDetailModal.jsx` | Cartões e extrato da fórmula com ligações realizadas e aproveitamento Huggy. |
| **Alterado** | `src/pages/DataManager.jsx` | Rótulos, filtro, cartões, composição do cálculo e formulário de edição com os novos campos. |
| **Alterado** | `src/pages/CollaboratorsHub.jsx`, `src/pages/DashboardOverview.jsx`, `src/components/collaborators/ReportDashboardModal.jsx` | Fórmulas duplicadas substituídas pelo cálculo central. |
| **Alterado** | `src/utils/dataExport.js` | Colunas de ligações realizadas e de Huggy nas exportações. |
| **Alterado** | `src/utils/scoringCalculations.test.js`, `src/utils/dataExport.test.js` | Novos testes de pontuação e teste de exportação independente da posição da coluna. |
| **Alterado** | `src/data/changelogData.js` | `CURRENT_VERSION` para `v4.3.0` e nova entrada do changelog oficial. |
| **Alterado** | `version.md` | Notas de lançamento da versão `v4.3.0`. |
| **Alterado** | `log-att.md` | Registro desta atualização. |

---

## [09/11/2026] — Versão v4.2.2 (Validação do Lançamento Semanal e Correção dos Filtros de Turno)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.2.1` para `4.2.2`. |
| **Alterado** | `src/pages/WeeklyMetrics.jsx` | Tela de confirmação com colaboradores sem lançamento e pontos de atenção, gravação atômica com `writeBatch`, importação CSV com normalização de nomes e aviso de não encontrados, destaque das linhas vazias e lista de ativos sem turno. |
| **Alterado** | `src/index.css` | Criação das classes `bg-primary-hub`, `bg-secondary-hub`, `bg-muted-hub` e `bg-muted-hub/30` (corrige texto branco sem fundo nos botões ativos de filtro). |
| **Alterado** | `src/data/changelogData.js` | `CURRENT_VERSION` para `v4.2.2` e nova entrada do changelog oficial. |
| **Alterado** | `version.md` | Notas de lançamento da versão `v4.2.2`. |
| **Alterado** | `log-att.md` | Registro desta atualização. |

---

## [09/11/2026] — Versão v4.2.1 (Otimização Fase 2 e Migração para Tokens de Tema)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.2.0` para `4.2.1`. |
| **Alterado** | `src/pages/MyProfile.jsx` | Auditorias QA consultadas apenas do colaborador exibido e remoção da leitura de `third_party_audits`. |
| **Alterado** | `src/pages/ThirdPartyAudits.jsx` | Importação CSV com `writeBatch` e operadores deduplicados; tokens de tema. |
| **Alterado** | `src/pages/DataManager.jsx`, `Rankings.jsx`, `SectorKPIs.jsx`, `OperationalSchedules.jsx`, `DailySchedule.jsx`, `SundaySchedule.jsx`, `CollaboratorDashboard.jsx` | Migração de cores fixas para tokens de tema. |
| **Alterado** | `src/components/collaborators/ReportDashboardModal.jsx`, `EditCollaboratorModal.jsx`, `CreateCollaboratorModal.jsx`, `FeedbackModal.jsx` | Migração de cores fixas para tokens de tema. |
| **Alterado** | `src/components/settings/QaProcessModal.jsx`, `QaProcessPreviewModal.jsx`, `src/components/FloatingExtensions.jsx`, `src/components/ChangePasswordModal.jsx` | Migração de cores fixas para tokens de tema. |
| **Alterado** | `src/data/changelogData.js` | `CURRENT_VERSION` para `v4.2.1` e nova entrada do changelog oficial. |
| **Alterado** | `version.md` | Notas de lançamento da versão `v4.2.1`. |
| **Alterado** | `log-att.md` | Registro desta atualização. |

---

## [09/11/2026] — Versão v4.2.0 (Otimização de Leituras do Firestore)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.1.1` para `4.2.0`. |
| **Alterado** | `src/services/dataCache.js` | Queries escopadas (`options.where`) com chave de cache própria, `limit` combinado com `orderBy`, fallback sem ordenação em `failed-precondition`, novo `fetchQueryOnce` e limpeza de cache por prefixo. |
| **Alterado** | `src/components/NotificationManager.jsx` | Listeners de `feedbacks`, `monthly_evaluations` e `critical_reports` restritos ao usuário (gestores mantêm a lista completa de chamados). |
| **Alterado** | `src/context/NotificationContext.jsx` | Indicadores de não lidos consultam apenas os registros do usuário. |
| **Alterado** | `src/pages/MyHistory.jsx` | Coleções de histórico consultadas com `where('colabId', '==', uid)`. |
| **Alterado** | `src/pages/MyDashboard.jsx` | Chamados, feedbacks e auditorias consultados apenas do usuário. |
| **Alterado** | `src/pages/DashboardOverview.jsx` | Indicadores da terceirizada restritos à ATSOC. |
| **Alterado** | `src/pages/ThirdPartyAudits.jsx` | ATSOC com listener escopado e UpCall com leitura única em cache; contagem por empresa e estado de carregamento derivado. |
| **Alterado** | `src/data/changelogData.js` | `CURRENT_VERSION` para `v4.2.0` e nova entrada do changelog oficial. |
| **Alterado** | `version.md` | Notas de lançamento da versão `v4.2.0`. |
| **Alterado** | `log-att.md` | Registro desta atualização. |

---

## [06/11/2026] — Versão v4.1.1 (Melhoria Substancial do Tema Morno / Sépia)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.1.0` para `4.1.1`. |
| **Alterado** | `src/index.css` | Reescrita dos tokens do tema Morno (paleta linho/creme/espresso/terracota, variáveis da sidebar) e do bloco de regras do modo Morno: sidebar em espresso, superfícies e tipografia globais, marca em terracota, cartões escuros, overlays, formulários, tabelas, badges, gráficos, rolagem e Markdown. |
| **Alterado** | `src/data/changelogData.js` | `CURRENT_VERSION` para `v4.1.1` e nova entrada do changelog oficial. |
| **Alterado** | `version.md` | Notas de lançamento da versão `v4.1.1`. |
| **Alterado** | `log-att.md` | Registro desta atualização. |

---

## [06/11/2026] — Versão v4.1.0 (Empresas na Auditoria Terceirizada, Modal QA, Folgas em Cards e Títulos Padronizados)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `package.json` / `package-lock.json` | Incremento da versão semântica de `4.0.0` para `4.1.0`. |
| **Alterado** | `src/pages/ThirdPartyAudits.jsx` | Seletor de empresa (ATSOC / UpCall), filtragem por empresa, campo `company` em auditorias, importações e operadores, UpCall somente leitura, cabeçalho padronizado e tokens de tema. |
| **Alterado** | `src/pages/Audits.jsx` | Filtros movidos para o topo, cabeçalho padronizado e visual modernizado. |
| **Alterado** | `src/components/audits/AuditMetrics.jsx` | Reescrito com cartão base (`StatCard` local), ícones em chip e barras de progresso. |
| **Alterado** | `src/components/audits/AuditFilters.jsx` | Campos e atalhos de período em formato de pílula com tokens de tema. |
| **Alterado** | `src/components/audits/AuditTable.jsx` | Cabeçalho claro, avatar em gradiente, pontuação com barra, coluna "Data da Auditoria" e ícone do canal WhatsApp/Chat. |
| **Alterado** | `src/components/audits/AuditFormModal.jsx` | Data da Auditoria, canais Telefone e WhatsApp/Chat, filtros da checklist, próximo pendente, atalho Hoje, tecla Esc, confirmação com pendências e coluna fixa. |
| **Alterado** | `src/components/audits/AuditDetailsModal.jsx` | Texto "Auditoria realizada em", ícone do canal WhatsApp/Chat e tokens de tema. |
| **Alterado** | `src/pages/DayOffSchedule.jsx` | Calendário com dias em cards quadrados e título padronizado. |
| **Alterado** | `src/pages/DailySchedule.jsx`, `SundaySchedule.jsx`, `OperationalSchedules.jsx` | Título padronizado no estilo de Tarefas & Relatórios. |
| **Alterado** | `src/pages/OrgChart.jsx`, `SectorKPIs.jsx`, `MyHistory.jsx`, `DailyDemandLaunch.jsx`, `MonthlyEvaluations.jsx`, `WeeklyMetrics.jsx` | Título padronizado e remoção do cartão de fundo do cabeçalho. |
| **Alterado** | `src/data/changelogData.js` | `CURRENT_VERSION` para `v4.1.0` e nova entrada do changelog oficial. |
| **Alterado** | `version.md` | Notas de lançamento da versão `v4.1.0`. |
| **Alterado** | `log-att.md` | Registro desta atualização. |

---

## [31/10/2026] — Versão v3.11.0 (Refatoração da Tela de Feedbacks 1:1, Tabelas Visuais e Notificações)

| Ação | Arquivo | Descrição da Alteração |
| :--- | :--- | :--- |
| **Alterado** | `.env` | Configuração explícita das credenciais reais do Firebase (`prodigyapp-73141`). |
| **Alterado** | `package.json` | Incremento da versão semântica de `3.10.1` para `3.11.0`. |
| **Criado** | `src/types/feedback.types.js` | Schemas de validação, detecção de formato (`FEEDBACK_FORMATS`), modelo padrão em Markdown e construtor de payload de auditoria (`buildMarkAsReadPayload`). |
| **Criado** | `src/types/feedback.types.d.ts` | Definições e interfaces TypeScript para `FeedbackFormat`, `AuditReadConfirmation`, `Legacy4PillarsEvaluation` e `Markdown1on1Feedback`. |
| **Criado** | `src/types/feedback.types.test.js` | Suíte de testes unitários no Vitest para validação de esquemas, detecção de formatos e compliance de leitura. |
| **Criado** | `src/components/common/MarkdownRenderer.jsx` | Componente dedicado para renderização de Markdown com tabelas visuais ricas (bordas, zebrado, cabeçalho estilizado, scroll responsivo) e sanitização segura. |
| **Alterado** | `src/index.css` | Adição de regras CSS globais para estilização visual de tabelas e tipografia Markdown com compatibilidade aos temas Claro, Escuro e Morno. |
| **Criado** | `src/components/history/LegacyFeedbackView.jsx` | Componente de visualização em modo legado com banner de proteção (Read-only) para registros dos 4 pilares anteriores. |
| **Criado** | `src/components/history/MarkdownFeedbackView.jsx` | Componente de renderização segura em Markdown utilizando `MarkdownRenderer`, com tipografia fluida e botão de ação primária "Estou Ciente / Marcar como Lido". |
| **Alterado** | `src/components/history/MonthlyEvaluationDetailModal.jsx` | Modal expansivo com renderização condicional dinâmica entre `LegacyFeedbackView` e `MarkdownFeedbackView`, impressão e confirmação de ciência. |
| **Alterado** | `src/pages/MonthlyEvaluations.jsx` | Refatoração da página de Feedbacks Mensais 1:1: novo formulário com editor Markdown e prévia em tempo real com tabelas visuais, disparo de notificação na coleção `notifications` ao salvar feedback e listagem com badges de formato e status. |
| **Alterado** | `src/pages/MyHistory.jsx` | Integração dos badges visuais de formato e status na aba Análise Mensal (1:1), botão de "Estou Ciente" direto na tabela, envio de payload completo de auditoria no Firestore e ouvinte `HUBDESK_OPEN_MONTHLY_EVALUATION`. |
| **Alterado** | `src/components/NotificationManager.jsx` | Monitoramento em tempo real da coleção `monthly_evaluations` no Firestore, acionamento de notificações sonoras/desktop e navegação direta para o feedback 1:1. |
| **Alterado** | `src/context/NotificationContext.jsx` | Monitoramento contínuo de avaliações mensais não lidas para acionamento da bolinha pulsante em "Meu Histórico". |
| **Alterado** | `src/components/NotificationBell.jsx` | Suporte a notificações de alinhamento 1:1 no sino de notificações com redirecionamento para a aba mensal e abertura automática do modal. |
| **Alterado** | `functions/index.js` | Adição da Cloud Function `notifyNewMonthlyEvaluation` disparando push notification via token FCM para o colaborador. |
| **Alterado** | `src/data/changelogData.js` | Atualização do `CURRENT_VERSION` para `v3.11.0` e inserção dos itens detalhados do changelog oficial. |
| **Criado** | `version.md` | Changelog semântico detalhado e notas de lançamento da versão `v3.11.0`. |
| **Criado** | `log-att.md` | Criação do arquivo mandatório de histórico de arquivos modificados e criados. |
