# Changelog Semântico — Hubdesk

Todas as alterações notáveis deste projeto serão documentadas neste arquivo, seguindo o padrão [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/) e [Semantic Versioning](https://semver.org/lang/pt-BR/).

---

## [v5.1.3] - 2026-12-16

### 💬 Escala 5x2
- **Chat de dúvidas desativado** (`utils/scheduleChat.js`, `SCHEDULE_CHAT_ENABLED = false`): some o botão flutuante "?", a janela do chat, o link "Tirar uma dúvida sobre a escala" do modal "Minha escala 5x2" e o aviso "Nova dúvida na Escala 5x2" da gestão. As mensagens já gravadas em `schedule_5x2_chat` continuam no banco. Para reativar, basta voltar a chave para `true`.

### 🤖 Atlas Bot (chat de IA)
- **Timeout corrigido** (`api/chat.js`, `api/_lib/aiClient.js`): consultas ao banco travadas são canceladas em 15 s, sem nova tentativa automática, e a resposta fecha em até 45 s, sem estourar os 60 s da Vercel.
- **Conversa natural** (`api/_lib/aiPrompts.js`): cumprimentos e "está funcionando?" recebem resposta curta e direta, sem consultar o banco; pedidos de dados trazem uma abertura breve e o dado com o período.

## [v5.1.2] - 2026-12-15

### 📅 Escalas (Suporte Interno)
- **Aviso da escala programada para todos** (`pages/OperationalSchedules.jsx`): a aba Escala de Plantão ganha a faixa com início (00:00), contagem regressiva e o botão "Ver a nova escala", que abre a Escala Diária já na programada (somente leitura para quem não edita). Na Escala Diária o aviso e o botão "Ver escala programada" já valiam para todos.
- **Filtro por nome** na Escala Diária (vigente ou programada): cartões com o posto da pessoa em cada dia; os dias e postos sem a pessoa somem da grade enquanto o filtro está ativo.
- **Edição restrita** (`services/rbac.js`, `pages/AdminDashboard.jsx`): `daily_schedule` e `schedule` passam a `edit: false` para Apoio, e a tela só libera edição a Supervisor (gestor), Líder (supervisor) e admin master. As regras do Firestore já limitavam a gravação a esses níveis. Permissões personalizadas salvas em Configurações não são sobrescritas pelo padrão, mas a trava da tela vale mesmo assim.

## [v5.1.1] - 2026-12-15

### 🕒 Turnos da equipe (Suporte Interno)
- **Novos turnos** (`utils/shifts.js`): Abertura (08:00–16:12), Intermediário (09:00–17:12) e Encerramento (11:48–20:00), conforme a planilha "Organização Suporte Técnico" (aba Escala Diária 5x2). Definição única (`SHIFTS`, `normalizeShift`, `isShift`) usada por cadastro (`CreateCollaboratorModal`, `EditCollaboratorModal`), `MyProfile`, `Settings`, `CollaboratorsHub`, `OrgChart`, `Rankings`, `WeeklyMetrics`, `DayOffSchedule`, `OperationalSchedules`, `dashboardAnalytics` e `userProfile`.
- **Compatibilidade**: `normalizeShift` traduz os valores antigos na leitura (Manhã/Manhã I -> Abertura; Manhã II e Tarde -> Intermediário; Noturno/Noite -> Encerramento), então avaliações e escalas já gravadas continuam no turno certo sem migração. Novos registros gravam o nome novo. O turno "Tarde" (11:00–17:15) deixou de existir; foi tratado como Intermediário.
- **Média por turno** (`MyDashboard`): Abertura e Intermediário disputam a mesma média; Encerramento (antigo Noturno) tem a própria.
- **Script** `scripts/update-shifts.mjs`: atualiza o campo `shift` de cada colaborador pela planilha (simulação por padrão, `--apply` grava). Liderança e Supervisão (09:00–18:24) ficam de fora.

## [v5.1.0] - 2026-12-15

### 📅 Escala Diária e Plantão (Suporte Interno)
- **Escala Diária programada** (`pages/OperationalSchedules.jsx`, `utils/dailyScheduleProgram.js`): a nova escala é gravada em `daily_schedules/scheduled` com `effectiveDate` e passa a valer às 00:00 (horário de Brasília) desse dia. `resolveDailySchedule` decide qual escala vale; quem lê (tela de Escalas e "Meu Espaço") troca sozinho na virada, sem tarefa agendada nem depender de alguém abrir a tela. `fixed_schedule` continua sendo a escala vigente e nada dela é alterado até lá.
- **Tela da Escala Diária**: faixa de vigência (vigente x programada, com contagem regressiva), botão "Programar nova escala", edição/visualização da escala programada sem tocar na vigente, "Cancelar programação" e confirmação com o resumo de quem muda de posto (`components/schedules/DailyProgramBar.jsx`, `ProgramScheduleModal.jsx`). Quando a programada já está em vigor, o próximo "Salvar" a consolida em `fixed_schedule`; programar outra antes disso grava a em vigor como vigente (nunca se perde).
- **Importação do CSV** (`parseDailyScheduleCsv`): usa o leitor de CSV do ciclo 5x2; nome sem colaborador ativo correspondente deixa de criar pessoa `imported_*` (que nunca batia com o login) e vira aviso; nomes ligados por semelhança e repetições no mesmo dia também são listados. Escala de 16/12 em `extracao_relatorios/escala_diaria_16_12_2026.csv`.
- **Plantão de domingo pela Escala 5x2** (`utils/sundayPlantao.js`, `deriveCyclePlantao`): em cada domingo do período do ciclo (`schedule_5x2/cycle`), quem tem "Trabalha" entra sozinho, com o selo "5x2", sem arrastar nem remover (a fonte é a Escala 5x2). Nada é gravado em `sunday_schedules`; lançamentos manuais continuam e se somam sem repetir ninguém. Domingos fora do ciclo seguem manuais.
- **Meu Espaço** (`pages/MyDashboard.jsx`): o posto de hoje respeita a escala programada na virada e o cartão de plantão considera o próximo domingo de trabalho da Escala 5x2.

## [v5.0.5] - 2026-12-12

### 📅 Escala 5x2 (Suporte Interno)
- **Semana atual do ciclo** (`utils/schedule5x2Cycle.js` → `rotationWeekOf`): o rodízio de 3 semanas (Semana 1 a partir de 14/12/2026, segunda a domingo) volta à Semana 1 a cada 3 semanas. "Minha escala 5x2" mostra "Semana X de 3", o selo ATUAL e quando o ciclo recomeça; o cartão do painel traz o mesmo resumo.
- **Modal "Minha escala 5x2"**: exibe as 3 semanas do ciclo em andamento com as datas reais (inclui feriados e ajustes), em vez de ficar preso às 3 primeiras semanas.
- **Escala atualizada** (`extracao_relatorios/escala_5x2_ciclo_11_semanas.csv`): dados da aba SUPORTE INTERNO da planilha NOVA ESCALA V2 e plantões de Natal (25/12) e Ano Novo (01/01) do comunicado do RH, com folga extra de Sarah Almeida em 29/12.
- **Escala de Folgas** (`pages/DayOffSchedule.jsx`, `deriveCycleDayOffs`): de 16/12/2026 em diante as folgas e feriados do ciclo 5x2 (`schedule_5x2/cycle`) entram sozinhas no calendário, com o selo "5x2"; nada é gravado em `day_off_schedules` e o lançamento manual dessas datas continua bloqueado.
- **Minha escala 5x2** (`MyScale5x2Modal`, `MyDashboard`): a primeira semana mostra também segunda 14/12 e terça 15/12, vindas da Escala de Folgas antiga (folga se lançada para o colaborador, senão trabalha).

## [v5.0.4] - 2026-12-11

### 🎨 Interface
- **Menu "Personalizar"** (`components/PersonalizeMenu.jsx`): um único botão no topo substitui `ThemeSelector`, `DepthSelector` e `ChristmasToggle` (AdminDashboard e CollaboratorDashboard). O menu suspenso reúne tema, estilo dos ícones, fonte e estilo sazonal; tudo salvo em `localStorage` (`hubdesk_theme`, `hubdesk_depth`, `hubdesk_font`, `hubdesk_season`).
- **Fonte do sistema** (`utils/fontMode.js`, `index.css`): New Science (padrão), Montserrat, Inter e Nunito, via `@fontsource-variable/*` (arquivos próprios, baixados só quando a fonte é usada). `html[data-font]` troca `--font-sans` e `--font-brand-family`; aplicada antes do React montar.
- **Estilo sazonal** (`utils/seasonMode.js`, `christmas/NewYearTheme.jsx`): Automático (Natal até 26/12, Ano Novo de 27/12 a 6/01), Nenhum, Natal ou Ano Novo, sem nunca ligar os dois. `christmasMode` agora deriva de `seasonMode` e migra a chave antiga `hubdesk_christmas`. O Ano Novo desenha confete e faíscas em canvas de meia resolução, com a mesma pausa em modal, modo leve e qualidade adaptativa da neve.
- **Busca central** (`AdminDashboard.jsx`): barra do topo em grade de 3 colunas, com a busca (Ctrl K) centralizada e ampliada (até 38rem, 40px de altura).

### 🧹 Limpeza
- Removido `components/reports/MassiveOutageBanner.jsx` (sem uso desde a remoção do aviso de falha massiva).

---

## [v5.0.3] - 2026-12-11

### ⚡ Desempenho (Performance)
- **Movimento simplificado** (`index.css`): removida a mola `linear()` e o transform da troca de página (a v5.0.2 pesava em GPU integrada). `animate-in` virou fade de 160ms; zoom/slide só em janelas e painéis (220-280ms); `page-enter` só opacidade (140ms); pressão do botão sem transição (`scale: 0.98` no `:active`). `Modal.jsx` volta a tween curto.
- **Modo leve** (`utils/perfMonitor.js`, `main.jsx`, `index.css`): mede frames durante rolagem/cliques (após 8s de aquecimento); 3 janelas ruins (<~36fps) ligam `html[data-perf="lite"]`, que zera animações/transições e esconde a neve. Preferência em `localStorage` (`hubdesk_perf`); override por URL `?perf=lite|full|auto`. Teste em `perfMonitor.test.js`.
- **Neve** (`ChristmasTheme.jsx`): canvas em meia resolução (1/4 dos pixels), flocos em 4 traçados por faixa de alpha, qualidade adaptativa (menos flocos e depois desligada se o frame médio passa de 24ms) e desligada no modo leve.
- **Tarefas & Relatórios** (`Reports.jsx`): Quadro, Cartões e Lista compacta paginados (`visibleCount` + "Mostrar mais"), classe `cv-auto` (`content-visibility`) nos itens e `animate-pulse` infinito removido do selo de prioridade Alta (mantinha a GPU ocupada em repouso).

---

## [v5.0.2] - 2026-12-11

### ✨ Interface (Motion estilo iOS)
- **Entradas animadas de verdade** (`index.css`): as classes `animate-in`, `fade-in`, `zoom-in-95` e `slide-in-from-*` (80+ usos) nunca tiveram CSS definido, então modais e painéis apareciam sem animação. Agora são implementadas com opacidade e movimento em animações separadas (a mola `linear()` só no movimento, nunca na opacidade), curva iOS `cubic-bezier(0.32, 0.72, 0, 1)` e fallback automático sem `linear()`.
- **Troca de página** (`AdminDashboard.jsx`): wrapper com `key` da aba e classe `page-enter` (fade + 8px de subida, 360ms).
- **Feedback de toque** (`index.css`): botões afundam (`scale: 0.97`) e voltam com mola; `touch-action: manipulation` remove o atraso de duplo toque e `-webkit-tap-highlight-color` o brilho do toque. Regras em `@layer base`, então utilitários Tailwind continuam vencendo.
- **Modal** (`ui/Modal.jsx`): entrada com mola (framer-motion) e opacidade em curva própria; saída curta.
- **Sidebar**: transição de largura em 500ms com curva iOS.
- Tudo desliga com `prefers-reduced-motion`. `overscroll-behavior-y: contain` no body evita puxar-para-atualizar acidental.

---

## [v5.0.1] - 2026-12-11

### ⚡ Desempenho (Performance)
- **Blur de fundo removido de overlays e cabeçalhos fixos** (`index.css`, `ReportDetailModal.jsx`, `Reports.jsx`, `AdminDashboard.jsx`): `backdrop-filter` em camadas de tela cheia era refeito a cada frame (rolagem e neve por baixo). Regra global desliga o blur em `.fixed.inset-0` e cabeçalhos `sticky`/`thead`; a sidebar também perdeu o blur e a transição agora é só de largura.
- **Neve de Natal** (`ChristmasTheme.jsx`): o monte de neve com sombra vai para um canvas auxiliar redesenhado a cada 6 frames, a resolução do canvas respeita um orçamento de pixels e a animação pausa com `[aria-modal]` aberto.
- **Observadores de DOM** (`buttonGloss.js`, `christmasFrames.js`): leituras de estilo e escritas no DOM separadas em duas fases, evitando recálculo de layout por elemento.
- **Tela Tarefas & Relatórios** (`Reports.jsx`, `SafeMarkdown.jsx`): linhas da tabela memoizadas (`ReportRow`), busca com `useDeferredValue`, helpers visuais movidos para o escopo do módulo e `SafeMarkdown` com `memo`.

---

## [v4.41.0] - 2026-12-09

### 🚀 Novas Funcionalidades (Added)
- **Cartão de folga dividido em Meu Desempenho** (`pages/MyDashboard.jsx`): metade esquerda com a próxima folga já marcada (regra antiga, só datas antes de 16/12) e metade direita "Escala 5x2" com o botão "Consultar escala 5x2". A virada é automática: a partir de 16/12/2026 (`isCycleActive`) o cartão olha só o ciclo `schedule_5x2/cycle` (próxima folga, feriados e as 3 próximas folgas). Nos dias 14 e 15/12, sem folga antiga restante, mostra a primeira folga da 5x2.
- **Minha escala 5x2** (`components/dashboard/MyScale5x2Modal.jsx`): modal somente leitura com turno, horário, almoço, próximas folgas e as 11 semanas do colaborador (folga em verde, feriado em âmbar, hoje com contorno). Novos helpers em `utils/schedule5x2Cycle.js`: `isCycleActive`, `findCycleAssignment`, `upcomingRestDays`, `personWeeks`.
- **Chat de dúvidas da Escala 5x2** (`components/floating/ScheduleChat.jsx`, `utils/scheduleChat.js`): botão "?" em destaque no cartão de folga abre uma janela flutuante (sala única, todos veem perguntas e respostas). Cada mensagem tem foto em miniatura de quem escreveu, selo "Gestão", Markdown (negrito, itálico, sublinhado, listas, links), prints/PDF (colar, arrastar ou escolher), "Responder" com citação clicável, exclusão da própria mensagem (a gestão modera) e bolinha de mensagens novas no "?". As mensagens ficam em `schedule_5x2_chat` (últimas 150 no cache).

### 🔒 Segurança
- `firestore.rules`: nova coleção `schedule_5x2_chat` (leitura para logados; criação só em nome próprio, até 1.500 caracteres e 6 anexos, exceto perfil Qualidade; exclusão pelo autor ou pela gestão; sem edição). **Publicar as regras antes de usar o chat.**

### 🐛 Corrigido (Fixed)
- **Escala de Natal e Ano Novo**: Sarah folga em 25/12 e trabalha em 01/01; Luana trabalha em 25/12 e folga em 01/01. Para manter 2 descansos por semana, Sarah também passou a trabalhar em 26/12 e folgar em 30/12, e Luana passou a trabalhar em 30/12. O CSV do ciclo e a escala diária local foram regerados; o ciclo já gravado no Firestore precisa ser reimportado.

---

## [v4.40.0] - 2026-12-08

### 🚀 Novas Funcionalidades (Added)
- **Escala 5x2 em ciclo de 11 semanas** (`pages/Schedule5x2Cycle.jsx`, `utils/schedule5x2Cycle.js`): a aba Escala 5x2 ganhou o modo "Ciclo de 11 semanas" (padrão), com a escala de 16/12/2026 a 28/02/2027 (75 dias; a 1ª semana tem 5 dias). Importa o CSV (uma linha por colaborador, uma coluna por data com Trabalha, Folga ou Feriado), cruza os nomes com os colaboradores ativos (sem acento/caixa), mostra prévia por semana com alerta de semana sem 2 descansos e grava em `schedule_5x2/cycle` (a matriz de cada pessoa fica como texto `TFH...`). `getCycleDayStatus` lê o status de uma pessoa numa data. O modo "Folgas semanais" anterior continua disponível.
- **Importação do CSV da escala**: o CSV nominal (20 colaboradores x 75 dias, um status por data) e o script que o gera ficam apenas na máquina local, fora do git (`.gitignore`), por conter a escala individual. O teste que lê o CSV é pulado quando o arquivo não existe.

### ⚠️ Observações
- Nenhum outro módulo (Dashboard, Folgas) consome o ciclo ainda: ele só é importado, exibido e gravado. As regras do Firestore já cobrem `schedule_5x2/{doc}`.

---

## [v4.39.0] - 2026-12-08

### 🚀 Novas Funcionalidades (Added)
- **Moldura de Natal nas fotos de perfil** (`utils/christmasFrames.js`, `index.css`): com o tema de Natal ligado, um observador marca como `data-xmas-frame` (`circle` ou `soft`) as molduras de foto (`img.object-cover` dentro de um quadrado de 28 a 220 px com cantos bem arredondados; miniaturas de anexo ficam de fora) e o CSS desenha uma guirlanda de folhas verdes com leds coloridos em `::before`/`::after` (SVG em data URI; os leds piscam por SMIL e ficam parados com `prefers-reduced-motion`). Vale em todas as telas sem alterar cada componente; ao desligar, as marcas são removidas.
- **Som de sino nas notificações** (`services/notificationSound.js`): no modo Natal, `playNotificationChime` toca um badalo de sininho (duas batidas, B5 e E6, com parciais inarmônicas, volume baixo e cauda curta) no lugar do chime padrão. A opção de som ligado/desligado continua valendo.

---

## [v4.38.2] - 2026-12-08

### 🐛 Corrigido (Fixed)
- **Auditorias QA listavam e contavam inativos, Supervisores e Líderes**: novo `isQaAnalyzed` em `services/rbac.js` (exclui `active: false`, status "Inativo" e os níveis `gestor`, `supervisor` e `qualidade`). `pages/Audits.jsx` descarta as auditorias desses colaboradores da tabela, da taxa global, do ranking e do filtro de colaborador (a checagem de protocolo duplicado continua olhando todas). `pages/DashboardOverview.jsx` aplica a mesma regra (antes só tirava inativos). Testes em `rbac.test.js`.

### ⚠️ Observações
- As auditorias antigas dessas pessoas continuam gravadas; só deixam de aparecer e de contar nessas telas. Resumo individual (`ReportDashboardModal`), Meu Desempenho e exportações não mudaram.

---

## [v4.38.1] - 2026-12-08

### 🐛 Corrigido (Fixed)
- **Carregamento infinito após o login**: `PermissionsProvider` abria o listener de `system_settings/roles_permissions` ao iniciar o app, antes do login. As regras negam a leitura a quem não está logado, o listener morria só com um aviso no console, `loadingPermissions` nunca virava `false` e o `PrivateRoute` ficava no spinner até recarregar a página. Agora o listener só abre com usuário logado (por `uid`), com limite de 8 s que segue com a matriz padrão, e sem usuário não há carregamento pendente. Em `services/dataCache.js`, um listener de documento encerrado por erro é removido de `LISTENERS`, para a próxima inscrição abrir um novo.

---

## [v4.38.0] - 2026-12-08

### 🚀 Novas Funcionalidades (Added)
- **Tema de Natal** (`components/christmas/ChristmasTheme.jsx`, `utils/christmasMode.js`): camada fixa em canvas, montada no `App.jsx` (vale no login e em todas as telas), com flocos caindo, monte de neve acumulando de leve no rodapé (altura máxima 14 px) e cristais de gelo que se soltam ao passar o mouse em botões e links. No login, neve de borda no card (`.xmas-cap`) e brilho gelado nos botões sólidos (`index.css`, só com `html[data-christmas="on"]`).
- **Botão Natal** (`ChristmasToggle`) no topo das telas internas e no login. A escolha fica em `localStorage` (`hubdesk_christmas`); sem escolha, liga sozinho de 1º/12 a 6/1.

### ⚙️ Desempenho
- Um único canvas (28 a 70 flocos conforme a tela, DPR limitado a 1,5), pausa com a aba oculta, não monta com `prefers-reduced-motion` e não captura cliques (`pointer-events: none`).

---

## [v4.37.2] - 2026-12-08

### 🐛 Corrigido (Fixed)
- **Auditorias QA calculavam só com as 300 mais recentes**: `qa_audits` tem teto padrão de 300 documentos (`DEFAULT_COLLECTION_LIMITS` em `services/dataCache.js`, `orderBy createdAt desc` + `limit`), então a taxa global (99,3%) e o ranking por colaborador ignoravam as auditorias mais antigas e colaboradores apareciam com 100%. `pages/Audits.jsx`, `pages/DashboardOverview.jsx` e `components/collaborators/ReportDashboardModal.jsx` agora assinam `qa_audits` com `{ disableLimit: true }` (histórico completo). `buildCollectionKey` passou a acrescentar `#all` à chave nesse caso, para não dividir o listener com a versão limitada (`dataCache.test.js`).

### ⚠️ Observações
- Custo de leitura (FinOps): essas três telas leem a coleção inteira uma vez por sessão (não mais 300 documentos). Telas escopadas por colaborador (`MyDashboard`, `MyProfile`) já liam o histórico completo e não mudaram.
- Outras coleções com o mesmo teto (`weekly_evaluations` 400, `feedbacks` 300, `third_party_audits` 300, `critical_reports` 150) podem ter o mesmo efeito em totais históricos; não foram alteradas.

---

## [v4.37.1] - 2026-12-08

### 🐛 Corrigido (Fixed)
- **Próxima folga em Meu Desempenho** (`pages/MyDashboard.jsx`): o card lia só `day_off_schedules`, então ignorava a folga automática de domingo da v4.37.0 (ex.: mostrava 19/12 em vez de 13/12). Agora a data é a mais próxima entre a folga lançada e a próxima domingo com plantão montado em que a pessoa não está (novo `nextAutoSundayOff` em `utils/sundayDayOff.js`, com testes).

---

## [v4.37.0] - 2026-12-08

### 🚀 Novas Funcionalidades (Added)
- **Folga automática de domingo** (`pages/DayOffSchedule.jsx`): quem não está no plantão de um domingo (`sunday_schedules/{YYYY-MM}`) aparece de folga naquele domingo, com a marca "Auto", nas três visões (calendário, cartões por dia e por colaborador). É só cálculo de exibição (`utils/sundayDayOff.js`, com testes): nada é gravado em `day_off_schedules`, não dá para arrastar nem remover a folga automática, e a folga lançada à mão no mesmo dia prevalece. Domingo sem ninguém no plantão não gera folga automática.
- **Aba Escala 5x2** (`pages/Schedule5x2.jsx`, em Escala Diária & Plantão): grade colaborador × dia da semana para marcar os 2 dias de folga, com situação por linha (completo, falta 1, mais de 2) e botão salvar. Vale a partir de 14/12/2026 (segunda-feira). Grava em `schedule_5x2/config` (`startDate`, `assignments` por colaborador com `offDays`). Regras em `utils/schedule5x2.js`, com testes.

### 🔄 Alterado (Changed)
- `firestore.rules`: nova coleção `schedule_5x2` (leitura para logados, escrita só para gestão). **Publicar as regras** (`firebase deploy --only firestore:rules`) para a aba conseguir salvar.

### ⚠️ Limitações
- A Escala 5x2 está preparada (cadastro dos dias de folga), mas ainda não alimenta a Escala Diária nem a Escala de Folgas.
- A folga automática considera todos os colaboradores ativos (exceto somente leitura); férias e afastamentos não são descontados.

---

## [v4.36.0] - 2026-12-08

### 🚀 Novas Funcionalidades (Added)
- **Foto de perfil na linha do tempo**: `detail/ActivityFeed.jsx` mostra o avatar de quem comentou (inicial como reserva, também se a imagem falhar). O novo `resolveAuthorPhoto` (`utils/reportTimeline.js`) acha o colaborador por id/uid/nome e só aceita `https:` ou `data:image`; `ReportDetailModal` repassa `collaborators` e a foto do usuário logado.
- **Envio da foto de perfil (Supabase Storage)**: em `MyProfile.jsx`, "Enviar do seu computador" reduz a imagem para 256 px (WebP/JPEG, até 1 MB) e envia para `avatars/{uid}/` do bucket `painel-anexos`; só o endereço vai para o perfil. Antes a imagem era gravada como base64 no Firestore.
- **Regra de economia**: ao salvar com foto trocada ou removida, a foto antiga guardada no Storage é apagada (`deleteAvatarByUrl`). Envios não salvos (cancelar, trocar de escolha, sair da tela) também são apagados.

### 🔄 Alterado (Changed)
- `/api/attachment` (`api/_lib/attachmentStorage.js`) aceita também a pasta `avatars/{uid}/`, só PNG/JPG/WebP e até 1 MB; continua restrita à pasta de quem pede. Sem mudança em `firestore.rules`.

### ⚠️ Limitações
- Quando a Gestão troca a foto de outra pessoa, a foto antiga não é apagada do Storage (a pasta pertence ao dono); fotos de URL externa ou presets nunca são apagadas.

---

## [v4.35.0] - 2026-12-08

### 🚀 Novas Funcionalidades (Added)
- **Fotos e prints nos comentários das tarefas**: o campo Comentar (`detail/Composer.jsx`) ganhou o `AttachmentField` da v4.32.0 (Ctrl + V, arrastar ou escolher; PNG, JPG, WebP, GIF ou PDF, até 6 por comentário e 10 MB cada). Os arquivos sobem na hora para o bucket `painel-anexos` e vão no campo `attachments` do comentário (`createComment` + `pickCommentAttachments` em `utils/reportTimeline.js`). É possível comentar só com imagem. A linha do tempo (`detail/ActivityFeed.jsx`) mostra miniaturas com tela cheia, e o `TicketDrawer` também exibe os anexos dos comentários. O rascunho guarda os anexos na sessão; remover uma miniatura antes de enviar apaga o arquivo do Storage.

### 🔄 Alterado (Changed)
- Sem mudança em `firestore.rules`, `/api/attachment` ou no bucket: reaproveita a infraestrutura da v4.32.0.

---

## [v4.34.0] - 2026-12-07

### 🚀 Novas Funcionalidades (Added)
- **Relatório Completo (Excel)** na Gestão de Dados (Exportar Dados): `.xlsx` com as abas Resumo, Feedbacks, Desempenho, Análise 1-1, Auditorias QA e Chamados. Período por mês, intervalo ou todo o histórico; escopo de um colaborador, vários ou equipe toda; chamados só em aberto por padrão (solicitante ou responsável). Lê com `fetchQueryOnce` sem o teto de FinOps. Novos: `utils/fullReportExport.js` (+ testes), `services/fullReportService.js`, `components/datamanager/FullReportModal.jsx`.

### 🔄 Alterado (Changed)
- Nova dependência `exceljs`, carregada sob demanda só ao gerar o relatório.

---

## [v4.33.1] - 2026-12-07

### 🐛 Corrigido (Fixed)
- **Aviso da Escala Diária na tela certa**: o aviso de dias até a próxima alteração (v4.33.0) tinha sido ligado a `pages/DailySchedule.jsx`, que nenhuma rota usa. Agora aparece em `pages/OperationalSchedules.jsx`, a tela real da aba Escala Diária.

---

## [v4.33.0] - 2026-12-07

### 🚀 Novas Funcionalidades (Added)
- **Aviso de validade na Escala Diária**: a aba mostra quantos dias faltam para a próxima alteração da escala padrão, que vale até o início das primeiras férias de um colaborador (lidas de `vacation_schedules`). Novo helper `nextVacationStart` em `utils/vacationSchedule.js`, com testes.

---

## [v4.32.3] - 2026-12-04

### 🐛 Corrigido (Fixed)
- **Apoio na Central de Links**: `firestore.rules` bloqueava a gravação de `system_settings/home_links` para o cargo Apoio (só Supervisor e Líder escreviam), então ele via Configurações mas não adicionava links nem categorias. A regra agora libera apenas o documento `home_links` para o Apoio; os demais documentos de `system_settings` seguem restritos.

---

## [v4.32.2] - 2026-12-03

### 🚀 Novas Funcionalidades (Added)
- **Markdown básico nos comentários**: a linha do tempo (`detail/ActivityFeed.jsx`) e o Parecer oficial passam a renderizar negrito, itálico, sublinhado (`++texto++`), riscado, código, listas, citação e links, pelo novo `detail/CommentMarkdown.jsx` (react-markdown com rehype-sanitize). Títulos, tabelas, imagens e HTML cru viram texto simples. O campo de comentário do status mostra a sintaxe aceita. Comentários antigos mantêm as quebras de linha.

---

## [v4.32.1] - 2026-12-03

### 🚀 Novas Funcionalidades (Added)
- **Formatar com IA no status da tarefa**: o painel "Status da tarefa" (`detail/StatusActions.jsx`) ganhou o botão no comentário de iniciar, suspender, cancelar, encerrar ou voltar para pendente. Reaproveita `FormatMarkdownButton` (Desfazer incluso) e reinicia ao trocar de ação.

### 🔄 Alterado (Changed)
- `FormatMarkdownButton` usa o símbolo e o laranja da Claude (`#D97757`) no lugar do ícone de brilho e do roxo.

---

## [v4.32.0] - 2026-12-03

### 🚀 Novas Funcionalidades (Added)
- **Anexos nas solicitações (Supabase Storage)**: cole um print com Ctrl + V, arraste ou escolha arquivos (PNG, JPG, WebP, GIF ou PDF, até 6 por solicitação e 10 MB cada). Imagens são reduzidas no navegador (lado maior de 1600 px, WebP/JPEG) antes do envio (`utils/imageCompress.js`, `services/attachments.js`). Os dados ficam no campo `attachments` do chamado; o arquivo, no bucket `painel-anexos` do Supabase, em `report-attachments/{uid}/`. O envio e a remoção passam pela rota `/api/attachment`, que confere o login Firebase e entrega um endereço de envio assinado (variáveis `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` na Vercel). Não exige o plano Blaze.
- **Miniaturas e tela cheia**: `AttachmentGallery` mostra miniaturas no chamado, no painel lateral e no formulário; `ImageLightbox` abre a imagem em tela cheia (Esc fecha só a imagem, setas trocam, clique alterna o zoom). Só endereços do bucket de anexos do projeto são exibidos.
- **Formatar com IA**: botão no editor de descrição e no campo de comentários. A rota `/api/format-markdown` usa o Claude Haiku (`ANTHROPIC_FORMAT_MODEL` opcional), aceita qualquer pessoa logada (limite de 10 chamadas por minuto, separado do chat), mantém o conteúdo e tem botão Desfazer.
- **Descrições longas recolhidas** no detalhe do chamado, com "Ver descrição completa".

### 🔄 Alterado (Changed)
- **Formulário de solicitações refeito**: layout em duas colunas (essencial à esquerda, detalhes à direita), aviso antes de descartar alterações, foco no primeiro campo com erro e Ctrl + Enter para salvar. Lógica de valores, validação e montagem do payload movida para `components/reports/form/formConfig.js`.
- `authorizeAiRequest` aceita `requireStaff`, `bucket` e `perMinute`; `generateWithFallback` aceita `models` e `remember` (o formatador não muda o modelo lembrado pelo chat).

### 🐛 Corrigido (Fixed)
- **Editar abria o formulário em branco**: o modal ficava sempre montado e os campos só liam o chamado na primeira renderização. O corpo do formulário agora só existe com o modal aberto e é recriado a cada chamado.
- Prazo padrão de um chamado novo usava a data em UTC e, à noite, mostrava o dia seguinte; agora usa o dia local.

---

## [v4.31.0] - 2026-12-03

### 🚀 Novas Funcionalidades (Added)
- **Ordem dos grupos da Central de Links**: em Configurações > Central de Links, setas em cada categoria mudam a ordem de exibição dos grupos para toda a equipe (`moveCategory` em `utils/homeLinks.js`). Links sem categoria continuam no fim, em "Outros".
- **Serviços Adicionais na Auditoria Terceirizada**: nova opção em "Processo Realizado" (`OFFICIAL_PROCESSES` em `pages/ThirdPartyAudits.jsx`), presente no formulário, filtro, gráfico e importação CSV.

### 🔄 Alterado (Changed)
- **Home virou "Central de Links" dentro de Meu Espaço**: a seção "Início" foi removida do menu. A tela (tab `home`, mantida para não perder permissões nem links salvos) é o primeiro item fixo de Meu Espaço e continua sendo a tela aberta após o login.
- Módulo `home` do RBAC renomeado para "Central de Links".

---

## [v4.30.1] - 2026-12-01

### 🔄 Alterado (Changed)
- **Férias de 15 dias exigem o outro mês**: ao escolher 15 dias, o formulário pede o mês dos outros 15 dias (obrigatório e diferente do primeiro). São gravados dois lançamentos ligados por `pairId`; editar ou excluir um atualiza os dois, e o total do colaborador soma 30.

---

## [v4.30.0] - 2026-12-01

### 🚀 Novas Funcionalidades (Added)
- **Filtro "Somente Leitores (Qualidade)"** no Hub da Equipe, com contador "leitores" no card de força operacional. `isViewerOnly` em `services/rbac.js` identifica o nível Qualidade.
- **Escala de Férias por mês**: o lançamento informa só o mês e a duração (15 ou 30 dias). `month` e `days` são gravados e `start`/`end` são derivados (`monthEntryRange`); registros antigos com datas continuam válidos (`entryDays`/`entryMonth`).

### 🔄 Alterado (Changed)
- Usuários com nível Qualidade deixam de aparecer nas Avaliações Semanais e Mensais, escalas (diária, domingo, folgas, operacionais, férias), rankings, organograma, relatórios, agenda e lista de colaboradores das auditorias. O Hub, por padrão, lista só a equipe operacional ativa.
- Lista e linha do tempo de férias mostram mês e dias (sem datas); CSV com colunas Mês e Dias; cartão de férias do Meu Desempenho mostra "Mês · N dias".

## [v4.29.3] - 2026-12-01

### 🚀 Novas Funcionalidades (Added)
- **Busca na Central de Links** (Configurações): filtra os links cadastrados por nome, endereço ou categoria, com contagem "x de y".
- **Seções do menu lembram o estado**: `localStorage` (`hubdesk_menu_collapsed_{usuário}`) guarda só as seções recolhidas (`readCollapsedMenus`/`saveCollapsedMenus` em `utils/menuLayout.js`).

### 🐛 Corrigido (Fixed)
- A seção `inicio` (Home) não estava no estado inicial de expansão e abria recolhida. Agora toda seção abre expandida por padrão.
- Editar um link agora rola o contêiner da tela até o topo (o `window.scrollTo` anterior não tinha efeito, pois quem rola é a área principal) e foca o campo de nome.

### ⚠️ Observações
- O Tour guiado expande a seção do passo atual sem gravar a escolha do usuário.

---

## [v4.29.2] - 2026-12-01

### 🐛 Corrigido (Fixed)
- **Botão flutuante bloqueava cliques**: o contêiner fixo das bolinhas (Atlas Bot e Ramais) do `FloatingHub` ocupava uma caixa invisível acima do botão e interceptava cliques mesmo com as bolinhas ocultas. Agora o contêiner usa `pointer-events-none` e só as bolinhas abertas recebem cliques. Teste adicionado em `floating.test.jsx`.

---

## [v4.29.1] - 2026-12-01

### 🔄 Alterado (Changed)
- **Home fixada no topo do menu**: a seção `inicio` é sempre a primeira e o item `home` sempre o primeiro dela (`pinDraft` em `utils/menuLayout.js`), mesmo com personalização salva. Em Personalizar menu, as setas e a troca de seção da Home ficam desabilitadas.

---

## [v4.29.0] - 2026-12-01

### 🚀 Novas Funcionalidades (Added)
- **Tela Home** (`src/pages/Home.jsx`): primeira tela após o login (`/home`), com "Bem-vindo, {nome}" e cartões dos sistemas do setor agrupados por categoria, busca e filtro por categoria. Cada cartão abre o link em nova aba (`rel="noopener noreferrer"`). Usa `icon-3d`, portanto respeita o efeito 3D ou Flat e os temas.
- **Central de Links** em Configurações (`HomeLinksTab`): CRUD de categorias e de links (nome, URL, categoria e ícone). Ícone: automático (favicon do site), da lista de ícones ou por URL de imagem.
- Módulo RBAC `home` (todos os níveis visualizam; a edição é feita em Configurações, conforme `settings`).
- `src/utils/homeLinks.js` (normalização, validação de URL só http/https, agrupamento), `src/services/homeLinks.js` e testes.

### 🔄 Alterado (Changed)
- A aba padrão do painel passa de `dashboard` (Visão Geral KPIs) para `home`; a Visão Geral continua no menu Gestão & Sistema.

### ⚠️ Observações
- Dados em `system_settings/home_links`; as regras atuais já cobrem (leitura para logados, escrita para Supervisor e Líder). Sem mudança nas regras do Firestore.
- O ícone automático usa o serviço de favicons do Google (envia só o domínio do link).

---

## [v4.28.0] - 2026-11-28

### 🚀 Novas Funcionalidades (Added)
- **Efeito 3D ou Flat para ícones e botões**: preferência `depth` (`3d` padrão ou `flat`) no `ThemeContext`, salva em `localStorage` (`hubdesk_depth`) e aplicada como `data-depth` no `<html>` (também no `main.jsx`, antes do React montar, para não piscar).
- Seletor `DepthSelector` ao lado do `ThemeSelector` nos cabeçalhos de Admin e Colaborador (a partir de `md`) e ação "Aparência" na busca Ctrl + K (`CommandPalette`).
- **Modo flat elegante** em `index.css` (`html[data-depth="flat"]`): ícones `.icon-3d` viram tiles chapados com contorno fino e halo no hover; botões `.btn-3d`, `.btn-excel` e `.btn-gloss` ficam com cor chapada, aro interno translúcido, sombra difusa só no hover e compressão no clique; foco visível por contorno.
- Marcadores `depth-fx`, `depth-shadow`, `depth-gloss`, `depth-chip` e `depth-btn` achatam efeitos inline: `DonutChart`, `KpiHeroCard`, `FloatingHub`, anel de progresso da `ThirdPartyAudits` e o `ThemeSelector` (sem rotação 3D).
- `src/utils/depthMode.js`, com testes.

### ⚠️ Observações
- Sem mudança nas regras do Firestore. A preferência é por navegador, não por usuário.

---

## [v4.27.0] - 2026-11-28

### 🚀 Novas Funcionalidades (Added)
- **Protocolo ou ID no formulário de solicitações**: pergunta "É necessário analisar um protocolo ou ID?". Com Sim, abre o campo de protocolo/ID (obrigatório), salvo em `analysisProtocol` e exibido no detalhe do chamado.
- **Nome completo do cliente impactado**: ao marcar impacto no cliente, o nome completo (nome e sobrenome) passa a ser obrigatório, salvo em `clientName` e exibido no detalhe e no resumo copiado.
- `validateProtocolAndClient` em `src/types/request.types.js`, com testes.

### ⚠️ Observações
- Sem mudança nas regras do Firestore. Solicitações antigas continuam abrindo normalmente (campos novos ausentes são ignorados).

---

## [v4.26.0] - 2026-11-28

### 🚀 Novas Funcionalidades (Added)
- **Bloqueio de protocolo duplicado na Análise QA**: ao digitar o protocolo em uma nova auditoria, o formulário confere as auditorias existentes e, se o protocolo já foi analisado, exibe aviso com data, colaborador e avaliador e desabilita o salvamento. A página repete a checagem ao salvar (caso outra pessoa tenha auditado o mesmo protocolo com o modal aberto). A comparação ignora `#`, espaços e maiúsculas (`src/utils/auditProtocol.js`, com testes).

### ⚠️ Observações
- Sem mudança nas regras do Firestore; a checagem é feita no front, sobre as auditorias já carregadas em tempo real.

---

## [v4.25.0] - 2026-11-26

### 🚀 Novas Funcionalidades (Added)
- **Atlas Bot, Agente de IA Hubdesk**: nome e avatar do agente de IA. O avatar (`AtlasAvatar.jsx`, SVG puro) é um robô de headset que sustenta o globo, como o Titã Atlas, com a marca do Hubdesk (trevo de elipses) no peito; formatos `tile` e `circle`, com fundo próprio, igual nos temas claro, papel e escuro.
- **Imagem do personagem** em `public/atlas-bot.svg`, gerada por `npx tsx scripts/generate-atlas-svg.mjs` a partir do mesmo componente (um só desenho para o arquivo e para a tela).
- `src/utils/atlasBot.js`: nome, título, paleta e geometria da marca (`trefoilPetals`), com testes.

### 🔄 Alterado (Changed)
- **Prompt do chat reescrito como agente coletor de dados**: sem saudação, conversa, oferta de ajuda, insight, recomendação, ponto de atenção nem "Próximo passo". Relatório abre com `Relatório solicitado:` e segue o formato fixo (título, **Período**, **Filtros**, **Gerado em**, tabelas, **Fonte**, **Limitações**). Dado inexistente: `Dado não encontrado: <o que faltou>`; assunto fora do Hubdesk: `Fora do escopo: o agente só extrai dados do Hubdesk.`; pedido ambíguo assume o recorte mais recente e declara em **Filtros**. Análise só quando pedida de forma explícita (até 3 tópicos). Datas dd/mm/aaaa, horas HH:mm, números no padrão brasileiro.
- Interface: cabeçalho com avatar, "Atlas Bot", "Agente de IA Hubdesk" e o selo "Powered by Claude AI"; avatar nas mensagens e no indicador de digitação; bolinha do botão flutuante com o rosto do Atlas Bot; saudação, sugestões e placeholder objetivos; textos de acessibilidade e de permissão (403) com o novo nome.
- `AI_AGENT_NAME` agora é "Atlas Bot" no servidor (`api/_lib/aiPrompts.js`) e no front (`src/utils/floatingHub.js`); um teste confere que são iguais.

### ⚠️ Observações
- Sem mudança de variáveis nem nas regras do Firestore. Novo deploy necessário.
- A análise de desempenho (`/api/insights`) não mudou.

---

## [v4.24.2] - 2026-11-26

### 🚀 Novas Funcionalidades (Added)
- **Selo "Powered by Claude AI"** no cabeçalho do chat, com o logo da Claude em SVG (`ClaudeBadge.jsx`), estático e em uma linha também no celular.
- **Chat redimensionável**: alça no canto superior esquerdo (arrastar, setas do teclado; duplo clique ou Enter restaura). Tamanho mínimo 352×420, máximo o que cabe na tela, salvo em `localStorage` (`hubdesk_chat_size`) e reajustado ao redimensionar a janela do navegador. No celular (menos de 640 px) o chat segue ocupando a largura da tela, sem alça.
- **Janela flutuante (Picture-in-Picture)**: botão no cabeçalho abre o chat na Document Picture-in-Picture API (Chrome e Edge 116+), sempre por cima, com estilos e tema copiados e acompanhando trocas de tema. O React desenha o mesmo painel dentro da janela, então a conversa e o rascunho continuam; fechar a janela ou "Voltar ao painel" devolve o chat ao painel. Em navegadores sem a API o botão fica desativado com explicação.
- `src/utils/chatLayout.js` (tamanho) e `src/utils/chatPip.js` (janela flutuante), com testes.

### 🔄 Alterado (Changed)
- Cabeçalho do chat: o selo substitui a linha "Claude com leitura de todos os dados" e o ponto verde; espaçamento menor em tela estreita.
- `FloatingHub` passa `onRestore` ao chat para reabrir o painel quando a janela flutuante é fechada.

### ⚠️ Observações
- A janela flutuante só abre por clique do usuário (regra do navegador) e só pode existir uma por página.
- Sem mudança de variáveis nem nas regras do Firestore. Novo deploy necessário.

---

## [v4.24.1] - 2026-11-26

### 🐛 Corrigido (Fixed)
- **Assistente de IA "sem acesso ao banco"**: `api/_lib/adminDb.js` usava `admin.apps`, `admin.credential` e `admin.firestore()`, que não existem no `firebase-admin` v14 (só a API modular). Abrir a conexão falhava com `Cannot read properties of undefined (reading 'find')` e o chat seguia sem as ferramentas de leitura. Passa a usar `getApps`, `initializeApp`, `cert` e `getFirestore`.
- **Lembretes da Agenda**: `api/cron-agenda-reminders.js` tinha o mesmo padrão antigo (`admin.apps.length`) e agora usa `getAgendaDb` (app nomeado `agenda-cron`).
- `api/_lib/adminDb.test.js` abre a conexão com o SDK real (chave gerada na hora, sem rede), o que o banco falso dos outros testes não pegava.

### ⚠️ Observações
- Novo deploy necessário. Sem mudança de variáveis nem nas regras do Firestore.

---

## [v4.24.0] - 2026-11-26

### 🚀 Novas Funcionalidades (Added)
- **Assistente de IA com acesso de leitura a todo o banco**: o chat consulta o Firestore sozinho por quatro ferramentas (`listar_colecoes`, `ler_documento`, `consultar_colecao` e `agregar`), incluindo subcoleções e grupos de coleções, para emitir relatórios por período, rankings e comparações. A resposta traz o resumo do que foi consultado ("Consultou: ...").
- **Somente leitura**: não existe ferramenta de escrita; campos com nome de senha, token, chave, credencial ou webhook voltam como `[oculto]` e o prompt proíbe repetir segredos.
- **Prompt caching** do contexto e das instruções (mais rápido e barato nas perguntas seguintes) e limite de rodadas e de tempo por resposta.
- `api/_lib/adminDb.js` (conexão de leitura), `api/_lib/dbTools.js` (ferramentas), `api/_lib/aiClient.js` (cliente e laço de ferramentas), com testes.

### 🔄 Alterado (Changed)
- **Gemini substituído pelo Claude** em `/api/chat` e `/api/insights` (`@anthropic-ai/sdk`; `@google/genai` removido). Modelo padrão `claude-sonnet-5-5`, com `claude-haiku-5-5` de reserva; `ANTHROPIC_MODEL` opcional escolhe outro.
- Erros da IA reescritos para a API da Anthropic (chave inválida, sem crédito, limite, modelo indisponível, sobrecarga, tempo esgotado) e conferência da chave `ANTHROPIC_API_KEY` (prefixo `sk-ant-`).
- Prompt do chat: relatórios completos em estrutura fixa (título, fontes, resumo executivo, tabelas, pontos de atenção, próximo passo) e regras contra instruções escondidas nos dados.
- Chat: boas-vindas, sugestões e placeholder novos. `vercel.json`: `maxDuration` de 60 s para `/api/chat` e `/api/insights`.

### ⚠️ Observações
- **Configurar na Vercel**: `ANTHROPIC_API_KEY` (console.anthropic.com > API Keys, sem prefixo `VITE_`). `GEMINI_API_KEY` e `GEMINI_MODEL` não são mais usadas.
- **Acesso ao banco**: usa `FIREBASE_AI_SERVICE_ACCOUNT` ou, se ausente, `FIREBASE_SERVICE_ACCOUNT` (a mesma do lembrete da Agenda). Recomendado criar uma conta de serviço própria só com o papel "Leitor do Cloud Datastore". Sem nenhuma das duas, o chat responde só com o contexto do navegador e avisa que não tem acesso ao banco.
- A conta de serviço ignora as regras do Firestore; quem usa o chat é só a gestão (mesma regra de antes). Sem mudança nas regras do Firestore.
- Os dados consultados passam a ser enviados à Anthropic para gerar a resposta.
- Novo deploy na Vercel necessário. O `bun.lock` ainda lista o `@google/genai` até alguém rodar `bun install`.

---

## [v4.23.1] - 2026-11-25

### 🐛 Corrigido (Fixed)
- **Smart Pre, relatos**: agora é possível editar e excluir um relato (com confirmação). O relato editado guarda `editedAt` e `editedBy`. Só quem tem permissão de edição vê os botões.

### 🔄 Alterado (Changed)
- **Smart Pre, detalhe do cliente**: campo de novo relato no topo; relatos do mais novo ao mais antigo, de 5 em 5, com busca e "Ver relato completo"; protocolos com os 4 mais recentes, filtro por situação e "Mostrar todos"; resumo do cliente fixo ao rolar.

---

## [v4.23.0] - 2026-11-25

### 🚀 Novas Funcionalidades (Added)
- **Lembretes de eventos da Agenda por DM**: novo campo `remind` no evento (caixa "Enviar lembretes na DM do Discord", ligada por padrão em evento novo). O organizador e os convidados que não recusaram recebem a DM 15 minutos antes e no horário de início. O que já saiu fica em `remindersSent` e é zerado ao mudar data/horário.
- `/api/cron-agenda-reminders` (protegida por `CRON_SECRET`) e novo tipo de aviso `agenda_reminder` em Configurações > Notificações.

### ⚠️ Observações
- **Configurar na Vercel**: `CRON_SECRET` e `FIREBASE_SERVICE_ACCOUNT` (JSON da conta de serviço) e um agendador chamando `GET /api/cron-agenda-reminders` com `Authorization: Bearer <CRON_SECRET>` a cada 1 a 5 minutos (Vercel Cron no plano Pro ou cron-job.org). Sem isso, nenhum lembrete é enviado.
- Eventos antigos ficam sem lembrete até serem editados e marcados.

---

## [v4.22.0] - 2026-11-23

### 🚀 Novas Funcionalidades (Added)
- **Níveis de acesso**: o cargo (texto livre) fica separado do nível de acesso (`collaborators.accessLevel`): Supervisor, Líder, Apoio, Operacional e Qualidade. Os ids internos foram preservados (`gestor` = Supervisor, `supervisor` = Líder, `apoio`, `colaborador` = Operacional, `qualidade`). Sem `accessLevel`, o nível é derivado do cargo, então os usuários atuais não perdem acesso.
- **Qualidade (somente visualização)**: vê todas as telas, nunca edita (só o próprio perfil); a matriz de permissões não concede edição a esse nível.
- **Hub e modais**: cargo em texto livre e nível de acesso em cartões, tag do cargo com sub-tag do nível, e travas para o próprio nível e para o último Supervisor ativo. Só o Supervisor cadastra, inativa e altera níveis.
- **Tour guiado da Qualidade**: novo roteiro com 16 módulos, passo "Acesso somente de visualização" e selo em cada módulo (`getTourType` devolve `quality`).
- **Menu lateral**: Senha, Personalizar menu e Tour guiado recolhidos em "Mais opções" (fechado por padrão; o tour abre o painel no passo do botão) e topo mais baixo.
- **Seletor de tema**: fundo translúcido, destaque deslizante e ícones com leve 3D (respeita `prefers-reduced-motion`).
- `scripts/migrate-access-levels.mjs`: preenche `accessLevel` preservando o acesso atual (simulação por padrão, `--apply` grava).

### 🔄 Alterado (Changed)
- **Líder**: ganha edição em Organograma e KPIs do Setor; não cria nem inativa colaborador e não altera nível, matriz de permissões, metas, processos de QA e integrações.
- **Reports e OrgChart** deixam de conceder acesso pelo texto do cargo.
- **firestore.rules**: helpers por `accessLevel` com fallback pelo cargo; a Qualidade só lê.

### ⚠️ Observações
- **Ordem de publicação**: rodar `node scripts/migrate-access-levels.mjs` (simulação), corrigir o que apontar (inclusive id do documento diferente do uid do Firebase Auth), rodar com `--apply` e só então publicar as regras com `firebase deploy --only firestore:rules`.
- O tour de Qualidade abre sozinho só no primeiro acesso; quem já concluiu o tour o revê em Mais opções, Tour guiado.

---

## [v4.21.2] - 2026-11-17

### 🐛 Corrigido (Fixed)
- **Colaborador não conseguia marcar feedback como lido**: a regra de `feedbacks` só aceitava `read` e `readAt`, mas o app grava também `readAtFormatted`, `readByUid`, `readByName`, `readByEmail` e `updatedAt`. Agora aceita esses 7 campos e exige `read == true`.
- **Ciência do 1:1 mensal negada ao colaborador**: `monthly_evaluations` era só da gestão; o colaborador avaliado passa a atualizar os mesmos campos de leitura.
- **Cargo nas regras**: `isStaffAdmin` e `isManager` usam `trim().lower()` (aceita `gestor`, `Gestor `).
- **Agenda**: a mensagem de erro ao salvar só fala em permissão quando o Firestore retorna `permission-denied`.

### ⚠️ Observações
- **Publicar as regras do Firestore** (`firebase deploy --only firestore:rules`), incluindo `agenda_events` da v4.21.0.
- Cargos como "Coordenador" ou "Gerente" aparecem como Gestor na tela, mas as regras continuam exigindo admin, gestor ou diretor.

---

## [v4.21.1] - 2026-11-17

### 🐛 Corrigido (Fixed)
- **Contatos obrigatórios reapareciam a cada login**: para a conta fora da tabela de equipe, a tela grava os contatos em `collaborators/{uid}` sem o campo `email`, e o login só buscava o cadastro por e-mail. `AuthContext` agora procura também o documento pelo uid; achado só por uid e sem cargo, é tratado como Gestor (mesmo padrão do fallback da conta master).

---

## [v4.21.0] - 2026-11-17

### 🚀 Novas Funcionalidades (Added)
- **Personalizar Perfil**: fundo da tela (10 degradês ou imagem HTTPS com escurecimento), 11 patterns CSS com cor/intensidade/tamanho, cor de destaque, cartões translúcidos e frase de status (até 80 caracteres). Gravado em `collaborators.profileTheme`, sempre normalizado (`utils/profileTheme.js`).
- **Agenda** (`agenda_events/{id}`): calendário mensal, próximos eventos e convites pendentes. A Gestão cria/edita/apaga e marca participantes; cada convidado confirma ou recusa. Mudar data/horário zera as respostas; aviso de conflito de horário.
- **DM `agenda_invite`**: o servidor lê o evento, só avisa quem está na lista de convidados (nunca o organizador) e ignora eventos salvos há mais de 15 minutos. Texto próprio para reagendamento. Novo item em Configurações > Notificações.
- **Meu Desempenho**: cartões "Minhas Férias 2027" e "Eventos na Agenda".
- RBAC: módulo `agenda` (edição só da Gestão).

### ⚠️ Observações
- **Publicar as regras do Firestore** (`firebase deploy --only firestore:rules`): nova coleção `agenda_events`.
- O id de cada colaborador precisa ser igual ao uid de login (regras e convites dependem disso).

---

## [v4.20.0] - 2026-11-17

### 🐛 Corrigido (Fixed)
- **Feedbacks antigos sumiam mesmo com filtros**: a coleção carregava só os 300 mais recentes e os filtros rodavam no navegador sobre essa janela. Gestão de Dados passa a consultar todo o histórico do colaborador selecionado (feedbacks, métricas e auditorias), avisa quando a lista está truncada e oferece "Carregar mais antigos" (+300 por clique). O relatório do colaborador mescla a coleção geral com a consulta por `colabId`. O limite passa a compor a chave do cache.

### 🚀 Novas Funcionalidades (Added)
- **Contatos obrigatórios**: além de Telefone/WhatsApp e Ramal, exige ao menos um e-mail de contato válido (salvo em `additionalEmails`).
- **Notificações do Bot na DM**: Meu Perfil ganha botão de ativar/desativar (campo `discordDmEnabled`, ausente = ativado). O servidor responde `desativado` e não envia a DM.
- **ID do Discord**: somente leitura em Meu Perfil; a Gestão vincula/altera em Editar Colaborador.
- **Escala de Férias 2027** (`vacation_schedules/{ano}`): linha do tempo, cobertura por turno e conflitos; edição restrita à Gestão.
- **Dashboard analítico reformulado**, KPIs do Setor e lançamento de demanda diária em modal.

### ⚠️ Observações
- **Publicar as regras do Firestore** (`firebase deploy --only firestore:rules`): `vacation_schedules` (função `isManager()`) e `discordUserId` em `collaborators` só alterável pela Gestão.

---

## [v4.19.4] - 2026-11-16

### 🐛 Corrigido (Fixed)
- **Escala Diária não salvava** (`Document 'daily_schedules/fixed_schedule' cannot be written because its size exceeds the maximum allowed size of 1,048,576 bytes`): cada alocação guardava o objeto completo do colaborador, incluindo a foto. Agora só `id`, `name`, `shift` e `role` são gravados, e o documento é substituído por inteiro. Mesmo ajuste na Escala de Plantão.

### 🎨 Alterado (Changed)
- Barra lateral: removida a tag de versão ao lado do título HUBDESK.

### 🚀 Novas Funcionalidades (Added)
- KPIs do Setor: botão de atalho com a logo da Analítica 3M (abre em nova aba).

### ⚠️ Observações
- Sem mudança nas regras do Firestore. O primeiro salvamento da escala limpa o conteúdo pesado antigo.

---

## [v4.19.3] - 2026-11-14

### 🐛 Corrigido (Fixed)
- **Modelo da IA aposentado** (`404 NOT_FOUND ... gemini-2.5-flash is no longer available to new users`): o modelo estava fixo no código; o chat e a análise de desempenho não respondiam para contas novas do Google.

### 🚀 Novas Funcionalidades (Added)
- **`api/_lib/aiModels.js`**: escolha do modelo. Ordem: `GEMINI_MODEL` (opcional na Vercel), depois `gemini-3.8-flash`, `gemini-3-flash` e `gemini-2.5-flash`. Modelo "não disponível" (404) passa para o próximo e o que funcionou é lembrado na instância. Se um modelo recusar `thinkingConfig`, a chamada é repetida sem ele.
- `generateWithFallback` usado por `api/chat.js` e `api/insights.js`.
- Mensagem de modelo indisponível orienta a definir `GEMINI_MODEL`.

### 🧪 Testes
- 375 testes no total (lista de modelos, saltos por 404, `GEMINI_MODEL` e fallback do raciocínio).

### ⚠️ Observações
- Opcional: criar `GEMINI_MODEL` na Vercel com o nome exato do modelo atual (ex.: `gemini-3.8-flash`). Sem mudança nas regras do Firestore.
- Novo deploy na Vercel necessário. Apenas `gemini-3.8-flash` foi confirmado pelo Google; `gemini-3-flash` é uma alternativa na lista.

---

## [v4.19.2] - 2026-11-14

### 🐛 Corrigido (Fixed)
- **Chave do Gemini com caractere inválido** (`Cannot convert argument to a ByteString ... value of 8217`): a chave é enviada como cabeçalho HTTP e uma aspa curva (ou texto colado junto) quebrava a chamada com um erro confuso.

### 🚀 Novas Funcionalidades (Added)
- `inspectApiKey` em `api/_lib/aiErrors.js`: limpa espaços e aspas (retas ou curvas) das pontas, recusa valores com espaço, caractere especial ou tamanho incomum (menos de 20 ou mais de 120 caracteres) e devolve `chave-formato-invalido` com o tamanho e a posição do caractere inválido, sem mostrar a chave.
- O erro de ByteString vindo da chamada também é traduzido pela mesma explicação.
- `api/chat.js` e `api/insights.js` usam a conferência antes de criar o cliente do Gemini (e recriam o cliente se a chave mudar).

### 🧪 Testes
- 367 testes no total.

### ⚠️ Observações
- É preciso corrigir o valor de `GEMINI_API_KEY` na Vercel (só a chave, sem aspas nem texto extra) e fazer novo deploy. Sem mudança nas regras do Firestore.

---

## [v4.19.1] - 2026-11-14

### 🎯 Destaque Principal
Erros da IA explicados na tela e prompts reescritos para respostas curtas e precisas.

---

### 🚀 Novas Funcionalidades (Added)
- **`api/_lib/aiErrors.js`**: classifica falhas do Gemini (chave não configurada, inválida ou sem permissão, cota esgotada, modelo indisponível, IA sobrecarregada, região, pedido recusado, tempo esgotado, rede, resposta vazia ou bloqueada) e devolve `{ error, message, detail, retryable }` com o HTTP adequado (429, 502, 503, 504). O detalhe nunca expõe chaves (`sanitizeDetail`); a causa completa vai para os logs da Vercel.
- **`api/_lib/aiPrompts.js`**: prompts do chat e dos insights. Chat: resposta começa pela conclusão, até 6 tópicos ou cerca de 150 palavras, cita números, nomes e períodos, usa só os dados enviados, sabe a data de hoje (Brasília), termina com "Próximo passo:" e ignora instruções escondidas nos dados. Insights: três blocos (destaques, atenção, recomendações) com até 3 tópicos cada e "Sem dados suficientes" quando faltar dado.
- `readAiError` em `src/services/apiAuth.js` e balão de erro do chat com explicação, detalhe técnico e "Tentar novamente" somente em erros temporários.

### 🔄 Alterado (Changed)
- `api/chat.js` e `api/insights.js`: contexto em JSON compacto, `temperature` 0.2, `maxOutputTokens` limitado e `thinkingBudget: 0` (respostas rápidas); resposta sem texto vira erro explicado; `GEMINI_API_KEY` ausente passa a responder 503 com instrução (antes era uma resposta de aviso com HTTP 200).

### 🐛 Corrigido (Fixed)
- Falhas do servidor apareciam sempre como "Desculpe, ocorreu um erro" sem causa.
- "Tentar novamente" repetia a pergunta do usuário na conversa.

### 🧪 Testes
- 362 testes no total (classificação de erros, prompts e leitura do erro no navegador).

### ⚠️ Observações
- Novo deploy na Vercel necessário. Sem mudança nas regras do Firestore.
- A variável da chave deve se chamar `GEMINI_API_KEY` (sem `VITE_`) e existir em Production.

---

## [v4.19.0] - 2026-11-14

### 🎯 Destaque Principal
Botão flutuante único (Ramais e Chat IA) e novo chat com o assistente.

---

### 🚀 Novas Funcionalidades (Added)
- **`FloatingHub`**: botão no canto inferior direito que abre duas bolinhas, "Chat IA" (somente gestão) e "Ramais" (todos). Sem acesso ao chat, o botão abre os ramais direto. Esc fecha; clicar fora fecha o menu e os ramais; o chat mantém a conversa ao minimizar.
- **`ChatPanel`** (novo visual): cabeçalho com status, balões, respostas em Markdown estilizadas (listas, títulos, tabelas), sugestões de perguntas, indicador de digitação, copiar resposta, nova conversa, tentar novamente e campo com Enter para enviar (Shift+Enter quebra a linha).
- **`ExtensionsPanel`**: janela de ramais passa a ser controlada pelo hub (conteúdo inalterado).
- `src/utils/floatingHub.js`: `canUseAiChat`, `buildChatContext` e `buildChatHistory`.

### 🐛 Corrigido (Fixed)
- O componente do chat nunca esteve montado na aplicação (por isso o botão não aparecia); agora faz parte do hub.
- O chat enviava todos os colaboradores e avaliações e passaria do limite de 60.000 caracteres da proteção de IA da v4.18.0; o contexto agora é compactado (campos simples, avaliações mais recentes) e o histórico limitado a 20 mensagens de até 4.000 caracteres.

### 🧪 Testes
- 341 testes no total (regras do hub e do chat, renderização do hub, do chat e dos ramais).

### ⚠️ Observações
- Arquivos movidos para `src/components/floating/` (`FloatingChat` e `FloatingExtensions` viraram `ChatPanel` e `ExtensionsPanel`). Sem mudança nas regras do Firestore.

---

## [v4.18.0] - 2026-11-14

### 🎯 Destaque Principal
Reforço de segurança: rotas de IA protegidas por login, perfil e limite de uso.

---

### 🔒 Segurança (Security)
- **`/api/chat` e `/api/insights`** exigem ID token do Firebase com assinatura verificada e perfil da gestão (gestor, supervisor, admin, noc, diretor; mesma regra do Firestore). Falha ao consultar o perfil nega o acesso. Lógica em `api/_lib/aiGuard.js`.
- **Limite de uso:** 20 chamadas por minuto por usuário (429 com `Retry-After`); mensagem até 4.000 caracteres, histórico de 20 itens e dados de até 60.000 caracteres; período e tipo de análise viram uma linha curta (contra injeção de instruções no prompt).
- A chave do Gemini passa a ser lida só de `GEMINI_API_KEY` (removido o fallback `VITE_GEMINI_API_KEY`, que iria para o código público).
- **Cabeçalhos** no `vercel.json`: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`.
- **`.env` fora do git** (`git rm --cached`) e `.gitignore` com `.env` e `.env.*` (exceto `.env.example`). O arquivo era só um modelo vazio; nenhuma chave do Gemini estava no repositório.
- Servidor local (`server.ts`): limite de corpo de 50 MB para 2 MB.

### 🚀 Novas Funcionalidades (Added)
- `src/services/apiAuth.js`: cabeçalho de login e mensagens de erro (401, 403, 413, 429) para as rotas de IA; usado pelo chat flutuante e pelo serviço de insights.

### 🧪 Testes
- 327 testes no total (guard de IA, validação dos corpos, limite de uso e rotas).

### ⚠️ Observações
- Novo deploy na Vercel necessário. Sem mudança nas regras do Firestore.
- Pendências manuais: publicar o `firestore.rules`, restringir a chave do Firebase por domínio no Google Cloud e trocar a senha do EasyAuth.

---

## [v4.17.0] - 2026-11-14

### 🎯 Destaque Principal
DM no Discord com o texto de cada comentário (solicitante e responsável) e tabela de Tarefas e Relatórios com responsável, última alteração e ordenação.

---

### 🚀 Novas Funcionalidades (Added)
- **DM de comentário** (`api/_lib/dm.js`): `report_comment` avisa o solicitante e o responsável, com o texto do comentário citado (lido do banco, até 600 caracteres e 10 linhas). Quem escreveu não recebe. O solicitante também pode disparar o aviso do próprio comentário. Comentários com mais de 10 minutos não são reenviados. Status continua indo só ao solicitante.
- **Tabela**: colunas Responsável (ou "Fila da liderança") e Última alteração (data e hora, "há X", quem fez, destaque após 24h parado).
- **Ordenação**: cabeçalhos clicáveis (SLA, abertura, última alteração, status, prioridade e responsável) e seletor "Ordenar por" com inversão de ordem; vale também para o Kanban, os cartões e a navegação do modal.
- **Filtro por responsável** (Todos, Atribuídos a mim, Sem responsável e cada pessoa) e busca pelo nome do responsável.
- Lista paginada (50 por vez) e contador "Mostrando X de Y".
- Regras puras em `src/utils/reportTable.js`.

### 🐛 Corrigido (Fixed)
- Os botões Ver, Editar e Excluir da tabela também acionavam o clique da linha (abriam o modal de detalhes junto).
- Linhas da tabela passam a ser acessíveis por teclado (Tab e Enter) e os botões de ação ganharam `aria-label`.

### 🧪 Testes
- 306 testes no total.

### ⚠️ Observações
- É preciso novo deploy na Vercel (a função `api/notify-dm` mudou). Sem mudança nas regras do Firestore.

---

## [v4.16.1] - 2026-11-14

### 🚀 Novas Funcionalidades (Added)
- Seletor de ordem na linha do tempo do chamado (Antigos / Recentes), com `sortFeed` em `utils/reportTimeline.js`. A preferência fica em `localStorage` (`hubdesk_report_feed_order`).
- A rolagem automática ao enviar só ocorre na ordem "antigos primeiro".

### 🧪 Testes
- 283 testes no total. Sem mudança nas regras do Firestore.

---

## [v4.16.0] - 2026-11-14

### 🎯 Destaque Principal
Modal de visualização de tarefas redesenhado (duas colunas, linha do tempo unificada, campo de envio único) e bugs corrigidos.

---

### 🚀 Novas Funcionalidades (Added)
- Layout em duas colunas: descrição, parecer oficial e atividade à esquerda; detalhes e ações rápidas (Assumir, Iniciar, Suspender, Resolver) na barra lateral.
- Linha do tempo unificada (`utils/reportTimeline.js`): abertura, atribuições, mudanças de status, visualizadores e comentários. Eventos gravados em `events` com `arrayUnion`.
- Passo a passo com data de cada etapa e aviso "Sem movimentação há Xh".
- Campo de envio único com abas Comentário e Parecer e encerramento; encerrar ou suspender exige texto. Rascunho por chamado em `sessionStorage`.
- Subcomponentes em `components/reports/detail/` (badges, StatusStepper, ActivityFeed, Composer, DetailSidebar).

### 🐛 Corrigido (Fixed)
- Setas ←/→ trocavam de chamado durante a digitação.
- Clicar fora do modal não fechava, apesar do aviso no rodapé.
- Parecer da gestão duplicava a cada salvamento.
- Comentários simultâneos podiam se sobrescrever (agora `arrayUnion`).
- Texto digitado era perdido ao fechar o modal.
- Parecer oficial exibido duas vezes; prazo podia deslocar o dia por fuso.
- Acessibilidade: foco preso no diálogo, `aria-label` nos botões de ícone, título associado.

### ⚠️ Observações
- Não há anexos (sem Firebase Storage no projeto).
- Eventos só existem a partir desta versão; chamados antigos mostram abertura e comentários. A gaveta lateral de Tarefas ainda não gera eventos.
- Sem mudança nas regras do Firestore.

### 🧪 Testes
- 281 testes no total.

---

## [v4.15.0] - 2026-11-11

### 🎯 Destaque Principal
Nova aba **Atendimentos** no Smart Pre, com o consolidado de todos os protocolos.

---

### 🚀 Novas Funcionalidades (Added)
- Aba Atendimentos (`SmartPreProtocols`): lista única com os protocolos de todos os clientes, do mais recente ao mais antigo, com acesso ao detalhe do cliente.
- Cartões de total, em aberto e finalizados; pílulas de situação; filtros por classificação e encerramento; busca por protocolo, cliente, código, username ou descrição; paginação de 50 em 50.
- Helpers `flattenProtocols` e `matchesProtocolSearch`.

### ⚠️ Observações
- A aba considera todos os clientes, sem o filtro de período do cabeçalho. Sem mudança nas regras do Firestore.

### 🧪 Testes
- 260 testes no total.

---

## [v4.14.1] - 2026-11-11

### 🐛 Corrigido (Fixed)
- Protocolos do Smart Pre aceitam data de abertura retroativa, inclusive anterior à data de adesão do cliente (lançamento de atendimentos antigos do ERP). Datas futuras e encerramento anterior à abertura continuam bloqueados.
- O campo de data de abertura não limita mais o calendário à data de adesão.

### ⚠️ Observações
- O tempo "adesão → 1º atendimento" ignora protocolos anteriores à adesão. Sem mudança nas regras do Firestore.

---

## [v4.14.0] - 2026-11-11

### 🎯 Destaque Principal
Classificação de abertura do Smart Pre com Feedback, "Outro" descritivo e seletor em mini pílulas.

---

### 🚀 Novas Funcionalidades (Added)
- Classificação **Feedback** na abertura de protocolos (e no filtro da lista).
- Campo **Qual classificação?** (obrigatório, até 60 caracteres) ao escolher "Outro"; exibido como "Outro: texto" no detalhe e no dashboard.
- Componente `PillSelect`: dropdown arredondado com opções em mini pílulas (fecha ao clicar fora ou com Esc).

### 🧪 Testes
- 257 testes no total.

### ⚠️ Observações
- Sem mudança nas regras do Firestore. Gráficos continuam agrupando todos os "Outro".

---

## [v4.13.0] - 2026-11-11

### 🎯 Destaque Principal
Cadastro de clientes do Smart Pre com campos separados e celular com máscara.

---

### 🚀 Novas Funcionalidades (Added)
- Campos: código da conexão e código do contrato (opcionais), username (PPPoE), data de adesão, celular, e-mail, cidade, bairro e complemento.
- Máscara de celular `(11) 99999-9999` (`formatPhone`) e validação de e-mail e DDD.
- Busca por conexão, contrato, username, e-mail e bairro; detalhe do cliente exibe todos os dados.

### 🔄 Alterado (Changed)
- "Código / contrato" passou a ser "Código da conexão" (dados existentes preservados); "Data da instalação" virou "Data de adesão".

### 🧪 Testes
- 253 testes no total.

### ⚠️ Observações
- Sem mudança nas regras do Firestore.

---

## [v4.12.0] - 2026-11-11

### 🎯 Destaque Principal
Menu lateral reorganizado (sem a seção "Principal") e personalizável por usuário.

---

### 🚀 Novas Funcionalidades (Added)
- **Personalizar menu** (`MenuCustomizerModal`): renomear seções (até 28 caracteres), reordenar seções, reordenar telas e mover telas entre seções, com "Restaurar padrão".
- **Persistência por usuário**: campo `menuLayout` (JSON) no perfil do colaborador, com cópia em `localStorage` (`hubdesk_menu_layout_<id>`).
- **Telas novas** aparecem sozinhas na seção padrão para quem já personalizou; seções e telas removidas são ignoradas.

### 🔄 Alterado (Changed)
- Seção **Principal** removida. Nova seção **Equipe** (Hub da Equipe, Organograma, Rankings da Equipe); **Visão Geral KPIs** passa para **Gestão & Sistema**.
- Busca rápida (Ctrl+K) e tour guiado seguem o menu personalizado (o tour expande a seção atual de cada tela).

### 🧪 Testes
- 252 testes no total (lógica de layout do menu e renderização do personalizador).

### ⚠️ Observações
- Sem mudança nas regras do Firestore (o colaborador já pode atualizar o próprio perfil, exceto cargo e status).

---

## [v4.11.2] - 2026-11-11

### 🎯 Destaque Principal
O painel "Ver credenciais" do Smart Pre deixa de empurrar o cabeçalho: agora é um popover flutuante.

---

### 🐛 Correções (Fixed)
- **Layout do cabeçalho**: o painel de credenciais abria no fluxo da página e aumentava a altura do cabeçalho, deslocando o título. Agora usa posicionamento absoluto (popover) e não afeta os demais elementos.

### 🚀 Melhorias (Added)
- O popover fecha ao clicar fora, ao apertar Esc ou ao clicar novamente em "Ver credenciais".
- Largura limitada à tela (`max-w-[calc(100vw-2rem)]`) para não gerar rolagem horizontal no celular.

---

## [v4.11.1] - 2026-11-11

### 🎯 Destaque Principal
Atalho para o portal EasyAuth e painel de credenciais (senha oculta, apenas copiar) na tela Smart Pre.

---

### 🚀 Novas Funcionalidades (Added)
- **Botão do portal EasyAuth** com a logo, abrindo `https://app.easyauth.net/signin` em nova aba (`rel="noopener noreferrer"`).
- **"Ver credenciais"**: e-mail e senha com botão de copiar; a senha permanece oculta o tempo todo.
- **Cadastro das credenciais pela gestão** (Cadastrar/Alterar credenciais), gravadas em `smart_pre_settings/easyauth`.

### 🔒 Segurança
- As credenciais **não ficam no código** (o pacote do site é público): ficam no Firestore, legíveis pela equipe do Smart Pre e graváveis apenas pela gestão. **Publicar o `firestore.rules`** e cadastrar as credenciais no primeiro uso.

### 🧪 Testes
- 233 testes no total (inclui o atalho e o painel recolhido sem senha na tela).

---

## [v4.11.0] - 2026-11-11

### 🎯 Destaque Principal
Smart Pre em duas etapas: cadastro do cliente com os dados da instalação e atendimentos registrados como protocolos.

---

### 🚀 Novas Funcionalidades (Added)
- **Protocolos de atendimento** no detalhe do cliente: número, data de abertura, canal, classificação de abertura, descrição e situação (em aberto/finalizado). Editar, finalizar e excluir.
- **Encerramento**: data e forma (resolvido remotamente, ordem de serviço ou TI) com observações.
- **Validações**: protocolo repetido no mesmo cliente, abertura anterior à instalação, encerramento anterior à abertura e datas futuras.
- **Dashboard por protocolo**: finalizados/em aberto, tempo médio de resolução, classificação mais frequente, encerramentos (remoto x O.S. x TI), clientes com mais de um protocolo e fila de protocolos em aberto.
- **Filtros** por situação, encerramento e classificação; busca pelo número do protocolo.

### 🔄 Alterado (Changed)
- O cadastro do cliente não pergunta mais sobre contato; contém apenas nome, código, telefone, cidade e data da instalação.
- A situação do cliente é calculada pelos protocolos (nenhum = em acompanhamento; algum aberto = em tratativa; todos finalizados = resolvido).
- "Visita técnica" passa a se chamar "Encaminhado para ordem de serviço".

### ♻️ Compatibilidade
- Clientes da v4.10.0 (sem `protocols`) viram um protocolo sem número automaticamente, e seus dados antigos são mantidos no documento.

### 🧪 Testes
- 232 testes no total (modelo de protocolos, validações, indicadores e renderização das telas).

### ⚠️ Observações
- Não há mudança nas regras do Firestore.

---

## [v4.10.0] - 2026-11-11

### 🎯 Destaque Principal
Nova tela **Smart Pre** para acompanhar os clientes do novo serviço, com relatos, tratativas e dashboard.

---

### 🚀 Novas Funcionalidades (Added)
- **Tela Smart Pre** (`/home?tab=smart_pre`): cadastro de clientes com data de instalação, contato após instalar (data e canal), problemas relatados, situação (em acompanhamento, em tratativa, resolvido) e tratativa (resolvido remotamente, visita técnica, acionamento do TI).
- **Relatos por cliente**: comentários no formato de Tarefas & Relatórios, gravados com `arrayUnion`, com atualização opcional da situação.
- **Dashboard**: saúde do serviço, taxa de contato, tempo médio/mediana até o primeiro contato, solicitações mais frequentes, tratativas, entradas x contatos por mês e fila em tratativa.
- **Filtros** por período, situação, tratativa, problema e busca por nome, código, telefone ou cidade.
- **Permissões**: módulo `smart_pre` na matriz do RBAC (Gestor, Supervisor e Apoio com ver/editar; Operacional sem acesso) e passo no tour guiado.

### 🔒 Segurança
- Nova coleção `smart_pre_clients` nas regras do Firestore, acessível à gestão, supervisão e ao cargo Apoio. **Publicar o `firestore.rules`.**

### 🧪 Testes
- 217 testes no total (cálculos da dashboard, validação, payload e renderização das telas).

### ⚠️ Observações
- A tela carrega até 600 clientes (os mais recentes). A regra do Firestore reconhece o cargo exato "Apoio" no cadastro do colaborador.

---

## [v4.9.0] - 2026-11-10

### 🎯 Destaque Principal
O bot do Discord envia DM ao solicitante de uma tarefa/relatório quando o status muda ou chega um comentário.

---

### 🚀 Novas Funcionalidades (Added)
- **Eventos `report_status` e `report_comment`** em `/api/notify-dm`: a DM vai ao solicitante (`creatorId`) com protocolo (ou título), novo status ou autor do comentário e link para `?tab=reports`. O texto do comentário nunca é enviado.
- **Disparo na tela de Tarefas & Relatórios** (formulário, modal de detalhes, painel lateral, atualização rápida e comentários) via `sendReportDm`.
- **Novos avisos em Configurações > Notificações**: "Mudança de status" e "Novo comentário", ativados por padrão.
- **Feedback discreto**: o gestor só vê aviso quando a DM sai ou falha; sem Discord vinculado, nada é exibido.

### 🔒 Segurança
- O servidor lê `critical_reports/{id}` com o token de quem chamou (regras do Firestore valem); status, protocolo e solicitante vêm do banco.
- Só gestão ou o responsável designado dispara; quem alterou a própria solicitação não recebe DM.
- Textos do relatório são higienizados (`cleanInline`) e menções são desativadas.

### 🧪 Testes
- 196 testes no total (novos: eventos de relatório no servidor e `sendReportDm`/mensagens no cliente).

### ⚠️ Observações
- Requer redeploy na Vercel e `DISCORD_BOT_TOKEN` configurado. A DM exige "Enviar DM aos colaboradores vinculados" marcado e salvo.

---

## [v4.8.2] - 2026-11-10

### 🎯 Destaque Principal
O envio de DM pulado por configuração deixa de ser silencioso: quem lança o item é avisado quando um colaborador com Discord vinculado deixaria de receber.

---

### 🚀 Novas Funcionalidades (Added)
- **Aviso na tela quando a DM é pulada por configuração** (`describeDmResult` com `reason` e `linked`): se algum destinatário tem o Discord vinculado e o envio de DM está desativado (ou o bloco `dm` nem existe na configuração salva antes da v4.8.0), a tela orienta a marcar "Enviar DM aos colaboradores vinculados" e salvar em Configurações > Notificações. Se o tipo de aviso está desmarcado nas DMs, informa o motivo.
- **Sem ruído para quem não usa DM**: se nenhum destinatário tem o Discord vinculado, nenhuma mensagem é exibida.
- **Contagem de vinculados sem leituras extras**: usa a lista de colaboradores já carregada em memória (`getCachedCollection`).
- **Registro no console** (`[DM Discord]`) de cada envio pulado, com o motivo e a quantidade de destinatários vinculados.

### 🧪 Testes
- 7 novos testes (169 no total): aviso com destinatário vinculado, configuração antiga sem o bloco `dm`, silêncio sem vinculados, evento desmarcado, lista de colaboradores indisponível e textos exibidos.

### ⚠️ Observações
- O botão "Enviar DM de teste" ignora a configuração da gestão (por isso funciona mesmo com a DM desativada), enquanto os avisos reais exigem "Enviar DM aos colaboradores vinculados" marcado e salvo.

---

## [v4.8.1] - 2026-11-10

### 🎯 Destaque Principal
**Diagnóstico do bot do Discord**: o token é limpo automaticamente e a tela de configuração mostra se o Discord o aceita, com o passo a passo para corrigir quando é recusado.

---

### 🚀 Novas Funcionalidades (Added)
- **Verificação do bot** (`getBotStatus`): `GET /api/notify-dm` consulta o Discord (`/users/@me`) sem enviar mensagem e devolve `{ configured, valid, reason?, botName? }`, com `reason` igual a `formato-invalido`, `recusado` ou `indisponivel`. Respostas definitivas ficam em cache por 60 segundos; o token nunca é devolvido.
- **Estado do bot na tela** (`describeBotStatus`): "Bot conectado: nome", "Token recusado pelo Discord", "O valor configurado não parece um token de bot", "Falta DISCORD_BOT_TOKEN na Vercel" ou "Não foi possível verificar o bot agora", com orientação de correção.
- **Passo a passo de correção** (`TOKEN_HELP`): copiar o token em Bot > Reset Token (não o Client Secret), atualizar `DISCORD_BOT_TOKEN` na Vercel sem aspas, espaços ou prefixo "Bot " e fazer um novo deploy. Também aparece na mensagem exibida a quem lança um item quando o Discord recusa o token.

### 🔄 Alterações (Changed)
- **Token tolerante** (`normalizeBotToken`): remove espaços e quebras de linha, aspas e o prefixo "Bot " antes do uso.
- **Formato validado** (`looksLikeBotToken`): valores sem as 3 partes separadas por ponto (Client Secret, Public Key, ID do aplicativo) são barrados antes de chamar o Discord, com resposta `502` e `reason: formato-invalido`; token recusado responde `502` com `reason: recusado`.
- `fetchBotStatus` passa a devolver o estado detalhado do bot (antes, apenas configurado ou não).

### 🧪 Testes
- 14 novos testes (162 no total): limpeza e formato do token, envio com token colado com sobras, motivos do 502, estado do bot (sem variável, formato inválido, aceito, recusado, indisponível e cache de 60 s) e textos da tela.

---

## [v4.8.0] - 2026-11-10

### 🎯 Destaque Principal
**Avisos por mensagem direta (DM) no Discord**, enviados por um bot, apenas a quem vinculou o próprio ID no perfil.

---

### 🚀 Novas Funcionalidades (Added)
- **Função serverless `/api/notify-dm`** (Vercel, `api/_lib/dm.js`): envia a DM pelo bot do Discord. Valida o ID token do Firebase (assinatura RS256 com as chaves públicas do Google, emissor, projeto e validade), aceita avisos de eventos somente da gestão (mesma regra do Firestore) e permite o evento `test` a qualquer usuário logado, apenas para si mesmo. O ID do Discord é lido do Firestore com o token de quem chamou, nunca vem do navegador. `GET /api/notify-dm` informa se o bot está configurado, sem expor segredos.
- **Mensagens**: avaliação semanal (pontuação da própria pessoa e data), feedback e 1:1 mensal (somente o aviso e o link para Meu Histórico, sem conteúdo) e teste. `allowed_mentions` vazio impede que a DM marque alguém.
- **Vínculo opcional em Meu Perfil** (`discordUserId`): campo com validação (17 a 20 dígitos), instruções para obter o ID, botão "Enviar DM de teste" e remoção do vínculo apagando o ID.
- **Configurações > Notificações**: bloco "DM no Discord (bot)" com o estado do bot, ativação, eventos (semanal, feedback e 1:1) e "Enviar DM de teste para mim".
- **Disparo nos três eventos** (lançamento semanal, feedback e 1:1 mensal) e resumo na tela para quem lançou (ex.: "5 DM(s) enviada(s) • 25 sem Discord vinculado"), incluindo orientações para DM bloqueada, bot sem token e token recusado.
- **Tratamento do Discord**: limite de requisições (429) com uma nova tentativa, DM bloqueada (50007), ID inválido, token recusado e envio com concorrência limitada.

### 🔄 Alterações (Changed)
- `server.ts` passa a expor `/api/notify-dm` no ambiente local; `.env.example` documenta `DISCORD_BOT_TOKEN` e `APP_URL` (sem valores).
- A configuração do webhook (`integrations/team_webhook`) ganha o bloco `dm` (`enabled` e `events`).

### 🔒 Segurança
- O token do bot existe somente nas variáveis de ambiente da Vercel (`DISCORD_BOT_TOKEN`); nunca no código, no navegador ou no repositório.
- IDs de destinatário são validados antes de montar caminhos do Firestore; limite de 100 destinatários por pedido.

### ⚠️ Observações
- O envio de DM funciona apenas no site publicado (Vercel). O colaborador precisa estar no mesmo servidor do bot e permitir mensagens diretas de membros do servidor.
- Para ativar: criar `DISCORD_BOT_TOKEN` na Vercel e fazer um novo deploy; vincular o ID em Meu Perfil; marcar "Enviar DM aos colaboradores vinculados" em Configurações > Notificações e salvar.

### 🧪 Testes
- 38 novos testes (148 no total): validação do token do Firebase (válido, expirado, outro projeto, assinatura falsa, kid desconhecido), permissões (401, 403, master, teste para si), envio e erros do Discord, destinatários sem vínculo, inativos e IDs perigosos, e o serviço do app (ativação, eventos, login, falhas e mensagens).

---

## [v4.7.2] - 2026-11-10

### 🎯 Destaque Principal
**Diagnóstico do webhook do canal**: o gestor passa a ver se o aviso ao canal saiu e, quando não saiu, o motivo.

---

### 🚀 Novas Funcionalidades (Added)
- **Resultado do aviso ao canal na tela** (`HUBDESK_WEBHOOK_RESULT` + `describeWebhookResult`): após lançar avaliação semanal, feedback ou 1:1, uma mensagem informa o resultado: enviado, enviado sem confirmação do serviço, falha de envio, webhook desativado, configuração ilegível (regras do Firestore não publicadas), evento desmarcado ou aviso repetido (proteção contra repetição). Webhook nunca configurado não exibe mensagem. O resultado também é registrado no console (`[Webhook]`).
- **Intervalo mínimo entre avisos iguais configurável** (`cooldownMinutes`): em branco usa o padrão de cada evento (10 min semanal; 30 min feedback e 1:1); `0` avisa sempre.
- **Alertas na tela de configuração**: faixa amarela quando o webhook está desativado (o teste funciona, mas os avisos automáticos não) ou há alterações não salvas; o salvamento com o webhook desativado avisa explicitamente.

### 🔄 Alterações (Changed)
- **Cache da configuração do webhook**: desativada ou ilegível é relida a cada 15 segundos (antes 5 minutos); ativa continua em 5 minutos. Ativar o webhook e lançar em seguida passa a funcionar sem esperar.
- `dispatchTeamWebhook` passa a classificar cada resultado por motivo (`not-configured`, `disabled`, `unreadable`, `event-off`, `cooldown`).

### 🧪 Testes
- 8 novos testes (110 no total): motivos de cada situação, intervalo configurável (inclusive 0), releitura da configuração desativada e mensagens ao usuário.

---

## [v4.7.1] - 2026-11-10

### 🎯 Destaque Principal
Avisos do **webhook do canal** agora são **genéricos** (sem nomes, notas ou conteúdo), com o link de Meu Histórico, mensagens editáveis por evento e proteção contra repetição.

---

### 🔄 Alterações (Changed)
- **Mensagens genéricas por evento** (`DEFAULT_WEBHOOK_MESSAGES`). Exemplo (avaliações semanais): "Atenção, pessoal! Foram lançadas as avaliações semanais de desempenho. Acessem {link} para visualizar!". O texto não cita pessoas, notas, quantidades ou datas.
- **Avisos de feedback e de 1:1 mensal** também passam a ser genéricos: antes o texto do 1:1 citava o colaborador e quem lançou, o que não cabe em um canal aberto.
- **Link dos avisos**: configurável; em branco, usa o endereço do site com `/home?tab=my_history` (Meu Histórico).
- **Discord** passa a receber texto simples (`content`) em vez de um embed, permitindo `@everyone` e `@here` no modelo da mensagem. Slack, Teams, Google Chat e URL genérica mantêm seus formatos, agora com o link dentro do texto.
- **Botão "Enviar teste"** envia um exemplo do aviso semanal real, marcado como teste.

### 🚀 Novas Funcionalidades (Added)
- **Mensagem personalizada por evento** em Configurações > Notificações, com `{link}` para posicionar o endereço (sem `{link}`, o endereço é acrescentado em nova linha) e campo para o link enviado.
- **Proteção contra repetição** (`WEBHOOK_COOLDOWN_MS`): o mesmo evento não é reenviado em menos de 10 minutos (avaliações semanais) ou 30 minutos (feedbacks e 1:1); envios que falham não ativam a proteção.

### 🧪 Testes
- 9 novos testes: troca de `{link}`, textos padrão sem dados pessoais, envio com texto e link personalizados, proteção contra repetição por evento e envio que falha. Teste do Discord ajustado ao texto simples (102 testes no total).

---

## [v4.7.0] - 2026-11-10

### 🎯 Destaque Principal
**Notificações otimizadas**: avisos pessoais por usuário (leitura mínima) e **webhook do canal da equipe** para novas avaliações semanais, feedbacks e avaliações 1:1 mensais.

---

### 🚀 Novas Funcionalidades (Added)
- **Avisos pessoais** (`notifications`): quem lança a avaliação semanal, o feedback ou o 1:1 mensal grava um aviso endereçado ao colaborador. Na avaliação semanal e no feedback, o aviso é gravado no mesmo lote do item (atômico).
- **Caixa de avisos no app**: `NotificationManager` e `NotificationContext` passam a escutar apenas os avisos não lidos do próprio usuário (`where toUserId == uid` e `read == false`), substituindo os listeners de `feedbacks` e `monthly_evaluations`. O indicador de Meu Histórico e o alerta em tempo real usam o mesmo listener compartilhado.
- **Marcação de lidos sem leituras extras**: ao abrir Meu Histórico, os avisos pendentes são marcados como lidos a partir da lista já mantida em memória.
- **Navegação pelo aviso**: o clique abre Meu Histórico na aba correta (feedbacks, métricas semanais ou 1:1 mensal) via `HUBDESK_OPEN_HISTORY_TAB`.
- **Webhook do canal da equipe** (`integrations/team_webhook`): em Configurações > Notificações, a gestão cadastra a URL, escolhe o serviço (Discord, Slack, Microsoft Teams, Google Chat ou URL genérica em JSON), seleciona os eventos e envia um teste. Mensagens com formato próprio de cada serviço.
- **Privacidade**: o canal recebe apenas um resumo do evento (quem lançou e o tipo), nunca o conteúdo de feedbacks ou 1:1; a URL é legível somente pela gestão.

### 🔄 Alterações (Changed)
- Lançamento semanal passa a gravar 2 documentos por colaborador (avaliação e aviso); lotes de 200 colaboradores.
- Registro de feedback (`registerFeedback`) passa a usar `writeBatch`.
- Removida a gravação antiga de notificação do 1:1 mensal (campos `userId` e `recipientId`), que nenhum trecho do sistema lia e que as regras bloqueavam.

### 🔒 Segurança (Firestore Rules)
- `notifications`: criação apenas pela gestão; leitura apenas pelo destinatário (ou gestão); o destinatário só altera `read` e `readAt`.
- `integrations`: leitura e escrita apenas pela gestão. **As regras precisam ser publicadas** (console ou `firebase deploy --only firestore:rules`).

### ⚠️ Observações
- O projeto está no plano Spark, que não executa Cloud Functions; o envio ao canal sai do navegador de quem lança o item (melhor esforço, sem nova tentativa). Alguns serviços não confirmam a entrega pelo navegador; use "Enviar teste" e confira o canal. No plano Blaze, o envio poderá migrar para o servidor.
- Feedbacks, avaliações semanais e 1:1 lançados antes desta versão não geram aviso retroativo.

### 🧪 Testes
- 18 novos testes: montagem dos avisos, formato por serviço, envio com e sem CORS, URL inválida, evento desmarcado, webhook desativado, usuário sem permissão e cache da configuração.

---

## [v4.6.0] - 2026-11-09

### 🎯 Destaque Principal
**Tour guiado** no primeiro acesso, com dois roteiros por perfil, e **renomeação do cargo Colaborador para Operacional**.

---

### 🚀 Novas Funcionalidades (Added)
- **Tour guiado** (`ProductTour`): escurece a tela, destaca o elemento com um retângulo e explica sua função em um cartão posicionado automaticamente, sem sair da tela. Navegação por Voltar/Próximo/Pular ou teclado (setas, Enter e Esc), barra de progresso e suporte aos temas claro, morno e escuro.
- **Dois roteiros** (`tourSteps`): **Operacional e Apoio** (desempenho, histórico, rankings, solicitações, escalas, organograma) e **Gestor e Supervisor** (KPIs, Hub da Equipe, avaliações semanais e mensais, auditorias, KPIs do setor, gestão de dados e configurações). Passos filtrados pelas permissões RBAC do usuário; busca rápida, notificações e tema em ambos.
- **Exibição única no primeiro acesso**: controle local (`localStorage`) e campos `tourVersion`, `tourType` e `tourCompletedAt` no perfil do colaborador. Incrementar `TOUR_VERSION` reapresenta o tour a todos.
- **Botão "Tour guiado"** no rodapé do menu lateral para rever a apresentação.
- **Celular**: o menu lateral é oculto, então as telas são resumidas em um único passo e o tour destaca o botão do menu.

### 🔄 Alterações (Changed)
- **Cargo "Colaborador" passa a "Operacional"** em cadastro, edição, filtro do Hub da Equipe, matriz de permissões, perfil, relatório do colaborador e comentários de chamados. O identificador interno `colaborador` foi mantido para preservar a matriz de permissões salva.
- Nova função `getRoleLabel`: registros antigos ("Colaborador") e vazios aparecem como "Operacional"; cargos fora do padrão (ex.: NOC) são exibidos como cadastrados. Sem migração de dados.

### 🧪 Testes
- Testes dos roteiros (tipo por cargo, filtro por permissão, alvos válidos, versão mobile e chave de persistência) e do rótulo de cargo.

---

## [v4.5.1] - 2026-11-09

### 🐛 Correções (Fixed)
- **Tela de Novidades (changelog)**: o ícone `Target` usado na entrada da v4.5.0 não estava importado em `changelogData.js`, o que causaria erro ao abrir o histórico de versões. Import adicionado.

---

## [v4.5.0] - 2026-11-09

### 🎯 Destaque Principal
**Meu Desempenho** com os novos indicadores de **aproveitamento Huggy** e **finalizações** (médias calculadas pelos lançamentos semanais) e **gráficos com tipos alternáveis**.

---

### 🚀 Novas Funcionalidades (Added)
- **Cartão Aproveitamento Huggy**: média simples dos percentuais de cada lançamento (formato novo), com o total de finalizados sobre iniciados e o aproveitamento ponderado do período; indica quantas semanas entraram na média.
- **Cartões Huggy Finalizados e Finalizações**: média por lançamento e total (`getHuggyStats` e `Atendimentos_Finalizados`).
- **Seletor de tipo de gráfico**: Suave (curva), Área, Linha (com pontos), Barras e Degraus, aplicado a todos os gráficos de evolução semanal; a escolha é lembrada no navegador.
- **Novos gráficos**: Aproveitamento Huggy (%) com eixo fixo de 0 a 100% e Finalizações com duas séries (Huggy finalizados e Finalizações).
- Componente reutilizável `EvolutionChart`, que redesenha o gráfico conforme o tipo escolhido; os gráficos de Pontos, TMA Telefonia e TMA Huggy passam a usá-lo.

### 🔄 Alterações (Changed)
- Grade de "Minhas Médias & Indicadores Pessoais" passa a 4 colunas para acomodar os novos cartões.
- Lançamentos anteriores à v4.3.0 (sem percentual) ficam fora da média de aproveitamento, mas o volume continua contando em Huggy Finalizados; semanas sem percentual aparecem como lacuna no gráfico.

---

## [v4.4.0] - 2026-11-09

### 🎯 Destaque Principal
Perfil do usuário com **capa ajustável**: reposicionar e ampliar a imagem de capa com pré-visualização ao vivo. A opção de **biografia** foi removida.

---

### 🚀 Novas Funcionalidades (Added)
- **Ajuste de enquadramento da capa**: para capas com imagem (link HTTPS), é possível arrastar a imagem na pré-visualização, ajustar posição horizontal e vertical (0–100%) e zoom (100–300%), com o zoom partindo do ponto focal escolhido. Botão "Restaurar padrão".
- Novos campos no perfil (`collaborators`): `bannerPosX`, `bannerPosY` e `bannerZoom`, gravados com limites validados (`clampNumber`). Perfis sem esses valores continuam centralizados e sem zoom.
- Componente `ProfileBannerImage`, compartilhado entre a capa do perfil e a pré-visualização do modal.

### 🔄 Alterações (Changed)
- **Biografia removida**: o campo "Legenda / Bio Profissional" saiu da tela e `bio` deixou de ser gravado em `saveUserProfileData`. Textos já salvos permanecem no banco, sem exibição.
- Descrição da permissão da tela de perfil (RBAC) atualizada, sem menção a biografia.

---

## [v4.3.1] - 2026-11-09

### 🔄 Alterações (Changed)
- **Modelo de métricas (CSV de download)** reordenado para seguir as colunas da tela de lançamento semanal: `Nome; Ligacoes_Atendidas; Ligacoes_Perdidas; Ligacoes_Realizadas; TMA_Telefonia; TME_Telefonia; Huggy_Iniciados; Huggy_Finalizados; TMA_Huggy; Atendimentos_Finalizados`.
- A importação continua lendo as colunas pelo nome do cabeçalho (com fallback às posições do modelo antigo), portanto modelos já baixados seguem sendo aceitos; colunas ausentes entram zeradas.

---

## [v4.3.0] - 2026-11-09

### 🎯 Destaque Principal
Novas métricas nas **Avaliações Semanais**: **Ligações Realizadas** (+1 ponto) e **Huggy Iniciados x Finalizados** com cálculo do **% de aproveitamento** (0,5 ponto por 1%).

---

### 🚀 Novas Funcionalidades (Added)
- **Ligações Realizadas** (`Ligacoes_Realizadas`): novo campo no lançamento semanal, valendo +1 ponto por ligação. Presente em Rankings (tabela, modal, histórico semanal e CSV), Meu Histórico (resumo, detalhe e exportação), desempenho semanal detalhado (cartão e extrato da fórmula), Gerenciador de Dados (rótulo, filtro "Com Ligações Realizadas", cartões, formulário de edição e composição do cálculo) e exportações.
- **Huggy Iniciados e Huggy Finalizados** (`Huggy_Iniciados`, `Huggy_Finalizados`, `Huggy_Aproveitamento`): aproveitamento = finalizados ÷ iniciados, inteiro (arredonda para baixo) e limitado a 100%; **0,5 ponto por 1%** (máximo de 50 pontos). Sem iniciados, 0%. A tela de lançamento calcula o percentual e os pontos em tempo real.
- **Validação do lançamento**: a confirmação antes de salvar avisa quando Huggy Finalizados é maior que Iniciados (aproveitamento limitado a 100%).
- **Função central `getHuggyStats`** em `scoringCalculations`, usada por todas as telas e exportações.

### 🔄 Alterações (Changed)
- O campo **Atendimentos Huggy** foi removido do lançamento (substituído pelos dois novos). O antigo +1 ponto por atendimento não vale mais para lançamentos novos.
- **Registros antigos** (apenas `Atendimentos_Huggy`) preservam a pontuação gravada e, quando recalculados, mantêm +1 ponto por atendimento; o volume aparece como "finalizados" sem percentual.
- **Fórmula centralizada**: Visão Geral, Hub da Equipe, relatório do colaborador e lançamento passaram a usar `calculatePerformanceScore` em vez de fórmulas duplicadas.
- **Importação CSV** do lançamento semanal lê as colunas pelo nome do cabeçalho (com fallback às posições antigas). O modelo novo inclui `Huggy_Iniciados`, `Huggy_Finalizados` e `Ligacoes_Realizadas`; arquivos antigos com `Atendimentos_Huggy` continuam sendo importados (o valor passa a ser Huggy Finalizados).
- Exportações (CSV/PDF/Markdown) com as colunas "Ligações Realizadas", "Huggy Iniciados", "Huggy Finalizados" e "% Aproveitamento Huggy".

### 🧪 Testes
- Novos testes de pontuação: ligações realizadas, aproveitamento Huggy (arredondamento, limite de 100%, sem iniciados), soma na pontuação total e compatibilidade com registros antigos. O teste de exportação passou a localizar a coluna de pontuação pelo cabeçalho.

### ⚠️ Observações
- A pontuação semanal pode terminar em ",5" quando o % de aproveitamento é ímpar.
- A coluna **Finalizados** (`Atendimentos_Finalizados`, +1 ponto) foi mantida; se representar o mesmo dado de Huggy Finalizados, há contagem em duplicidade.

---

## [v4.2.2] - 2026-11-09

### 🎯 Destaque Principal
Lançamento de **Avaliações Semanais** mais seguro: antes de gravar, o sistema mostra quem não receberá avaliação e permite confirmar ou voltar para revisar.

---

### 🚀 Novas Funcionalidades (Added)
- **Tela de confirmação ao salvar**: lista os colaboradores sem nenhuma métrica ("não receberão nada"), os pontos de atenção por colaborador (campos vazios gravados como 0, contagens decimais/negativas, tempos fora de HH:MM:SS) e os colaboradores ativos sem turno, que não aparecem no lançamento. Botões "Voltar e revisar" (destaca em amarelo as linhas vazias) e "Confirmar e salvar N avaliações".

### 🐛 Correções (Fixed)
- **Colaboradores sem avaliação após o lançamento**:
  - Gravação em lote atômico (`writeBatch`, até 400 por commit): antes, uma falha parcial gravava parte das avaliações e, ao tentar de novo, duplicava as já salvas.
  - Importação CSV: comparação de nomes sem distinção de acento/espaços e aviso dos nomes não encontrados (antes eram descartados em silêncio).
  - Campos contendo apenas espaços deixam de contar como preenchidos.
  - Gravação itera os colaboradores elegíveis atuais, não o estado acumulado do formulário.
- **Botão "Todos" dos turnos com texto branco ilegível**: as classes `bg-primary-hub`, `bg-secondary-hub` e `bg-muted-hub` (incluindo `/30`) não existiam; foram criadas em `index.css`. Corrige também o mesmo padrão em Demanda & Fila Diária e nos seletores de Feedbacks 1:1.

---

## [v4.2.1] - 2026-11-09

### 🎯 Destaque Principal
Segunda fase da otimização: menos leituras no perfil do colaborador, importação CSV em lotes e migração de 15 telas e modais para os tokens de tema.

---

### ⚡ Performance (Changed)
- **Meu Perfil**: os emblemas passam a usar apenas as auditorias QA do colaborador exibido (`where('colabId', '==', id)`). A leitura de `third_party_audits` foi removida, pois o cálculo dos emblemas só atribui auditorias por `colabId` ou nome do colaborador e as terceirizadas não possuem esses campos (resultado inalterado).
- **Importação CSV da Auditoria Terceirizada**: gravação com `writeBatch` (até 400 operações por commit) e um único registro por operador, em vez de dois `await` sequenciais por linha.

### 🎨 Interface (Changed)
- **Migração para tokens de tema** (`bg-surface`, `bg-subtle`, `border-subtle`, `border-strong`, `divide-subtle`, `text-primary-hub`, `text-secondary-hub`, `text-muted-hub`) em: Gerenciador de Dados, Rankings, KPIs do Setor, Escalas (Operacionais, Diária e Domingos), Painel do Colaborador, Relatório do Colaborador, Extensões Flutuantes e nos modais de criação/edição de colaborador, feedback, processo QA (edição e prévia) e alteração de senha. Textos cinza em cartões escuros foram preservados para manter o contraste.

### ⚠️ Observações
- `monthly_evaluations` e `sector_kpis` permanecem sem limite de propósito: ordenar por `createdAt` ocultaria documentos antigos sem o campo (feedbacks 1:1 históricos são dado de conformidade). O volume já caiu com as consultas escopadas da v4.2.0.

---

## [v4.2.0] - 2026-11-09

### 🎯 Destaque Principal
Otimização de **leituras do Firestore** para operar com folga dentro da cota diária: cada usuário baixa somente os próprios registros, coleções volumosas passam a ter limite com ordenação por mais recentes e a Auditoria Terceirizada lê apenas os dados da empresa selecionada.

---

### ⚡ Performance (Changed)
- **Consultas escopadas por colaborador**: `NotificationManager`, `NotificationContext`, `MyHistory` e `MyDashboard` usam `where('colabId' | 'creatorId', '==', uid)` em `feedbacks`, `monthly_evaluations`, `qa_audits` e `critical_reports` em vez de baixar a coleção inteira e filtrar na tela. Gestores mantêm a lista completa de chamados (compartilhada com a tela de Relatórios).
- **`limit` sempre com `orderBy`** em `dataCache`: `weekly_evaluations`, `qa_audits`, `feedbacks`, `critical_reports` e `third_party_audits` ordenam por `createdAt` decrescente; `dailyDemand` ordena pelo ID do documento (data). Fallback automático sem ordenação se faltar índice.
- **Chaves de cache por query** (`buildCollectionKey`): cada escopo tem listener e cache próprios, com deduplicação preservada.
- **`fetchQueryOnce`**: leitura única com TTL de 45 minutos e sem listener aberto, usada para dados históricos.
- **Auditoria Terceirizada**: ATSOC com listener restrito a `company == 'ATSOC'`; UpCall lida uma vez (registros legados não possuem o campo) e filtrada no cliente. Contagem por empresa preenchida conforme cada base é carregada.
- **Visão Geral**: indicadores da terceirizada passam a considerar somente a ATSOC, compartilhando o mesmo listener da tela de Auditoria Terceirizada.
- `invalidateCollectionCache` passa a limpar também as chaves escopadas e de leitura única da coleção.

### 🐛 Correções (Fixed)
- **Notificações de feedback para colaboradores comuns**: a consulta sem filtro era negada pelas regras do Firestore; com o filtro por `colabId` ela passa a ser aceita.
- **Limite descartando registros recentes**: antes o `limit` sem ordenação podia deixar de fora auditorias e avaliações novas quando a coleção ultrapassava o teto.

### ⚠️ Observações
- Documentos sem o campo `createdAt` não aparecem nas coleções ordenadas; registros antigos sem `colabId` ou `creatorId` não geram notificação nem aparecem em "Meu Histórico".
- Pendentes para a próxima fase: `MyProfile` (emblemas), `monthly_evaluations` e `sector_kpis` sem limite e importação CSV em lote (`writeBatch`).

---

## [v4.1.1] - 2026-11-06

### 🎯 Destaque Principal
Melhoria substancial do **tema Morno (sépia)**: a paleta de linho, creme e café espresso passou a cobrir todos os elementos da tela, incluindo a barra lateral, que antes permanecia preta e destoava do restante.

---

### 🔄 Alterações (Changed)
- **Barra lateral e gaveta mobile** em café espresso (`#2b221b`), com texto creme, hover translúcido, item ativo, indicadores de notificação e brilhos ambientes em terracota claro.
- **Nova paleta de tokens**: canvas linho (`#ece3d3`), superfícies creme (`#f7f1e5`), bordas, textos primário/secundário/mudo em marrom, sombras quentes e cor de marca em terracota (`#b4451a`).
- **Cor de marca**: botões `bg-red-600`/`bg-rose-*`, eyebrows e destaques rosa passam a terracota; vermelho semântico (erros, não conformidades) é preservado.
- **Cartões de destaque escuros** (`zinc-950/900`) e gradientes convertidos para espresso, incluindo cabeçalhos de modais e tabelas Markdown.
- **Cobertura global**: regras antes restritas ao `main` agora valem para cabeçalho, modais e overlays (overlay em marrom translúcido).
- **Formulários**: fundo creme claro, foco com anel terracota, `accent-color` em checkboxes, radios e ranges.
- **Tabelas, badges, gráficos (Recharts) e barras de rolagem** reajustados para tons terrosos, incluindo novos badges `sky`, `indigo` e `teal`.
- Seleção de texto e contorno de foco por teclado em tons de terracota.

---

## [v4.1.0] - 2026-11-06

### 🎯 Destaque Principal
Evolução das telas de auditoria e escalas sobre a base visual da v4.0.0: **Auditoria Terceirizada** passa a suportar múltiplas empresas (ATSOC atual e UpCall como histórico), o **modal de Auditorias QA** foi redesenhado para agilizar o preenchimento, a **Escala de Folgas** ganhou cards quadrados por dia e os títulos de 12 telas foram padronizados.

---

### 🚀 Novas Funcionalidades (Added)
- **Seletor de Empresa na Auditoria Terceirizada**: ATSOC (operação atual) e UpCall (histórico, somente leitura), com contagem de auditorias por empresa e abertura da UpCall em "Todo o Histórico".
- **Campo `company` nas auditorias e operadores**: novas auditorias, importações CSV e operadores salvos são gravados com a empresa; registros sem o campo são tratados como UpCall (sem necessidade de migração).
- **Filtros da checklist no modal QA**: Todos, Pendentes e Falhas, botão "Próximo pendente", atalho "Hoje" na data, tecla Esc para fechar e confirmação ao salvar com critérios sem resposta.
- **Escala de Folgas em cards quadrados**: cada dia do mês é um card arredondado com destaque para hoje e feriados 100% H.E, com rolagem horizontal em telas estreitas.

### 🔄 Alterações (Changed)
- **Auditorias QA**: filtros movidos para logo abaixo do título; métricas, filtros e tabela redesenhados (cartões com ícone, barras de progresso, pílulas e cabeçalho claro).
- **Modal QA**: coluna de pontuação fixa na rolagem, numeração colorida por resultado e cores adaptadas aos temas claro, quente e escuro.
- **Padronização de títulos** (estilo de Tarefas & Relatórios) em: Auditorias QA, Auditoria Terceirizada, Escala de Folgas, Escala Diária, Plantão (Domingos), Escalas Operacionais, Organograma, KPIs do Setor, Meu Histórico, Demanda & Fila Diária, Feedbacks 1:1 e Métricas Semanais.
- **Exportações** de CSV e PDF da Auditoria Terceirizada passam a identificar a empresa.

### 🐛 Correções (Fixed)
- **Data nas Auditorias QA**: o campo agora se chama "Data da Auditoria" (dia em que a auditoria foi feita), na tabela, no formulário e nos detalhes.
- **Canal de comunicação**: reduzido a Telefone e WhatsApp / Chat; registros antigos de WhatsApp e Chat aparecem como "WhatsApp / Chat" na edição.

---

## [v3.11.0] - 2026-10-31

### 🎯 Destaque Principal
Refatoração completa da tela de **Feedbacks 1:1 (Análise Mensal)**. Transição para o modelo consolidado baseado em documentos ricos em Markdown (`.md`), garantindo leitura amigável com tabelas visuais estilizadas, tipografia responsiva e fluxo de confirmação de ciência auditável pelo colaborador, acompanhado de notificações automáticas em tempo real (push, pop-up, sino e indicador pulsante) e preservação do modo legado para os 4 pilares históricos.

---

### 🚀 Novas Funcionalidades (Added)
- **Tabelas Visuais Ricas no Markdown (`MarkdownRenderer`)**:
  - Renderização completa de tabelas com cabeçalho escuro de alto contraste, bordas delimitadoras, linhas zebradas para facilitar a leitura e container responsivo com scroll horizontal suave em telas menores.
  - Substituição da prévia crua por visualização gráfica refinada tanto no formulário de criação quanto na visualização final do feedback.
- **Notificação Automática ao Colaborador no Salvamento de Feedback**:
  - Ao salvar uma avaliação 1:1, um registro é automaticamente criado na coleção `notifications` do Firestore direcionado ao colaborador.
  - O `NotificationManager` monitora em tempo real a coleção `monthly_evaluations`, disparando som de alerta, notificação nativa do navegador/desktop e indicador pulsante na barra lateral em "Meu Histórico".
  - O sino de notificações (`NotificationBell`) exibe a pendência e permite com um clique abrir diretamente a aba de alinhamento mensal e o modal do feedback.
  - Implementada Cloud Function `notifyNewMonthlyEvaluation` em `functions/index.js` para envio via Firebase Cloud Messaging (FCM).
- **Novo Formato Consolidado em Markdown (`format: 'markdown'`)**:
  - Formulário de lançamento com editor Markdown e aba de prévia em tempo real com tabelas renderizadas.
  - Botão de atalho "Carregar Modelo Oficial 1:1" com estrutura recomendada (Destaques Positivos, Pontos de Atenção, Tabela de Metas/PDI e Acordos).
  - Renderização segura via `react-markdown`, `remark-gfm` e `rehype-sanitize`.
- **Fluxo de Confirmação de Ciência ("Estou Ciente / Marcar como Lido")**:
  - Botão de ação primária destacado ao final do documento renderizado.
  - Registro de auditoria no Firestore contendo data/hora (`readAt`), UID (`readByUid`), nome legível (`readByName`) e e-mail (`readByEmail`).
  - Badge permanente pós-confirmação: *"Visualizado e confirmado em DD/MM/AAAA às HH:mm por [Nome]"*.
- **Modo Legado Protegido (`LegacyFeedbackView`)**:
  - Detecção automática de feedbacks históricos baseados nos 4 pilares (`format: '4_pillars'` ou presença de pontuações de pilares).
  - Visualização em modo protegido e bloqueado contra edição acidental (Read-only).
  - Banner explicativo destacado no topo: *"Visualização em Modo Legado — 4 Pilares (Read-only)"*.
- **Badges e Filtros Avançados na Listagem**:
  - Indicadores visuais nos grids e tabelas diferenciando feedbacks novos (`Markdown 1:1`) dos antigos (`Legado - 4 Pilares`).
  - Indicadores de status de leitura (`Confirmado` vs. `Pendente de Leitura`).
  - Filtros contextuais por formato, status de leitura, mês de referência e classificação.

---

### 🛡️ Segurança e Compatibilidade (Fixed & Changed)
- Proteção anti-XSS ativa em todas as visualizações Markdown de feedbacks.
- Isolamento estrito de escrita para registros legados, assegurando conformidade de dados históricos.
- Layout 100% responsivo para visualização fluida em dispositivos móveis sem overflow horizontal.
- Integração unificada nos módulos de Gestão (`MonthlyEvaluations`) e Histórico Individual do Colaborador (`MyHistory`).
