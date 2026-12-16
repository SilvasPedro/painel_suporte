import { HelpCircle, Snowflake, Palette, ShieldCheck, Sliders, Sparkles, Layout, Flame, History, Layers, Filter, CheckCircle2, Award, BarChart3, TrendingUp, Activity, Network, Moon, Sun, Coffee, User, Trophy, Zap, Mail, Phone, FileSpreadsheet, Edit2, Headphones, MessageSquare, Bell, Volume2, RefreshCw, FileText, Tag, CheckCheck, CalendarDays, Calendar, Target, Lock, Compass, FolderPlus, ImagePlus, UserCircle, CalendarRange, Smartphone, Download, Palette as PaletteIcon, Image as ImageIcon } from 'lucide-react';

export const CURRENT_VERSION = 'v5.1.3';

export const CHANGELOG_VERSIONS = [
  {
    version: 'v5.1.3',
    date: 'Dezembro 2026',
    isCurrent: true,
    tag: 'Versão Atual',
    summary: 'Versão v5.1.3: o chat de dúvidas da Escala 5x2 foi desativado e o Atlas Bot ficou mais estável, simples e humano.',
    items: [
      {
        icon: MessageSquare,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Chat de dúvidas da Escala 5x2 desativado',
        category: 'Escalas',
        description: 'O botão "?" e a janela de dúvidas saíram da tela, assim como o link no modal "Minha escala 5x2" e o aviso de nova dúvida para a gestão. As mensagens antigas ficam guardadas.'
      },
      {
        icon: Sparkles,
        iconColor: 'text-violet-500 bg-violet-500/10 border-violet-500/20',
        title: 'Atlas Bot mais humano e rápido',
        category: 'IA',
        description: 'O Atlas Bot responde "olá" e "está funcionando?" na hora e, quando você pede dados, traz uma resposta curta com o que foi pedido. Também corrigimos as respostas que ficavam travadas até dar tempo esgotado.'
      }
    ]
  },
  {
    version: 'v5.1.2',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v5.1.2: todos veem o aviso da nova escala programada, podem abri-la e buscar o próprio nome. Só Supervisor e Líder editam.',
    items: [
      {
        icon: CalendarDays,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Aviso da nova escala para todos',
        category: 'Escalas',
        description: 'Nas abas Escala Diária e Escala de Plantão aparece a data e a hora em que a nova escala começa, com a contagem regressiva. Um clique abre a nova escala só para visualização.'
      },
      {
        icon: Filter,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Filtro por nome na Escala Diária',
        category: 'Escalas',
        description: 'Digite seu nome e veja o seu posto (Telefonia, Huggy ou Apoio) em cada dia da semana, na escala vigente ou na programada.'
      },
      {
        icon: Lock,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Edição só para Supervisor e Líder',
        category: 'Escalas',
        description: 'As escalas Diária e de Plantão só são editadas por Supervisor e Líder. Os demais perfis, incluindo Apoio, apenas visualizam.'
      }
    ]
  },
  {
    version: 'v5.1.1',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v5.1.1: os turnos da equipe agora são Abertura, Intermediário e Encerramento, em todas as telas.',
    items: [
      {
        icon: CalendarDays,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Novos turnos da equipe',
        category: 'Equipe',
        description: 'Abertura (08:00 às 16:12), Intermediário (09:00 às 17:12) e Encerramento (11:48 às 20:00) substituem Manhã I, Manhã II, Tarde e Noturno. Valem nos cadastros, filtros, Hub de Colaboradores, Organograma, Rankings, Métricas Semanais, Escalas e no Meu Perfil.'
      },
      {
        icon: RefreshCw,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Cadastros antigos continuam funcionando',
        category: 'Equipe',
        description: 'Quem ainda está com o turno antigo aparece com o novo nome (Manhã I vira Abertura, Manhã II e Tarde viram Intermediário, Noturno vira Encerramento). O histórico de avaliações segue contando no turno certo.'
      }
    ]
  },
  {
    version: 'v5.1.0',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v5.1.0: a Escala Diária pode ser programada para começar à 00:00 de um dia escolhido, e a Escala de Plantão puxa sozinha os domingos de trabalho da Escala 5x2.',
    items: [
      {
        icon: CalendarDays,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Programar a nova Escala Diária',
        category: 'Escalas',
        description: 'Monte ou importe a nova escala sem mexer na que está valendo, escolha o dia de início e confirme. A troca acontece sozinha às 00:00 (horário de Brasília), sem ninguém precisar abrir o sistema. Antes de confirmar você vê quem muda de posto.'
      },
      {
        icon: FileSpreadsheet,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Importação do CSV mais segura',
        category: 'Escalas',
        description: 'Nomes do arquivo que não existem entre os colaboradores ativos não entram mais como pessoas "fantasmas": ficam de fora e aparecem em um aviso para você corrigir. Nomes ligados por semelhança também são listados para conferência.'
      },
      {
        icon: CalendarRange,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Plantão de domingo vindo da Escala 5x2',
        category: 'Escalas',
        description: 'Em cada domingo do ciclo, quem trabalha pela Escala 5x2 aparece sozinho no plantão, com o selo "5x2". Você ainda pode lançar extras à mão. O cartão "Plantão" do Meu Espaço também passa a mostrar o seu próximo domingo de trabalho.'
      }
    ]
  },
  {
    version: 'v5.0.5',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v5.0.5: a Escala 5x2 agora mostra em qual semana do ciclo de 3 semanas você está e quando ele recomeça, com a escala atualizada do Suporte Interno.',
    items: [
      {
        icon: CalendarRange,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Semana atual do ciclo',
        category: 'Escala 5x2',
        description: 'Em "Minha escala 5x2" e no cartão de folga você vê "Semana 1, 2 ou 3 de 3", o período da semana e a data em que o ciclo volta à Semana 1. A semana atual fica destacada.'
      },
      {
        icon: Calendar,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Escala atualizada com feriados',
        category: 'Escala 5x2',
        description: 'A escala do Suporte Interno foi revisada, com os plantões de Natal (25/12) e Ano Novo (01/01) e as folgas ajustadas. O modal mostra sempre as 3 semanas do ciclo em andamento, com as datas reais.'
      },
      {
        icon: CalendarDays,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Folgas do ciclo na Escala de Folgas',
        category: 'Escala 5x2',
        description: 'De 16/12 em diante, a Escala de Folgas mostra sozinha as folgas e feriados do ciclo de 3 semanas de cada colaborador, sem precisar lançar nada à mão.'
      }
    ]
  },
  {
    version: 'v5.0.4',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v5.0.4: menu único de personalização na barra do topo (tema, ícones, fonte e estilo sazonal), novo tema de Ano Novo e busca ampliada e centralizada.',
    items: [
      {
        icon: Palette,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Botão Personalizar',
        category: 'Interface',
        description: 'Tema, estilo dos ícones, fonte e decoração sazonal agora ficam num único botão "Personalizar" no topo, com menu suspenso. Suas escolhas ficam salvas neste navegador e voltam quando você abrir o sistema de novo.'
      },
      {
        icon: Sparkles,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Escolha a fonte do sistema',
        category: 'Interface',
        description: 'Além da New Science (padrão da marca), você pode usar Montserrat, Inter (ótima para tabelas e dados) ou Nunito (arredondada e amigável).'
      },
      {
        icon: Snowflake,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Estilo sazonal: Natal e Ano Novo',
        category: 'Interface',
        description: 'Novo tema de Ano Novo, com confete dourado e faíscas nos botões. Escolha Automático (Natal até 26/12 e Ano Novo de 27/12 a 6/01), Nenhum, Natal ou Ano Novo. Os efeitos se ajustam sozinhos se o computador não acompanhar.'
      },
      {
        icon: Compass,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Busca centralizada e maior',
        category: 'Interface',
        description: 'A busca rápida (Ctrl K) ganhou destaque no centro da barra do topo, com mais espaço para digitar.'
      }
    ]
  },
  {
    version: 'v5.0.3',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v5.0.3: transições leves e correção geral de desempenho. Pensada para computadores com vídeo integrado, com modo leve automático quando o aparelho não acompanha o monitor.',
    items: [
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Transições mais leves',
        category: 'Desempenho',
        description: 'As animações da v5.0.2 foram simplificadas: sem efeito de mola, mais curtas e usando só transparência e movimento. A troca de página agora é apenas um fade rápido, e o botão afunda ao clique sem animação.'
      },
      {
        icon: Layout,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Tarefas & Relatórios com muitos chamados',
        category: 'Desempenho',
        description: 'Os modos Quadro, Cartões e Lista agora mostram os chamados aos poucos, com "Mostrar mais", como a Tabela. Itens fora da tela deixam de ser desenhados e o ponto piscante da prioridade Alta virou fixo, o que tirava o processador do descanso o tempo todo.'
      },
      {
        icon: Snowflake,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Neve que se adapta ao computador',
        category: 'Desempenho',
        description: 'A neve de Natal agora usa um quarto dos pixels, desenha tudo em poucos traços e reduz os flocos (ou se desliga) sozinha se o computador não acompanhar o monitor.'
      },
      {
        icon: Activity,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Modo leve automático',
        category: 'Desempenho',
        description: 'Se a rolagem ficar abaixo de cerca de 36 quadros por segundo de forma repetida, o sistema liga sozinho o modo leve, sem animações e sem neve. Para forçar: adicione ?perf=lite (sempre leve) ou ?perf=full (nunca leve) no endereço.'
      }
    ]
  },
  {
    version: 'v5.0.2',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v5.0.2: movimento estilo iOS. Janelas, menus e trocas de página ganharam animações fluidas com mola, feitas para rodar na taxa de atualização do seu monitor.',
    items: [
      {
        icon: Sparkles,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Animações fluidas em janelas e páginas',
        category: 'Interface',
        description: 'Janelas e menus agora entram com a curva das sheets do iOS e uma leve mola, e a troca de página tem um fade suave com subida discreta. As animações usam só movimento e transparência, que rodam na placa de vídeo, e respeitam a opção "reduzir movimento" do sistema.'
      },
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Botões com resposta ao toque',
        category: 'Interface',
        description: 'Ao clicar ou tocar, o botão afunda levemente e volta com um efeito de mola. Também removemos o atraso de duplo toque no celular e o brilho cinza ao tocar.'
      }
    ]
  },
  {
    version: 'v5.0.1',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v5.0.1: correção de desempenho. O sistema fica mais fluido, principalmente na leitura de chamados e relatórios, acompanhando a taxa de atualização do seu monitor.',
    items: [
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Leitura de relatórios sem travamentos',
        category: 'Desempenho',
        description: 'Os modais de leitura e a tabela de Tarefas & Relatórios não aplicam mais desfoque no fundo, que era refeito a cada quadro. A tabela só redesenha as linhas que mudaram, a busca digita sem engasgar e textos longos em Markdown não são reprocessados à toa.'
      },
      {
        icon: Snowflake,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Neve de Natal mais leve',
        category: 'Desempenho',
        description: 'A neve gasta bem menos processamento e pausa sozinha enquanto uma janela está aberta. O visual continua o mesmo.'
      }
    ]
  },
  {
    version: 'v5.0.0',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v5.0.0: o Hubdesk vira aplicativo instalável (PWA), com telas ajustadas para o celular, escala 5x2 em rodízio de 3 semanas, novo visual e feedback com fotos e Markdown.',
    items: [
      {
        icon: Download,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Instale o Hubdesk no celular (PWA)',
        category: 'Aplicativo',
        description: 'Agora dá para instalar o Hubdesk na tela inicial do celular e abri-lo em tela cheia, como um aplicativo. No Android aparece o botão "Instalar"; no iPhone, use Compartilhar > Adicionar à Tela de Início. Sem internet, o app mostra uma tela de aviso em vez de erro.'
      },
      {
        icon: Smartphone,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Telas ajustadas para o celular',
        category: 'Interface',
        description: 'Revisão de todas as telas em tamanho de celular: sem rolagem lateral, campos que não dão zoom ao digitar, botões fáceis de tocar e Escala de Folgas abrindo em cartões. A tela de login no celular mostra só o acesso, com a logo do Hubdesk.'
      },
      {
        icon: CalendarRange,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Escala 5x2 em rodízio de 3 semanas',
        category: 'Escalas',
        description: 'A escala 5x2 de 16/12 em diante é importada por CSV com a Semana 1, 2 e 3 repetidas. A Escala de Folgas antiga vale até 15/12, e o botão de dúvidas virou um botão flutuante ao lado de Ramais e Atlas Bot.'
      },
      {
        icon: PaletteIcon,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Novo visual da marca',
        category: 'Interface',
        description: 'Fontes New Science, vermelho #E4002B e off-white do Design System do Suporte Interno, além das logos da ETECC, ISO 9001, Claude e Gemini na tela de entrada.'
      },
      {
        icon: ImageIcon,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Feedback com fotos, Markdown e IA',
        category: 'Feedbacks',
        description: 'O lançamento de feedback aceita fotos e prints, escrita em Markdown e o botão "Formatar com IA". O colaborador vê o texto formatado e as imagens no Meu Histórico.'
      }
    ]
  },
  {
    version: 'v4.41.0',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.41.0: consulte a sua escala 5x2, veja a próxima folga na nova escala a partir de 16/12 e tire dúvidas no chat do botão "?".',
    items: [
      {
        icon: CalendarRange,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Minha escala 5x2 e próxima folga',
        category: 'Escalas',
        description: 'O cartão de folga em Meu Desempenho agora tem o botão "Consultar escala 5x2", com suas 11 semanas, turno, horário e almoço. A partir de 16/12 o cartão passa a mostrar só as folgas da escala 5x2, automaticamente.'
      },
      {
        icon: HelpCircle,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Chat de dúvidas da Escala 5x2',
        category: 'Comunicação',
        description: 'Clique no "?" do cartão de folga para perguntar. A gestão responde na mesma janela, todos acompanham, e dá para usar Markdown, colar prints e ver a foto de quem perguntou ou respondeu.'
      }
    ]
  },
  {
    version: 'v4.40.0',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.40.0: a Escala 5x2 passa a receber o ciclo de 11 semanas (16/12/2026 a 28/02/2027) importado de um CSV.',
    items: [
      {
        icon: CalendarRange,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Escala 5x2 em ciclo de 11 semanas',
        category: 'Escalas',
        description: 'Importe o CSV da escala e veja semana a semana quem trabalha, folga ou está de feriado. O sistema avisa quando alguém não aparece no Hubdesk ou fica uma semana sem 2 descansos, e só grava ao clicar em Salvar ciclo.'
      }
    ]
  },
  {
    version: 'v4.39.0',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.39.0: com o tema de Natal ligado, as fotos de perfil ganham uma moldura discreta de folhas e leds e as notificações tocam um badalo de sino bem suave.',
    items: [
      {
        icon: Snowflake,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Moldura de Natal nas fotos e sino nas notificações',
        category: 'Aparência',
        description: 'Com o botão Natal ligado, as fotos de perfil ganham uma moldura sutil de folhas verdes com pequenos leds que piscam devagar, e o som de notificação vira um badalo de sininho discreto. Ao desligar o tema, tudo volta ao normal.'
      }
    ]
  },
  {
    version: 'v4.38.2',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.38.2: Auditorias QA deixam de listar e contar colaboradores inativos, Supervisores e Líderes.',
    items: [
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Análises de QA só com a operação ativa',
        category: 'Auditorias QA',
        description: 'Colaboradores inativos e quem tem nível Supervisor ou Líder não aparecem mais na lista, no ranking, nos filtros nem entram na taxa de conformidade do time.'
      }
    ]
  },
  {
    version: 'v4.38.1',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.38.1: corrigido o carregamento infinito que travava a tela depois do login.',
    items: [
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Login não trava mais no carregamento',
        category: 'Acesso',
        description: 'Em alguns acessos a tela ficava girando depois de entrar e só voltava ao recarregar a página. As permissões agora só são carregadas após o login e, se demorarem, o sistema segue com o padrão.'
      }
    ]
  },
  {
    version: 'v4.38.0',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.38.0: tema de Natal com neve caindo em todas as telas, acúmulo leve no rodapé e flocos ao passar o mouse.',
    items: [
      {
        icon: Snowflake,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Tema de Natal',
        category: 'Aparência',
        description: 'Neve discreta caindo desde a tela de login até as demais telas, com um pouco de neve acumulando no rodapé e flocos que se soltam ao passar o mouse em botões e links. Liga sozinho de 1º de dezembro a 6 de janeiro e pode ser desligado no botão Natal (topo da tela e login). Respeita a opção de reduzir movimento do sistema.'
      }
    ]
  },
  {
    version: 'v4.37.2',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.37.2: Auditorias QA passam a calcular taxa global e ranking com todo o histórico, e não só com as 300 auditorias mais recentes.',
    items: [
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Auditorias QA com o histórico completo',
        category: 'Auditorias QA',
        description: 'A tela carregava só as 300 auditorias mais recentes, então a taxa de conformidade global e o ranking escondiam as não conformidades antigas. Agora todas as auditorias entram no cálculo, também no painel geral e no resumo individual do colaborador.'
      }
    ]
  },
  {
    version: 'v4.37.1',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.37.1: a próxima folga em Meu Desempenho agora considera a folga automática de domingo.',
    items: [
      {
        icon: CalendarDays,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Próxima folga com a regra de domingo',
        category: 'Meu Desempenho',
        description: 'O card Próxima Folga passou a considerar os domingos em que você não está no plantão, igual à Escala de Folgas. Vale a data mais próxima entre a folga lançada e a de domingo.'
      }
    ]
  },
  {
    version: 'v4.37.0',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.37.0: quem não está no plantão de domingo folga naquele domingo automaticamente, e a Escala 5x2 (a partir de 14/12) ganhou sua aba.',
    items: [
      {
        icon: CalendarDays,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Folga automática de domingo',
        category: 'Folgas',
        description: 'Na Escala de Folgas, quem não está listado no plantão de um domingo aparece de folga naquele domingo, com a marca Auto. Não é preciso lançar à mão e, se o plantão mudar, a folga acompanha. Domingos sem plantão montado não geram folga automática.'
      },
      {
        icon: CalendarRange,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Aba Escala 5x2',
        category: 'Escalas',
        description: 'Em Escala Diária & Plantão, a nova aba Escala 5x2 permite marcar, para cada colaborador, os 2 dias de folga da semana. A escala vale a partir de segunda-feira, 14/12/2026.'
      }
    ]
  },
  {
    version: 'v4.36.0',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.36.0: a linha do tempo das tarefas mostra a foto de perfil de quem comentou, e cada pessoa pode enviar a própria foto no perfil.',
    items: [
      {
        icon: UserCircle,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Fotos de perfil na linha do tempo',
        category: 'Chamados',
        description: 'Cada comentário da tarefa exibe a foto de perfil do autor (ou a inicial, quando não há foto).'
      },
      {
        icon: ImagePlus,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Envio da foto de perfil',
        category: 'Meu Perfil',
        description: 'Em Meu Perfil, Alterar foto, escolha uma imagem PNG, JPG ou WebP do seu computador. Ela é reduzida automaticamente e guardada no armazenamento do sistema. Ao trocar ou remover a foto e salvar, a anterior é apagada para economizar espaço.'
      }
    ]
  },
  {
    version: 'v4.35.0',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.35.0: comentários das tarefas agora aceitam prints e PDFs, para comprovar que algo deu certo ou mostrar o que foi feito.',
    items: [
      {
        icon: ImagePlus,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Fotos e prints nos comentários',
        category: 'Chamados',
        description: 'No campo Comentar da tarefa, cole um print com Ctrl + V, arraste ou escolha arquivos (PNG, JPG, WebP, GIF ou PDF, até 6 por comentário). As imagens são reduzidas automaticamente, aparecem como miniaturas na linha do tempo e abrem em tela cheia ao clicar. Dá para enviar só o print, sem texto.'
      }
    ]
  },
  {
    version: 'v4.34.0',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.34.0: novo Relatório Completo em Excel na Gestão de Dados, com feedbacks, desempenho, análises 1:1, auditorias e chamados, por mês, por colaborador ou da equipe toda.',
    items: [
      {
        icon: FileSpreadsheet,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Relatório Completo (Excel)',
        category: 'Gestão de Dados',
        description: 'Em Exportar Dados, a opção Relatório Completo gera um .xlsx com as abas Resumo, Feedbacks, Desempenho, Análise 1-1, Auditorias QA e Chamados. O período pode ser um mês (ex.: novembro), um intervalo de datas ou todo o histórico, e o escopo é um colaborador, vários ou a equipe toda. Chamados saem só em aberto por padrão. Lê direto do servidor, sem o limite das telas.'
      }
    ]
  },
  {
    version: 'v4.33.1',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.33.1: o aviso de dias até a próxima alteração agora aparece na aba Escala Diária.',
    items: [
      {
        icon: CalendarDays,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Aviso visível na Escala Diária',
        category: 'Escalas',
        description: 'O aviso introduzido na v4.33.0 não aparecia porque estava ligado a uma tela sem uso. Ele agora é exibido na aba Escala Diária, acima do quadro de postos.'
      }
    ]
  },
  {
    version: 'v4.33.0',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.33.0: a Escala Diária agora avisa quantos dias faltam até a próxima alteração, que acontece nas primeiras férias de um colaborador.',
    items: [
      {
        icon: CalendarDays,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Aviso de validade da Escala Diária',
        category: 'Escalas',
        description: 'A aba Escala Diária mostra um aviso com a contagem de dias até a próxima alteração. A escala padrão vale até o início das primeiras férias de um colaborador, lidas da Escala de Férias.'
      }
    ]
  },
  {
    version: 'v4.32.3',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.32.3: correção para que o cargo Apoio consiga adicionar links e categorias na Central de Links, em Configurações.',
    items: [
      {
        icon: Compass,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Apoio gerencia a Central de Links',
        category: 'Configurações',
        description: 'Usuários com cargo Apoio que têm acesso a Configurações agora conseguem adicionar, editar e remover links e categorias da Central de Links. Antes, as regras de segurança bloqueavam a gravação e eles só podiam visualizar.'
      }
    ]
  },
  {
    version: 'v4.32.2',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.32.2: comentários e atualizações de status aceitam formatação básica (negrito, itálico, sublinhado, riscado, código e listas) para facilitar a leitura.',
    items: [
      {
        icon: FileText,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Formatação nos comentários',
        category: 'Relatórios',
        description: 'Nos comentários de iniciar, suspender, cancelar e encerrar tarefas (e nos comentários do chamado) use **negrito**, *itálico*, ++sublinhado++, ~~riscado~~, `código` e listas com "- ". Eles aparecem formatados na linha do tempo e no Parecer oficial. HTML, imagens e títulos continuam bloqueados.'
      }
    ]
  },
  {
    version: 'v4.32.1',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.32.1: o botão Formatar com IA ganhou o logo e a cor da Claude e agora também aparece no comentário de mudança de status da tarefa.',
    items: [
      {
        icon: Sparkles,
        iconColor: 'text-orange-500 bg-orange-500/10 border-orange-500/20',
        title: 'Formatar com IA no status da tarefa',
        category: 'Relatórios',
        description: 'Ao iniciar, suspender, cancelar ou encerrar uma tarefa, o campo de comentário tem o botão Formatar com IA para organizar o texto da atualização em Markdown, com Desfazer. O botão agora usa o logo e o laranja da Claude.'
      }
    ]
  },
  {
    version: 'v4.32.0',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.32.0: o formulário de solicitações foi refeito (Editar agora abre com os dados preenchidos), prints podem ser colados e anexados com miniatura e tela cheia, e um botão formata o texto em Markdown com IA.',
    items: [
      {
        icon: Layout,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Formulário de solicitações refeito',
        category: 'Relatórios',
        description: 'Ao clicar em Editar, o formulário abre com tudo o que já estava salvo, em vez de vir em branco. O layout agora tem o essencial à esquerda (título, descrição, anexos) e os detalhes à direita (tipo, prioridade, prazo, responsável e quem acompanha), com aviso antes de descartar o que foi escrito. Ctrl + Enter salva.'
      },
      {
        icon: FileText,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Anexos com miniatura e tela cheia',
        category: 'Relatórios',
        description: 'Cole um print com Ctrl + V, arraste ou escolha arquivos (imagem ou PDF, até 6 por solicitação). As imagens são reduzidas automaticamente antes do envio. No chamado aparecem como miniaturas; clique para ver em tela cheia, com setas para trocar de imagem. Descrições longas ficam recolhidas com o botão Ver descrição completa.'
      },
      {
        icon: Sparkles,
        iconColor: 'text-violet-500 bg-violet-500/10 border-violet-500/20',
        title: 'Formatar com IA',
        category: 'Relatórios',
        description: 'Escreva o texto corrido na descrição ou em um comentário e clique em Formatar com IA: o Claude Haiku organiza em listas, negrito e código sem mudar o conteúdo. Dá para desfazer em seguida.'
      }
    ]
  },
  {
    version: 'v4.31.0',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.31.0: a Home virou a Central de Links dentro de Meu Espaço, continua sendo a primeira tela após o login e os grupos têm ordem configurável e a Auditoria Terceirizada ganha a classificação Serviços Adicionais.',
    items: [
      {
        icon: Compass,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Central de Links em Meu Espaço',
        category: 'Menu',
        description: 'A seção Início deixou de existir. Os links dos sistemas ficam na Central de Links, o primeiro item de Meu Espaço, e é essa a tela que abre sempre que você entra na plataforma, com a mensagem de boas-vindas.'
      },
      {
        icon: FolderPlus,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Ordem dos grupos escolhida por você',
        category: 'Configurações',
        description: 'Em Configurações > Central de Links, as setas ao lado de cada categoria mudam a ordem em que os grupos aparecem para toda a equipe (por exemplo, Atendimento, Base de Conhecimento, Consultas Auxiliares e depois Ferramentas e Atalhos Gerais). Links sem categoria ficam sempre no fim, em Outros.'
      },
      {
        icon: Headphones,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Serviços Adicionais na Auditoria Terceirizada',
        category: 'Auditoria Terceirizada',
        description: 'Nova classificação "Serviços Adicionais" em Processo Realizado, disponível no lançamento, na edição, no filtro de processos, no gráfico e na importação CSV.'
      }
    ]
  },
  {
    version: 'v4.30.1',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.30.1: férias de 15 dias agora exigem informar o mês dos outros 15 dias.',
    items: [
      {
        icon: CalendarDays,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Férias de 15 dias em dois meses',
        category: 'Escalas',
        description: 'Ao marcar 15 dias, é obrigatório informar o outro mês dos 15 dias restantes. Os dois períodos aparecem na escala e somam 30 dias.'
      }
    ]
  },
  {
    version: 'v4.30.0',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.30.0: leitores da Qualidade fora das listas da operação e escala de férias por mês.',
    items: [
      {
        icon: Filter,
        iconColor: 'text-violet-500 bg-violet-500/10 border-violet-500/20',
        title: 'Leitores da Qualidade fora das listas',
        category: 'Hub da Equipe',
        description: 'Quem tem acesso apenas para visualizar (nível Qualidade) não aparece mais nas avaliações, escalas, rankings, feedbacks e demais listas. No Hub da Equipe há um novo filtro "Somente Leitores" para encontrá-los.'
      },
      {
        icon: CalendarDays,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Férias por mês',
        category: 'Escalas',
        description: 'Na escala de férias basta informar o mês e se serão 15 ou 30 dias, sem datas de início e fim.'
      }
    ]
  },
  {
    version: 'v4.29.3',
    date: 'Dezembro 2026',
    isCurrent: false,
    tag: '',
    summary: 'Versão v4.29.3: busca na lista de links, edição que volta ao topo e menus que lembram se estavam recolhidos.',
    items: [
      {
        icon: Compass,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Busca e edição mais rápidas na Central de Links',
        category: 'Configurações',
        description: 'A lista de links cadastrados ganhou busca por nome, endereço ou categoria, com contagem de resultados. Ao clicar em Editar, a tela volta ao topo e o cursor vai direto ao nome do serviço.'
      },
      {
        icon: Layout,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Menus lembram o que você recolheu',
        category: 'Navegação',
        description: 'A seção Início (Home) agora abre expandida como as demais. Se você recolher alguma seção do menu lateral, ela continua recolhida depois de atualizar a página. A escolha fica salva no navegador.'
      }
    ]
  },
  {
    version: 'v4.29.2',
    date: 'Dezembro 2026',
    summary: 'Correção v4.29.2: o botão flutuante deixou de bloquear cliques nos botões de editar e excluir perto do canto da tela.',
    items: [
      {
        icon: MessageSquare,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Cliques bloqueados pelo botão flutuante',
        category: 'Correção',
        description: 'Uma área invisível acima do botão de chat e ramais interceptava cliques, e botões de editar e excluir próximos ao canto só respondiam em um ponto específico. Agora toda a área da página responde normalmente.'
      }
    ]
  },
  {
    version: 'v4.29.1',
    date: 'Dezembro 2026',
    summary: 'Versão v4.29.1: a Home fica fixada no topo do menu lateral.',
    items: [
      {
        icon: Compass,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Home sempre no topo',
        category: 'Navegação',
        description: 'A Home é o primeiro item do menu e não pode ser movida nem tirada do topo, mesmo em Personalizar menu. As demais seções e telas continuam livres para reordenar.'
      }
    ]
  },
  {
    version: 'v4.29.0',
    date: 'Dezembro 2026',
    summary: 'Versão v4.29.0: nova tela Home, uma central de acesso a todos os sistemas que o suporte usa no dia a dia.',
    items: [
      {
        icon: Compass,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Home: central de links do setor',
        category: 'Navegação',
        description: 'Ao entrar, você vê "Bem-vindo, seu nome" e cartões com o ícone e o nome de cada plataforma, agrupados por categoria, com busca e filtro. Um clique abre o sistema em uma nova aba. Segue o tema e o efeito 3D ou Flat.'
      },
      {
        icon: FolderPlus,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Cadastro de links e categorias',
        category: 'Configurações',
        description: 'Em Configurações > Central de Links dá para criar categorias e adicionar links com nome, endereço, categoria e ícone (automático do site, da lista ou por endereço de imagem).'
      }
    ]
  },
  {
    version: 'v4.28.0',
    date: 'Novembro 2026',
    summary: 'Versão v4.28.0: você escolhe se ícones e botões aparecem em 3D ou em um visual flat elegante.',
    items: [
      {
        icon: Layers,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Efeito 3D ou Flat',
        category: 'Aparência',
        description: 'Novo seletor "3D | Flat" ao lado do tema, no topo das telas (também na busca Ctrl + K, em Aparência). A escolha fica salva no navegador. O padrão continua 3D.'
      },
      {
        icon: Palette,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Flat trabalhado, não só liso',
        category: 'Aparência',
        description: 'Ícones viram tiles chapados com contorno fino e halo suave no hover. Botões ficam com cor chapada, aro interno translúcido, sombra difusa ao passar o mouse e leve compressão ao clicar. Gráficos, cartões de KPI e o botão flutuante também perdem o relevo.'
      }
    ]
  },
  {
    version: 'v4.27.0',
    date: 'Novembro 2026',
    summary: 'Versão v4.27.0: o formulário de solicitações passa a pedir o protocolo ou ID a analisar e o nome completo do cliente impactado.',
    items: [
      {
        icon: FileText,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Protocolo ou ID na solicitação',
        category: 'Solicitações',
        description: 'Nova pergunta "É necessário analisar um protocolo ou ID?". Respondendo Sim, abre o campo para informar o protocolo ou ID, que passa a aparecer no detalhe do chamado.'
      },
      {
        icon: User,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Nome completo do cliente impactado',
        category: 'Solicitações',
        description: 'Ao marcar que houve impacto no cliente, é obrigatório informar o nome completo (nome e sobrenome). O nome aparece no detalhe e no resumo copiado do chamado.'
      }
    ]
  },
  {
    version: 'v4.26.0',
    date: 'Novembro 2026',
    summary: 'Versão v4.26.0: a Análise QA do time passa a barrar protocolos que já foram auditados.',
    items: [
      {
        icon: ShieldCheck,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Protocolo duplicado na auditoria',
        category: 'Qualidade',
        description: 'Ao digitar o protocolo em uma nova auditoria, o sistema confere se ele já foi analisado. Se já existir, mostra quando, de quem e por quem foi auditado, e bloqueia o salvamento. A comparação ignora "#", espaços e maiúsculas.'
      }
    ]
  },
  {
    version: 'v4.25.0',
    date: 'Novembro 2026',
    summary: 'Versão v4.25.0: o agente de IA ganha nome e rosto, o Atlas Bot, e passa a entregar só os dados pedidos, em relatórios organizados e sem conversa.',
    items: [
      {
        icon: Sparkles,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Atlas Bot, Agente de IA Hubdesk',
        category: 'Assistente de IA',
        description: 'O chat agora é o Atlas Bot: um robô de headset que sustenta o globo (como o Titã Atlas) com a marca do Hubdesk no peito. O nome e o avatar aparecem no botão flutuante, no cabeçalho e nas mensagens, nos três temas e no celular.'
      },
      {
        icon: FileText,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Só dados, sem conversa',
        category: 'Assistente de IA',
        description: 'O Atlas Bot coleta e entrega: abre com "Relatório solicitado:", mostra Período, Filtros, tabelas, Fonte e Limitações, e não escreve insights, recomendações nem "Próximo passo". Dado inexistente vira "Dado não encontrado" e assunto fora do Hubdesk recebe só "Fora do escopo". Análise só sai se você pedir de forma explícita.'
      },
      {
        icon: Palette,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Imagem do personagem',
        category: 'Identidade',
        description: 'A imagem do Atlas Bot fica em public/atlas-bot.svg (vetor, qualquer tamanho), gerada pelo mesmo desenho usado no chat.'
      }
    ]
  },
  {
    version: 'v4.24.2',
    date: 'Novembro 2026',
    summary: 'Versão v4.24.2: o chat da IA ganha o selo "Powered by Claude AI", pode ser redimensionado e pode virar uma janela flutuante que fica por cima de tudo.',
    items: [
      {
        icon: Sparkles,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Selo "Powered by Claude AI"',
        category: 'Assistente de IA',
        description: 'O cabeçalho do chat mostra o logo da Claude e o selo "Powered by Claude AI", fixo e legível nos três temas.'
      },
      {
        icon: Layout,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Chat redimensionável',
        category: 'Assistente de IA',
        description: 'Arraste a alça do canto superior esquerdo para aumentar ou diminuir o chat (ou use as setas do teclado). Duplo clique ou Enter restaura o tamanho padrão. O tamanho escolhido fica salvo neste navegador e sempre cabe na tela.'
      },
      {
        icon: Layers,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Janela flutuante (Picture-in-Picture)',
        category: 'Assistente de IA',
        description: 'O botão do cabeçalho leva o chat para uma janela pequena que fica sempre por cima das outras, até de outros programas, com o mesmo tema do painel. A conversa continua de onde parou e "Voltar ao painel" (ou fechar a janela) traz o chat de volta. Disponível no Chrome e no Edge.'
      }
    ]
  },
  {
    version: 'v4.24.1',
    date: 'Novembro 2026',
    summary: 'Correção v4.24.1: o assistente de IA passa a conseguir ler o banco de dados e os lembretes da Agenda voltam a poder abrir a conexão do servidor.',
    items: [
      {
        icon: Zap,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Assistente com acesso ao banco',
        category: 'Assistente de IA',
        description: 'O servidor usava um jeito antigo de abrir a conexão com o banco, que não existe mais na versão instalada, e o chat respondia que estava sem acesso. A conexão foi refeita e agora é testada de verdade.'
      },
      {
        icon: Bell,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Lembretes da Agenda',
        category: 'Agenda',
        description: 'A função dos lembretes por DM tinha o mesmo problema de conexão e foi corrigida junto.'
      }
    ]
  },
  {
    version: 'v4.24.0',
    date: 'Novembro 2026',
    summary: 'Versão v4.24.0: o assistente de IA agora usa o Claude e lê todos os dados do banco (somente leitura) para montar os relatórios que a gestão pedir.',
    items: [
      {
        icon: Sparkles,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Chat com o Claude',
        category: 'Assistente de IA',
        description: 'O chat e a análise de desempenho passam a usar o Claude, da Anthropic, no lugar do Gemini. As respostas ficam mais completas e o contexto das instruções é reaproveitado entre as perguntas.'
      },
      {
        icon: FileText,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Relatórios com todos os dados',
        category: 'Assistente de IA',
        description: 'O assistente consulta o banco por conta própria: equipe, avaliações, chamados, escalas, agenda, KPIs e Smart Pre. Peça relatórios por período, rankings e comparações. Cada resposta mostra, no rodapé, o que foi consultado.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Somente leitura e sem segredos',
        category: 'Segurança',
        description: 'A IA só consegue ler: não grava, altera nem apaga nada. Senhas, tokens, chaves e links de webhook aparecem ocultos para ela. O acesso continua exclusivo da gestão, com limite de uso por minuto.'
      }
    ]
  },
  {
    version: 'v4.23.1',
    date: 'Novembro 2026',
    summary: 'Correção v4.23.1: relatos do Smart Pre podem ser editados e excluídos, e o detalhe do cliente ficou mais fácil de usar com muitos atendimentos.',
    items: [
      {
        icon: Edit2,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Editar e Excluir Relatos no Smart Pre',
        category: 'Smart Pre',
        description: 'Cada relato do cliente ganhou os botões de editar e excluir (com confirmação). O relato editado mostra quem alterou e quando. Quem só consulta continua sem esses botões.'
      },
      {
        icon: Layout,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Detalhe do Cliente com Muitos Atendimentos',
        category: 'Smart Pre',
        description: 'O campo de novo relato fica no topo e os relatos aparecem do mais novo ao mais antigo, de 5 em 5, com busca por texto ou autor e "Ver relato completo" nos textos longos. Os protocolos mostram os 4 mais recentes, com filtro (Todos, Em aberto, Finalizados) e "Mostrar todos". Os dados do cliente ficam fixos ao lado ao rolar.'
      }
    ]
  },
  {
    version: 'v4.23.0',
    date: 'Novembro 2026',
    summary: 'Versão v4.23.0: eventos da Agenda passam a enviar lembretes por DM no Discord, 15 minutos antes e no horário de início.',
    items: [
      {
        icon: Bell,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Lembretes de Eventos por DM',
        category: 'Agenda',
        description: 'Ao criar ou editar um evento, a opção "Enviar lembretes na DM do Discord" avisa o organizador e os convidados que não recusaram 15 minutos antes e no horário de início. Reagendar libera os lembretes de novo. Pode ser desligado por tipo em Configurações > Notificações.'
      }
    ]
  },
  {
    version: 'v4.22.0',
    date: 'Novembro 2026',
    summary: 'Versão v4.22.0: cinco níveis de acesso (Supervisor, Líder, Apoio, Operacional e Qualidade) separados do cargo, tour guiado do nível Qualidade, menu lateral mais compacto com "Mais opções" e seletor de tema translúcido e animado.',
    items: [
      {
        icon: ShieldCheck,
        iconColor: 'text-violet-500 bg-violet-500/10 border-violet-500/20',
        title: 'Níveis de Acesso Separados do Cargo',
        category: 'Permissões',
        description: 'O cargo continua sendo texto livre e o nível de acesso passa a ser escolhido à parte (Supervisor, Líder, Apoio, Operacional ou Qualidade), no Hub da Equipe e nos modais de cadastro. Quem não tem nível definido mantém o acesso atual, derivado do cargo. O Supervisor é o único que cadastra, inativa e altera níveis, e o último Supervisor ativo não pode ser rebaixado.'
      },
      {
        icon: Lock,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Qualidade com Acesso Somente de Visualização',
        category: 'Permissões',
        description: 'O nível Qualidade enxerga todas as telas, mas não cria, edita nem exclui nada; a matriz de permissões não concede edição a ele. A única edição liberada é o próprio perfil. As regras do Firestore reforçam isso no servidor, e o Líder deixa de alterar níveis, matriz de permissões, metas, processos de QA e integrações.'
      },
      {
        icon: Sparkles,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Tour Guiado do Nível Qualidade',
        category: 'Tour Guiado',
        description: 'Roteiro próprio que apresenta os 16 módulos que a Qualidade acompanha e como cada um funciona, com um passo dedicado e um selo "Somente visualização" avisando que o acesso é só de consulta. Abre no primeiro acesso e pode ser revisto em Mais opções, Tour guiado.'
      },
      {
        icon: Layout,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Menu Lateral Mais Compacto',
        category: 'Interface',
        description: 'Senha, Personalizar menu e Tour guiado ficam recolhidos em "Mais opções", no fundo do menu, e só aparecem ao clicar (sempre começam fechados). O topo com logo e botão de recolher ficou mais baixo, dando mais espaço às telas. No celular, o rodapé segue a mesma ideia.'
      },
      {
        icon: Palette,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Seletor de Tema Animado',
        category: 'Interface',
        description: 'O seletor de tema ganhou fundo translúcido com desfoque, destaque que desliza entre Claro, Morno e Escuro e ícones com leve efeito 3D. A animação respeita a preferência do sistema por menos movimento.'
      }
    ]
  },
  {
    version: 'v4.21.2',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Versão Anterior',
    summary: 'Correção v4.21.2: colaboradores voltam a conseguir marcar feedbacks e 1:1 como lidos, a checagem de cargo nas regras ignora maiúsculas e espaços, e a Agenda mostra o erro real ao salvar.',
    items: [
      {
        icon: CheckCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Marcar como Lido Voltou a Funcionar',
        category: 'Feedbacks',
        description: 'As regras do Firestore negavam a confirmação de leitura porque o app grava também quem leu e quando. Agora a ciência de feedbacks e do 1:1 mensal é aceita para o colaborador avaliado.'
      },
      {
        icon: Lock,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Cargo Sem Diferença de Maiúsculas',
        category: 'Permissões',
        description: 'Cargos como "gestor" ou "Gestor " passam a valer como Gestor nas regras do servidor.'
      },
      {
        icon: Calendar,
        iconColor: 'text-violet-500 bg-violet-500/10 border-violet-500/20',
        title: 'Erro Claro ao Salvar na Agenda',
        category: 'Agenda',
        description: 'A mensagem só aponta falta de permissão quando o Firestore recusou de fato; outros erros mostram o motivo real.'
      }
    ]
  },
  {
    version: 'v4.21.1',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Versão Anterior',
    summary: 'Correção v4.21.1: a tela de contatos obrigatórios deixa de reaparecer a cada login para contas fora da tabela de equipe.',
    items: [
      {
        icon: Phone,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Contatos Obrigatórios Não Reaparecem',
        category: 'Perfil',
        description: 'No login, o cadastro passa a ser procurado também pelo uid. Quem já preencheu telefone, ramal e e-mail de contato não precisa preencher de novo a cada acesso.'
      }
    ]
  },
  {
    version: 'v4.21.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Versão Anterior',
    summary: 'Versão v4.21.0: perfil personalizável (fundo da tela, patterns coloridos, cor de destaque e frase de status), nova Agenda com convites por DM no Discord e dois cartões novos no Meu Desempenho (Férias e Agenda).',
    items: [
      {
        icon: Palette,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Perfil com a Sua Cara',
        category: 'Perfil',
        description: 'Novo botão Personalizar Perfil: fundo da tela (degradês ou imagem HTTPS), 11 patterns coloridos, cor de destaque, cartões translúcidos e uma frase de status abaixo do nome.'
      },
      {
        icon: Calendar,
        iconColor: 'text-violet-500 bg-violet-500/10 border-violet-500/20',
        title: 'Agenda de Eventos',
        category: 'Agenda',
        description: 'A Gestão marca eventos e escolhe os participantes. Cada convidado confirma ou recusa na tela de Agenda. Mudar data ou horário zera as respostas, e o modal avisa conflitos de horário.'
      },
      {
        icon: MessageSquare,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Convite por DM no Discord',
        category: 'Discord',
        description: 'Quem for marcado recebe uma DM do Bot com título, data, horário e local, avisando para entrar na Agenda e confirmar ou recusar. Há também aviso de reagendamento.'
      },
      {
        icon: CalendarDays,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Cartões de Férias e Agenda',
        category: 'Meu Desempenho',
        description: 'Dois cartões novos: Minhas Férias 2027 (período, dias restantes e total) e Eventos na Agenda (próximo evento e convites a responder).'
      }
    ]
  },
  {
    version: 'v4.20.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Versão Anterior',
    summary: 'Versão v4.20.0: feedbacks antigos deixam de sumir nos filtros, contatos obrigatórios passam a incluir o e-mail, o Discord ganha botão de ativar/desativar o Bot na DM (ID vinculado só pela Gestão) e chegam a Escala de Férias 2027 e o dashboard analítico reformulado.',
    items: [
      {
        icon: Filter,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Feedbacks Antigos Não Somem Mais',
        category: 'Gestão de Dados',
        description: 'Ao filtrar por colaborador, a Gestão de Dados busca todo o histórico dele. Sem colaborador, aparece um aviso quando só os mais recentes estão carregados, com o botão "Carregar mais antigos". O relatório do colaborador também mostra o histórico completo.'
      },
      {
        icon: Phone,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'E-mail de Contato Obrigatório',
        category: 'Perfil',
        description: 'Quem entra sem Telefone/WhatsApp, Ramal ou e-mail de contato precisa preencher os três na tela de cadastro para continuar usando a plataforma.'
      },
      {
        icon: MessageSquare,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Notificações do Bot na DM',
        category: 'Discord',
        description: 'Em Meu Perfil, o ID do Discord passa a ser somente leitura e um botão (bot com check ou bloqueio) ativa ou desativa os avisos por DM. Só a Gestão vincula ou altera o ID, em Editar Colaborador.'
      },
      {
        icon: Calendar,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Escala de Férias 2027',
        category: 'Escalas',
        description: 'Planejamento anual com linha do tempo, cobertura por turno e conflitos. A edição é restrita à Gestão.'
      },
      {
        icon: BarChart3,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Dashboard Analítico Reformulado',
        category: 'Dashboard',
        description: 'Visão geral reescrita com novos cartões e gráficos, ajustes nos KPIs do Setor e lançamento de demanda diária em modal.'
      }
    ]
  },
  {
    version: 'v4.19.4',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Versão Anterior',
    summary: 'Correção v4.19.4: a Escala Diária voltou a salvar (o documento passou do limite de 1 MB do Firestore por guardar a foto de cada colaborador), a barra lateral perdeu a tag de versão e os KPIs do Setor ganharam um atalho para a Analítica 3M.',
    items: [
      {
        icon: CalendarDays,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Escala Diária Volta a Salvar',
        category: 'Escalas',
        description: 'Cada alocação passa a guardar apenas id, nome, turno e função, sem a foto do colaborador. Isso evita o erro de documento acima de 1 MB e vale também para a Escala de Plantão.'
      },
      {
        icon: Layout,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Barra Lateral Mais Limpa',
        category: 'Interface',
        description: 'A tag de versão que ficava ao lado do título HUBDESK foi removida.'
      },
      {
        icon: Target,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Atalho para a Analítica 3M',
        category: 'KPIs do Setor',
        description: 'Novo botão com a logo da Analítica 3M no cabeçalho dos KPIs do Setor, que abre a plataforma em nova aba.'
      }
    ]
  },
  {
    version: 'v4.19.3',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Versão Anterior',
    summary: 'Correção v4.19.3: o modelo da IA deixa de ser fixo no código. O servidor escolhe o primeiro modelo do Gemini disponível e aceita a variável GEMINI_MODEL, já que o gemini-2.5-flash foi aposentado para contas novas.',
    items: [
      {
        icon: RefreshCw,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Modelo da IA Automático',
        category: 'Inteligência Artificial',
        description: 'O servidor tenta os modelos em ordem (gemini-3.8-flash, gemini-3-flash e gemini-2.5-flash), pula os que o Google aposentou e lembra o que funcionou. O chat e a análise de desempenho voltam a responder.'
      },
      {
        icon: Sliders,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Variável GEMINI_MODEL',
        category: 'Inteligência Artificial',
        description: 'Opcional na Vercel: define o modelo preferido sem alterar o código. Quando o Google trocar de modelo novamente, basta atualizar a variável.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Compatível com Modelos Novos',
        category: 'Estabilidade',
        description: 'Se um modelo recusar o parâmetro de raciocínio interno, a chamada é repetida sem ele em vez de falhar. Quando nenhum modelo está disponível, o chat orienta o que configurar.'
      }
    ]
  },
  {
    version: 'v4.19.2',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Versão Anterior',
    summary: 'Correção v4.19.2: o servidor passa a conferir a chave do Gemini antes de usá-la e explica no chat quando o valor salvo está errado (aspas curvas, espaços ou texto junto).',
    items: [
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Conferência da Chave da IA',
        category: 'Inteligência Artificial',
        description: 'O valor de GEMINI_API_KEY é limpo (espaços e aspas nas pontas) e validado antes de chamar a IA. Se houver caractere inválido ou tamanho incomum, o chat avisa o que corrigir e mostra a posição do problema, sem expor a chave.'
      },
      {
        icon: Sliders,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Erro de Cabeçalho Traduzido',
        category: 'Inteligência Artificial',
        description: 'O erro técnico "Cannot convert argument to a ByteString" passa a ser explicado como chave com caractere inválido, com o passo a passo para colar só a chave no Vercel.'
      }
    ]
  },
  {
    version: 'v4.19.1',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.19.1: o chat de IA passa a mostrar o motivo exato de cada erro e os prompts foram reescritos para respostas curtas e precisas.',
    items: [
      {
        icon: ShieldCheck,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Erros da IA Explicados',
        category: 'Inteligência Artificial',
        description: 'Em vez de uma mensagem genérica, o chat mostra o que aconteceu (chave não configurada ou recusada, cota esgotada, IA sobrecarregada, resposta bloqueada, entre outros), o que fazer e um detalhe técnico curto, sem expor chaves.'
      },
      {
        icon: Sparkles,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Respostas Mais Precisas e Resumidas',
        category: 'Inteligência Artificial',
        description: 'Novos prompts: resposta começa pela conclusão, cita números, nomes e períodos, usa só os dados enviados, assume a data de hoje e termina com o próximo passo. A análise de desempenho vem em três blocos curtos.'
      },
      {
        icon: RefreshCw,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Tentar Novamente sem Duplicar',
        category: 'Inteligência Artificial',
        description: 'O botão Tentar novamente aparece só em erros temporários e não repete mais a pergunta na conversa.'
      }
    ]
  },
  {
    version: 'v4.19.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.19.0: botão flutuante único com as opções Ramais e Chat IA e novo chat com o assistente, no estilo do projeto.',
    items: [
      {
        icon: Zap,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Botão Flutuante com Duas Opções',
        category: 'Navegação',
        description: 'O botão no canto inferior direito abre duas bolinhas: Ramais e Chat IA. Quem não é da gestão vê só os ramais, que abrem direto.'
      },
      {
        icon: Sparkles,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Novo Chat com o Assistente',
        category: 'Inteligência Artificial',
        description: 'Visual renovado, sugestões de perguntas, respostas formatadas (listas, títulos e tabelas), indicador de digitação, botão de copiar, nova conversa e tentar novamente em caso de erro. A conversa continua ao minimizar.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Contexto Dentro do Limite',
        category: 'Estabilidade',
        description: 'O chat envia só os dados essenciais (colaboradores, avaliações recentes e KPIs) e limita o histórico, para caber nas regras de segurança da IA sem dar erro.'
      }
    ]
  },
  {
    version: 'v4.18.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.18.0: reforço de segurança. As rotas de IA agora exigem login e perfil da gestão, têm limite de uso e de tamanho, e o site passou a enviar cabeçalhos de proteção.',
    items: [
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'IA Protegida por Login',
        category: 'Segurança',
        description: 'O chat e a análise de desempenho com IA só respondem a usuários logados com perfil da gestão. Antes, qualquer pessoa que conhecesse o endereço podia usar a cota da IA.'
      },
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Limites de Uso',
        category: 'Segurança',
        description: 'Até 20 chamadas por minuto por usuário e tamanhos máximos para mensagem, histórico e dados enviados, com mensagens claras quando o limite é atingido.'
      },
      {
        icon: Sliders,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Cabeçalhos de Segurança',
        category: 'Segurança',
        description: 'O site passa a bloquear a exibição dentro de outras páginas e a limitar o acesso a câmera, microfone e localização.'
      },
      {
        icon: Lock,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Segredos Fora do Git',
        category: 'Segurança',
        description: 'O arquivo .env deixou de ser versionado e entrou no .gitignore, e a chave do Gemini passa a ser lida só da variável do servidor.'
      }
    ]
  },
  {
    version: 'v4.17.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.17.0: comentários em tarefas avisam por DM no Discord o solicitante e o responsável, com o texto, e a tabela de Tarefas e Relatórios ganhou responsável, última alteração, ordenação e mais filtros.',
    items: [
      {
        icon: MessageSquare,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'DM com o Comentário',
        category: 'Notificações',
        description: 'Cada novo comentário em uma tarefa gera uma DM no Discord, com o texto, para o solicitante e para o responsável. Quem escreveu não recebe a própria DM.'
      },
      {
        icon: User,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Responsável e Última Alteração',
        category: 'Tarefas & Relatórios',
        description: 'A tabela mostra o responsável de cada tarefa (ou Fila da liderança) e a data e hora da última alteração, com há quanto tempo e quem fez. Tarefas abertas paradas há mais de 24h ficam em destaque.'
      },
      {
        icon: Filter,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Ordenação e Filtros',
        category: 'Tarefas & Relatórios',
        description: 'Ordene clicando nos cabeçalhos (SLA, abertura, última alteração, status, prioridade e responsável) ou pelo seletor, filtre por responsável (inclusive Atribuídos a mim e Sem responsável) e busque pelo nome dele.'
      },
      {
        icon: CheckCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Tabela Mais Ágil',
        category: 'Tarefas & Relatórios',
        description: 'Lista paginada de 50 em 50, contador de resultados, navegação por teclado nas linhas e botões de ação que não abrem a linha duas vezes.'
      }
    ]
  },
  {
    version: 'v4.16.1',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.16.1: a linha do tempo do modal de tarefas ganhou seletor de ordem, do mais antigo ao mais recente ou o inverso.',
    items: [
      {
        icon: History,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Ordem da Linha do Tempo',
        category: 'Tarefas & Relatórios',
        description: 'Novos botões Antigos e Recentes na seção Atividade do chamado para alternar a ordem de eventos e comentários. A escolha fica salva no navegador e vale para todos os chamados.'
      }
    ]
  },
  {
    version: 'v4.16.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.16.0: o modal de visualização de tarefas foi redesenhado em duas colunas, com linha do tempo unificada, campo de envio único, barra lateral de detalhes e correções de vários bugs.',
    items: [
      {
        icon: Layout,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Modal em Duas Colunas',
        category: 'Tarefas & Relatórios',
        description: 'Descrição, parecer oficial e atividade à esquerda; responsável, prioridade, SLA, setor, solicitante e visualizadores na barra lateral, com atalhos Assumir, Iniciar, Suspender e Resolver.'
      },
      {
        icon: History,
        iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        title: 'Linha do Tempo Unificada',
        category: 'Tarefas & Relatórios',
        description: 'Abertura, atribuições, mudanças de status, visualizadores e comentários na mesma lista, com datas no passo a passo e aviso de chamado parado.'
      },
      {
        icon: MessageSquare,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Campo de Envio Único',
        category: 'Tarefas & Relatórios',
        description: 'Abas Comentário e Parecer e encerramento no mesmo lugar, com status junto. Encerrar ou suspender exige o parecer, e o rascunho fica salvo no navegador.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Correções',
        category: 'Estabilidade',
        description: 'Setas não trocam de chamado enquanto você digita, clicar fora fecha o modal, o parecer não duplica, comentários simultâneos não se apagam, o prazo não desloca o dia e o parecer aparece uma só vez.'
      }
    ]
  },
  {
    version: 'v4.15.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.15.0: nova aba Atendimentos no Smart Pre, com o consolidado de todos os protocolos, em aberto e finalizados.',
    items: [
      {
        icon: FileText,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Aba Atendimentos',
        category: 'Smart Pre',
        description: 'Terceira aba ao lado de Dashboard e Clientes, com todos os protocolos registrados de todos os clientes, do mais recente ao mais antigo, e acesso direto ao detalhe do cliente.'
      },
      {
        icon: Filter,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Filtros e Contadores',
        category: 'Smart Pre',
        description: 'Cartões de total, em aberto e finalizados, pílulas de situação e filtros por classificação, encerramento e busca por protocolo, cliente ou descrição.'
      }
    ]
  },
  {
    version: 'v4.14.1',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Correção v4.14.1: protocolos do Smart Pre agora aceitam datas de abertura retroativas, inclusive anteriores à adesão do cliente.',
    items: [
      {
        icon: Calendar,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Atendimentos Retroativos',
        category: 'Smart Pre',
        description: 'Removida a regra que impedia abrir protocolo antes da data de adesão do cliente. Agora é possível lançar atendimentos antigos do ERP, de meses ou de anos anteriores. Datas futuras continuam bloqueadas.'
      },
      {
        icon: Activity,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Indicadores Preservados',
        category: 'Smart Pre',
        description: 'O tempo médio entre adesão e primeiro atendimento ignora protocolos anteriores à adesão, sem distorcer a média; os demais indicadores contam o protocolo normalmente.'
      }
    ]
  },
  {
    version: 'v4.14.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.14.0: a classificação de abertura dos protocolos do Smart Pre ganhou a opção Feedback, o campo "Outro" pede a descrição e o seletor foi redesenhado com mini pílulas.',
    items: [
      {
        icon: MessageSquare,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Classificação Feedback',
        category: 'Smart Pre',
        description: 'Nova classificação de abertura "Feedback" para registrar retornos espontâneos dos clientes, também disponível no filtro da lista.'
      },
      {
        icon: Edit2,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Outro com Descrição',
        category: 'Smart Pre',
        description: 'Ao escolher "Outro", aparece o campo "Qual classificação?" (obrigatório). O texto informado é exibido no protocolo e no dashboard.'
      },
      {
        icon: Palette,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Seletor em Mini Pílulas',
        category: 'Interface',
        description: 'O dropdown de classificação foi redesenhado no estilo da plataforma: bordas mais arredondadas e opções em mini pílulas, fechando ao clicar fora ou com Esc.'
      }
    ]
  },
  {
    version: 'v4.13.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.13.0: o cadastro de clientes do Smart Pre ganhou campos separados para conexão, contrato, PPPoE, celular com máscara, e-mail e endereço.',
    items: [
      {
        icon: User,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Cadastro Completo do Cliente',
        category: 'Smart Pre',
        description: 'Novos campos: código da conexão e código do contrato (opcionais), username PPPoE, data de adesão, e-mail, cidade, bairro e complemento.'
      },
      {
        icon: Phone,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Celular com Máscara',
        category: 'Smart Pre',
        description: 'O celular é formatado enquanto se digita, no padrão (11) 99999-9999, e valida o DDD. O e-mail também é validado.'
      },
      {
        icon: Filter,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Busca e Detalhe Ampliados',
        category: 'Smart Pre',
        description: 'A busca encontra o cliente por conexão, contrato, username, e-mail e bairro, e o detalhe exibe todos os dados do cadastro.'
      }
    ]
  },
  {
    version: 'v4.12.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.12.0: a seção "Principal" saiu do menu lateral, suas telas foram realocadas e cada usuário agora pode personalizar o nome e a ordem das seções e a posição das telas.',
    items: [
      {
        icon: Layers,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Menu Reorganizado',
        category: 'Navegação',
        description: 'A seção "Principal" foi removida. Hub da Equipe, Organograma e Rankings da Equipe ficam na nova seção "Equipe", e Visão Geral KPIs passa para "Gestão & Sistema".'
      },
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Personalizar Menu',
        category: 'Personalização',
        description: 'Novo botão "Personalizar menu" no rodapé do menu lateral (e no menu do celular): renomeie as seções, mude a ordem delas, reposicione as telas e mova uma tela para outra seção. Há botão para restaurar o padrão.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Salvo por Usuário',
        category: 'Personalização',
        description: 'A personalização vale só para quem a fez e fica no perfil do colaborador (acompanha em outros aparelhos), com cópia local no navegador. Telas novas aparecem sozinhas na seção padrão e telas sem permissão não são listadas.'
      },
      {
        icon: MessageSquare,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Busca e Tour Acompanham o Menu',
        category: 'Navegação',
        description: 'A busca rápida (Ctrl+K) e o tour guiado seguem o menu personalizado, expandindo a seção onde cada tela está.'
      }
    ]
  },
  {
    version: 'v4.11.2',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.11.2: o painel de credenciais do EasyAuth no Smart Pre passa a abrir como popover flutuante, sem empurrar o título e os demais elementos do cabeçalho.',
    items: [
      {
        icon: Layers,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Credenciais em Popover Flutuante',
        category: 'Smart Pre',
        description: 'Ao clicar em "Ver credenciais", o painel flutua sobre a página em vez de aumentar a altura do cabeçalho, mantendo o título e os outros elementos no lugar.'
      },
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Fechamento Rápido',
        category: 'Usabilidade',
        description: 'O painel fecha ao clicar fora dele, ao apertar Esc ou ao clicar novamente em "Ver credenciais".'
      }
    ]
  },
  {
    version: 'v4.11.1',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.11.1: a tela Smart Pre ganha um atalho para o portal EasyAuth (autenticação dos clientes) e um painel para copiar as credenciais de acesso sem exibir a senha.',
    items: [
      {
        icon: Layers,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Atalho para o Portal EasyAuth',
        category: 'Smart Pre',
        description: 'Botão com a logo da EasyAuth no cabeçalho do Smart Pre que abre o portal de autenticação dos clientes em uma nova aba.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Ver Credenciais com Senha Oculta',
        category: 'Segurança',
        description: 'Opção "Ver credenciais" abaixo do botão: e-mail e senha com botão de copiar. A senha nunca é exibida na tela. As credenciais ficam no Firestore (não no código do site), legíveis pela equipe do Smart Pre e editáveis apenas pela gestão.'
      }
    ]
  },
  {
    version: 'v4.11.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.11.0: o Smart Pre passa a cadastrar o cliente apenas com os dados da instalação e a registrar os atendimentos como protocolos, com situação, classificação de abertura e encerramento. A dashboard é calculada a partir dos protocolos.',
    items: [
      {
        icon: Layers,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Cadastro Simples e Protocolos de Atendimento',
        category: 'Smart Pre',
        description: 'O cadastro do cliente não pergunta mais sobre contato. Depois de cadastrar, cada atendimento é registrado como protocolo no detalhe do cliente: número, abertura, canal, classificação de abertura, descrição e situação (em aberto ou finalizado).'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Encerramento do Atendimento',
        category: 'Smart Pre',
        description: 'Ao finalizar um protocolo informe a data e a forma de encerramento: resolvido remotamente, encaminhado para ordem de serviço ou encaminhado para o TI. Há validação de datas e de protocolo repetido no mesmo cliente.'
      },
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Dashboard por Protocolo',
        category: 'Indicadores',
        description: 'Protocolos finalizados e em aberto, tempo médio de resolução, classificação de abertura mais frequente, encerramentos (remoto x O.S. x TI), clientes com mais de um protocolo e fila de protocolos em aberto. A situação do cliente passa a ser calculada pelos protocolos.'
      },
      {
        icon: MessageSquare,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Filtros e Compatibilidade',
        category: 'Smart Pre',
        description: 'Filtros por situação, encerramento e classificação, e busca pelo número do protocolo. Clientes cadastrados na v4.10.0 viram automaticamente um protocolo, com visita técnica convertida em ordem de serviço.'
      }
    ]
  },
  {
    version: 'v4.10.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.10.0: nova tela Smart Pre para a equipe de Apoio, Supervisão e Gestão acompanharem os clientes do novo serviço, com relatos, tratativas e dashboard de saúde do serviço.',
    items: [
      {
        icon: Layers,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Nova Tela Smart Pre',
        category: 'Novidade',
        description: 'Cadastro dos clientes que entram na base com o Smart Pre: data da instalação, contato após instalar, problemas relatados e tratativa (resolvido remotamente, visita técnica ou acionamento do TI), com filtros por situação, tratativa, problema e período.'
      },
      {
        icon: MessageSquare,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Relatos por Cliente',
        category: 'Acompanhamento',
        description: 'Cada cliente tem um histórico de relatos no mesmo formato de Tarefas & Relatórios, com autor, cargo e data, e a possibilidade de atualizar a situação junto com o relato.'
      },
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Dashboard de Acompanhamento',
        category: 'Indicadores',
        description: 'Saúde do serviço, clientes que entraram em contato, tempo médio e mediana até o primeiro contato, solicitações mais frequentes, tratativas (remoto x visita x TI), entradas x contatos por mês e fila de clientes em tratativa.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Permissões e Tour',
        category: 'Segurança',
        description: 'Novo módulo Smart Pre na matriz de permissões (Configurações): Gestor, Supervisor e Apoio com acesso por padrão. Regras do Firestore para a nova coleção e novo passo no tour guiado.'
      }
    ]
  },
  {
    version: 'v4.9.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.9.0: o bot do Discord agora avisa por DM o solicitante de uma tarefa ou relatório sempre que o status muda ou chega um novo comentário, para acompanhar tudo em tempo real.',
    items: [
      {
        icon: MessageSquare,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'DM ao Solicitante em Tarefas & Relatórios',
        category: 'Notificações',
        description: 'Quando a gestão ou o responsável altera o status ou comenta em uma tarefa/relatório, o colaborador que a abriu (com Discord vinculado) recebe uma DM com o protocolo, o novo status ou quem comentou, e o link para Tarefas & Relatórios. O texto do comentário nunca é enviado.'
      },
      {
        icon: Bell,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Novos Tipos de Aviso nas Configurações',
        category: 'Integrações',
        description: 'Configurações > Notificações ganha os avisos "Mudança de status" e "Novo comentário", ativados por padrão e que podem ser desmarcados. Quem altera só vê aviso na tela quando a DM é enviada ou dá problema.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Dados Lidos no Servidor',
        category: 'Segurança',
        description: 'O servidor lê o relatório no Firestore com as permissões de quem chamou: protocolo, status e solicitante nunca vêm do navegador, e só gestão ou o responsável designado pode disparar o aviso.'
      }
    ]
  },
  {
    version: 'v4.8.2',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.8.2: quando um colaborador vinculou o Discord, mas a DM está desativada nas configurações (ou o tipo de aviso está desmarcado), quem lançou o item agora é avisado na tela em vez de o envio ser pulado em silêncio.',
    items: [
      {
        icon: Bell,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Aviso Quando a DM Seria Enviada, Mas Está Desativada',
        category: 'Notificações',
        description: 'Ao lançar avaliação semanal, feedback ou 1:1, se algum destinatário tem o Discord vinculado e o envio de DM está desativado ou o tipo de aviso está desmarcado, o sistema informa na tela e indica onde ativar em Configurações > Notificações. Se ninguém tem Discord vinculado, nada é exibido.'
      },
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Diagnóstico das DMs Puladas no Console',
        category: 'Integrações',
        description: 'Todo envio de DM pulado por configuração passa a ser registrado no console do navegador com o motivo e a quantidade de destinatários com Discord vinculado, facilitando o suporte.'
      }
    ]
  },
  {
    version: 'v4.8.1',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.8.1: diagnóstico do bot do Discord. O token é limpo automaticamente (espaços, aspas e prefixo Bot), a tela de configuração mostra se o Discord aceita o token e, quando recusa, indica o passo a passo para corrigir.',
    items: [
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Verificação do Bot Sem Enviar DM',
        category: 'Notificações',
        description: 'Em Configurações > Notificações, o bloco de DM consulta o Discord e informa se o bot está conectado (com o nome), se o token foi recusado, se o valor configurado não parece um token de bot ou se falta a variável na Vercel. O resultado é guardado por 60 segundos e nunca expõe o token.'
      },
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Token Tolerante a Sobras de Colagem',
        category: 'Integrações',
        description: 'Espaços, quebras de linha, aspas e o prefixo Bot são removidos do token antes do uso. Valores que nem têm a forma de um token (como Client Secret, Public Key ou ID do aplicativo) são barrados sem chamar o Discord.'
      },
      {
        icon: Bell,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Orientação Clara Quando o Token é Recusado',
        category: 'Notificações',
        description: 'As mensagens de erro e o bloco de configuração trazem o passo a passo: copiar o token em Bot > Reset Token (não o Client Secret), atualizá-lo na Vercel sem aspas, espaços ou prefixo e fazer um novo deploy.'
      }
    ]
  },
  {
    version: 'v4.8.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.8.0: avisos por mensagem direta (DM) no Discord, enviados por um bot. Cada colaborador pode vincular o próprio ID do Discord no perfil e receber, em privado, o aviso de avaliação semanal, feedback e avaliação 1:1.',
    items: [
      {
        icon: MessageSquare,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Avisos Privados por DM no Discord',
        category: 'Notificações',
        description: 'Ao lançar avaliação semanal, feedback ou 1:1 mensal, o bot do Hubdesk envia uma mensagem direta apenas ao colaborador vinculado. Por ser privada, a DM da avaliação semanal traz a pontuação da própria pessoa; feedback e 1:1 nunca trazem o conteúdo, apenas o aviso e o link para Meu Histórico. Quem lançou vê quantas DMs foram enviadas.'
      },
      {
        icon: User,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Vínculo Opcional do Discord no Perfil',
        category: 'Perfil',
        description: 'Em Meu Perfil, o colaborador informa o próprio ID do Discord (com instruções de como encontrá-lo), envia uma DM de teste e pode remover o vínculo a qualquer momento apagando o ID. Só recebe DM quem vinculou a conta.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Envio Seguro pelo Servidor',
        category: 'Segurança',
        description: 'O token do bot fica apenas nas variáveis de ambiente da Vercel. A função valida o login do usuário, aceita avisos de eventos somente da gestão (o teste vale só para si mesmo) e lê o ID do Discord do cadastro, nunca do navegador. Em Configurações > Notificações, a gestão ativa a DM, escolhe os eventos e vê se o bot está configurado.'
      }
    ]
  },
  {
    version: 'v4.7.2',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.7.2: diagnóstico do webhook do canal. Quem lança uma avaliação, um feedback ou um 1:1 passa a ver se o aviso ao canal saiu ou o motivo de não ter saído, a tela de configuração alerta sobre webhook desativado ou alterações não salvas e o intervalo entre avisos iguais é configurável.',
    items: [
      {
        icon: Bell,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Resultado do Aviso ao Canal na Tela',
        category: 'Notificações',
        description: 'Após lançar um item, o sistema informa se o aviso foi enviado ao canal ou por que não foi: webhook desativado, sem permissão para ler a configuração (regras do Firestore), evento desmarcado ou aviso igual enviado há poucos minutos. O mesmo registro aparece no console do navegador.'
      },
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Configuração Mais Clara e Intervalo Ajustável',
        category: 'Integrações',
        description: 'A tela do webhook avisa quando ele está desativado (o teste funciona mesmo assim, mas os avisos automáticos não) e quando há alterações não salvas. Novo campo define o intervalo mínimo entre avisos iguais, com 0 para sempre avisar.'
      },
      {
        icon: RefreshCw,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Configuração Desativada é Relida em Segundos',
        category: 'Integrações',
        description: 'Quando o webhook está desativado, a configuração é relida a cada 15 segundos em vez de 5 minutos, então ativar o webhook e lançar em seguida passa a funcionar sem esperar.'
      }
    ]
  },
  {
    version: 'v4.7.1',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.7.1: os avisos do webhook passam a ser genéricos, sem nomes, notas ou conteúdo, com o link de Meu Histórico, mensagens editáveis por evento e proteção contra repetição.',
    items: [
      {
        icon: Bell,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Avisos Genéricos para o Canal da Equipe',
        category: 'Notificações',
        description: 'O canal passa a receber uma mensagem geral, como: Atenção, pessoal! Foram lançadas as avaliações semanais de desempenho. Acessem o link para visualizar! Nenhum nome, nota ou conteúdo é enviado, inclusive nos avisos de feedback e de 1:1 mensal, que antes citavam as pessoas.'
      },
      {
        icon: FileText,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Mensagem e Link Personalizáveis',
        category: 'Integrações',
        description: 'Em Configurações > Notificações é possível editar o texto de cada evento, usando {link} onde o endereço deve aparecer, e definir o link enviado (padrão: Meu Histórico do site). No Discord, a mensagem é texto simples e permite @everyone ou @here. O teste envia um exemplo do aviso real.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Proteção Contra Repetição',
        category: 'Integrações',
        description: 'O mesmo tipo de aviso não é reenviado em menos de 10 minutos (avaliações semanais) ou 30 minutos (feedbacks e 1:1), evitando dezenas de mensagens iguais quando vários itens são lançados em sequência.'
      }
    ]
  },
  {
    version: 'v4.7.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.7.0: notificações otimizadas. Feedbacks, avaliações semanais e avaliações 1:1 geram um aviso pessoal para o colaborador, que passa a ler apenas os próprios avisos em vez de coleções inteiras, e a gestão pode enviar um resumo dos eventos a um canal da equipe (Discord, Slack, Teams, Google Chat ou URL genérica).',
    items: [
      {
        icon: Bell,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Avisos Pessoais com Leitura Mínima',
        category: 'Notificações',
        description: 'Ao lançar avaliação semanal, feedback ou 1:1 mensal, o sistema grava um aviso endereçado ao colaborador junto com o item. O app dele escuta somente os avisos ainda não lidos, o indicador de Meu Histórico acende por eles e o clique abre a aba certa do histórico. Os avisos viram lidos ao abrir o histórico, sem leituras extras no banco.'
      },
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Webhook do Canal da Equipe',
        category: 'Integrações',
        description: 'Em Configurações > Notificações, a gestão cadastra a URL de um canal (Discord, Slack, Microsoft Teams, Google Chat ou URL genérica em JSON), escolhe quais eventos enviar e testa o envio. O canal recebe apenas um resumo do evento, nunca o conteúdo de feedbacks ou 1:1, e a URL fica visível somente para a gestão.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Novas Regras de Segurança',
        category: 'Segurança',
        description: 'Coleção de avisos com criação restrita à gestão e leitura restrita ao destinatário, que só pode marcar como lido, e coleção de integrações acessível apenas à gestão. As regras precisam ser publicadas no Firebase.'
      }
    ]
  },
  {
    version: 'v4.6.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.6.0: tour guiado no primeiro acesso, com dois roteiros (Operacional e Apoio; Gestor e Supervisor), e renomeação do cargo Colaborador para Operacional.',
    items: [
      {
        icon: Sparkles,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Tour Guiado no Primeiro Acesso',
        category: 'Onboarding',
        description: 'Ao entrar pela primeira vez, o sistema escurece a tela, destaca com um retângulo cada área importante (menu, telas, busca, notificações e tema) e explica sua função. São dois roteiros: Operacional e Apoio, e Gestor e Supervisor, mostrando apenas as telas que o usuário pode acessar. Navegação por botões ou teclado e opção de rever o tour pelo botão Tour guiado no menu lateral.'
      },
      {
        icon: User,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Cargo Colaborador Agora é Operacional',
        category: 'Cargos & Permissões',
        description: 'O nome do cargo passou a ser Operacional em cadastros, edição, filtros, matriz de permissões, perfil e comentários de chamados. Registros antigos salvos como Colaborador continuam funcionando e são exibidos como Operacional, sem necessidade de migração.'
      }
    ]
  },
  {
    version: 'v4.5.1',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.5.1: correção do histórico de versões, que passa a abrir normalmente (ícone ausente na entrada da v4.5.0).',
    items: [
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Correção na Tela de Novidades',
        category: 'Correção',
        description: 'O ícone usado na entrada da v4.5.0 não estava importado e poderia impedir a abertura do histórico de versões. A importação foi adicionada e o arquivo passou por verificação de identificadores não definidos.'
      }
    ]
  },
  {
    version: 'v4.5.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.5.0: a tela Meu Desempenho ganha os indicadores de aproveitamento Huggy e de finalizações com médias calculadas pelos lançamentos semanais e um seletor de tipo de gráfico (suave, área, linha, barras e degraus).',
    items: [
      {
        icon: Target,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Aproveitamento Huggy e Finalizações com Médias',
        category: 'Meu Desempenho',
        description: 'Novos cartões de Aproveitamento Huggy (média dos percentuais por lançamento e aproveitamento ponderado do período), Huggy Finalizados e Finalizações, com média semanal e total. Lançamentos antigos, sem o percentual, ficam fora da média de aproveitamento.'
      },
      {
        icon: BarChart3,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Gráficos com Tipos Alternáveis',
        category: 'Meu Desempenho',
        description: 'Seletor com cinco estilos de gráfico: Suave, Área, Linha, Barras e Degraus, aplicado a todos os gráficos da evolução semanal e lembrado pelo navegador. Foram adicionados os gráficos de Aproveitamento Huggy (eixo de 0 a 100%) e de Finalizações com duas séries.'
      }
    ]
  },
  {
    version: 'v4.4.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.4.0: perfil do usuário com capa ajustável. Agora é possível reposicionar e ampliar a imagem de capa, com pré-visualização ao vivo, e a opção de biografia foi removida.',
    items: [
      {
        icon: Palette,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Ajuste de Enquadramento da Capa',
        category: 'Perfil',
        description: 'Ao usar uma imagem de capa por link, é possível arrastar a imagem na pré-visualização, ajustar a posição horizontal e vertical e aplicar zoom de 100% a 300% a partir do ponto escolhido. O botão Restaurar padrão volta ao enquadramento original e a capa do perfil exibe exatamente o que foi configurado.'
      },
      {
        icon: User,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Biografia Removida do Perfil',
        category: 'Perfil',
        description: 'O campo Legenda / Bio Profissional foi retirado da tela de perfil e deixou de ser gravado. Os textos já salvos permanecem no banco, mas não são mais exibidos.'
      }
    ]
  },
  {
    version: 'v4.3.1',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.3.1: o modelo de métricas para download passa a seguir a mesma ordem de colunas da tela de lançamento semanal, com Ligações Realizadas e Huggy Iniciados/Finalizados agrupados de forma lógica.',
    items: [
      {
        icon: FileSpreadsheet,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Modelo de Métricas Reorganizado',
        category: 'Avaliações Semanais',
        description: 'O CSV de modelo agora segue a ordem da tela: Ligações Atendidas, Perdidas e Realizadas, TMA e TME de Telefonia, Huggy Iniciados e Finalizados, TMA Huggy e Atendimentos Finalizados. A importação lê as colunas pelo nome do cabeçalho, então modelos antigos continuam aceitos.'
      }
    ]
  },
  {
    version: 'v4.3.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.3.0: novas métricas nas avaliações semanais. Ligações Realizadas passam a ser lançadas e valem 1 ponto, e o Huggy ganha Iniciados x Finalizados com cálculo do % de aproveitamento (0,5 ponto por 1%). Registros antigos mantêm a pontuação original.',
    items: [
      {
        icon: Headphones,
        iconColor: 'text-teal-500 bg-teal-500/10 border-teal-500/20',
        title: 'Ligações Realizadas nas Avaliações Semanais',
        category: 'Avaliações Semanais',
        description: 'Novo campo de ligações realizadas (ativas) no lançamento, valendo +1 ponto por ligação. O dado aparece em Rankings, Meu Histórico, desempenho semanal detalhado, Gerenciador de Dados (filtro, cartão, edição e composição do cálculo) e em todas as exportações. O modelo CSV ganhou a coluna e arquivos antigos continuam sendo importados.'
      },
      {
        icon: MessageSquare,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Huggy Iniciados x Finalizados com % de Aproveitamento',
        category: 'Avaliações Semanais',
        description: 'O campo Atendimentos Huggy foi substituído por Huggy Iniciados e Huggy Finalizados. O aproveitamento (finalizados ÷ iniciados, inteiro e limitado a 100%) vale 0,5 ponto por 1%, até 50 pontos. A tela de lançamento calcula o percentual e os pontos em tempo real e a confirmação avisa quando finalizados supera iniciados.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Cálculo Centralizado e Compatível com o Histórico',
        category: 'Pontuação',
        description: 'Fórmula única em scoringCalculations (usada por lançamento, Visão Geral, Hub, relatórios, rankings e exportações). Registros antigos, que possuem apenas Atendimentos Huggy, mantêm +1 ponto por atendimento e a pontuação já gravada. A importação CSV passou a ler as colunas pelo nome do cabeçalho.'
      }
    ]
  },
  {
    version: 'v4.2.2',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.2.2: lançamento de avaliações semanais mais seguro. Nova tela de confirmação mostra quem não receberá avaliação antes de salvar, a gravação passa a ser atômica em lote, a importação CSV avisa nomes não encontrados e o texto do botão de turnos "Todos" voltou a ser legível.',
    items: [
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Confirmação Antes de Salvar o Lançamento',
        category: 'Avaliações Semanais',
        description: 'Ao salvar, o sistema lista quais colaboradores estão marcados para não receber nada, os pontos de atenção (campos vazios gravados como 0, valores inválidos e tempos fora do formato HH:MM:SS) e os ativos sem turno que ficam fora da lista. É possível confirmar ou voltar para revisar, com as linhas vazias destacadas.'
      },
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Gravação Atômica e Importação CSV Confiável',
        category: 'Avaliações Semanais',
        description: 'As avaliações são gravadas em um único lote (todas ou nenhuma), evitando duplicidades em nova tentativa após falha parcial. A importação CSV ignora diferenças de acento e espaços nos nomes e informa quais linhas não foram encontradas. Campos só com espaços deixam de contar como preenchidos.'
      },
      {
        icon: Palette,
        iconColor: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
        title: 'Correção do Texto Branco nos Filtros de Turno',
        category: 'UX / UI',
        description: 'O botão ativo "Todos" ficava sem fundo e com texto branco, ilegível. Foram criadas as classes de fundo dos tokens de tema, corrigindo também o mesmo padrão em Demanda & Fila Diária e Feedbacks 1:1.'
      }
    ]
  },
  {
    version: 'v4.2.1',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.2.1: segunda fase da otimização. O perfil deixa de baixar auditorias de toda a equipe, a importação CSV da Auditoria Terceirizada passa a gravar em lotes e 15 telas e modais migraram das cores fixas para os tokens de tema (claro, morno e escuro).',
    items: [
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Emblemas do Perfil com Leituras Mínimas',
        category: 'Performance',
        description: 'A tela Meu Perfil agora consulta apenas as auditorias QA do colaborador exibido e deixou de ler as auditorias terceirizadas, que nunca eram atribuídas a um colaborador no cálculo dos emblemas. O resultado dos emblemas permanece o mesmo.'
      },
      {
        icon: Layers,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Importação CSV em Lote',
        category: 'Performance',
        description: 'A importação de auditorias terceirizadas usa writeBatch (até 400 operações por commit) e grava cada operador uma única vez, reduzindo centenas de escritas sequenciais a poucos commits.'
      },
      {
        icon: Palette,
        iconColor: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
        title: 'Telas e Modais nos Tokens de Tema',
        category: 'UX / UI',
        description: 'Gerenciador de Dados, Rankings, KPIs do Setor, Escalas, Relatório do Colaborador e os modais de colaborador, feedback, processo QA e senha passaram a usar fundos, bordas e textos do tema, acompanhando os modos claro, morno e escuro de forma nativa.'
      }
    ]
  },
  {
    version: 'v4.2.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.2.0: otimização de leituras do Firestore. Cada usuário passa a baixar apenas os próprios registros, os limites de coleções volumosas agora vêm acompanhados de ordenação por mais recentes e a Auditoria Terceirizada lê somente os dados da empresa selecionada.',
    items: [
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Consultas Escopadas por Colaborador',
        category: 'Performance',
        description: 'Notificações, Meu Histórico e Meu Desempenho deixaram de baixar coleções inteiras (feedbacks, avaliações mensais, auditorias e chamados) e passaram a consultar apenas os registros do próprio usuário, reduzindo drasticamente as leituras por sessão e corrigindo a falha de permissão em feedbacks para colaboradores.'
      },
      {
        icon: Layers,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Limites com Ordenação (Mais Recentes Primeiro)',
        category: 'Performance',
        description: 'Coleções volumosas (avaliações semanais, auditorias QA, feedbacks, chamados, auditorias terceirizadas e demanda diária) agora combinam limit com orderBy, evitando que registros novos sejam descartados quando o limite é atingido. Há fallback automático caso um índice esteja ausente.'
      },
      {
        icon: Headphones,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Auditoria Terceirizada Otimizada por Empresa',
        category: 'Performance',
        description: 'A ATSOC usa listener em tempo real restrito aos próprios documentos; a UpCall (histórico) é lida uma única vez com cache de 45 minutos, sem listener aberto. A Visão Geral passa a exibir os indicadores da terceirizada somente da ATSOC.'
      }
    ]
  },
  {
    version: 'v4.1.1',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.1.1: reformulação completa do tema Morno (sépia). Paleta de linho, creme e café espresso aplicada à tela inteira, com barra lateral, cartões de destaque, modais, formulários, tabelas, badges, gráficos e botões de ação em terracota, finalmente harmonizados.',
    items: [
      {
        icon: Coffee,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Barra Lateral em Café Espresso',
        category: 'Tema Morno',
        description: 'A barra lateral e a gaveta mobile deixaram de ser pretas e passaram a usar tons de café espresso, com texto em creme, item ativo, indicadores e brilhos em terracota claro, harmonizados com o restante da tela.'
      },
      {
        icon: Palette,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Nova Paleta Sépia e Cor de Marca em Terracota',
        category: 'Tema Morno',
        description: 'Tokens de cor refinados (linho, creme, bordas e textos terrosos) e vermelho/rosa de marca convertidos em terracota nos botões de ação, eyebrows e destaques, mantendo o vermelho apenas onde indica status negativo.'
      },
      {
        icon: Layers,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Cobertura Total dos Elementos',
        category: 'Tema Morno',
        description: 'O tema agora vale para a tela inteira (não só o conteúdo principal): cabeçalho, modais e overlays, cartões escuros de destaque, formulários com foco em terracota, tabelas, badges, gráficos, barras de rolagem e documentos Markdown.'
      }
    ]
  },
  {
    version: 'v4.1.0',
    date: 'Novembro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v4.1.0: Auditoria Terceirizada com seletor de empresa (ATSOC atual e UpCall como histórico somente leitura), modal de Auditorias QA redesenhado com filtros, atalhos e data da auditoria corrigida, calendário de folgas em cards quadrados e padronização dos títulos de 12 telas no estilo de Tarefas & Relatórios.',
    items: [
      {
        icon: Headphones,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Auditoria Terceirizada com Seleção de Empresa (ATSOC / UpCall)',
        category: 'Auditoria Terceirizada',
        description: 'Novo seletor de empresa no topo da tela. A ATSOC é a operação atual; os dados da UpCall (antiga terceirizada) ficam preservados em modo somente consulta. Métricas, filtros, CSV e PDF respeitam a empresa selecionada, e registros antigos sem o campo são tratados como UpCall automaticamente.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Modal de Auditorias QA Redesenhado',
        category: 'Auditorias QA',
        description: 'Coluna de pontuação fixa durante a rolagem, filtros da checklist (Todos, Pendentes e Falhas), botão Próximo pendente, atalho Hoje na data, tecla Esc para fechar, aviso de critérios sem resposta ao salvar e numeração colorida por resultado.'
      },
      {
        icon: Layout,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Correções de Data e Canal nas Auditorias QA',
        category: 'Auditorias QA',
        description: 'O campo de data passou a se chamar Data da Auditoria (dia em que a auditoria foi feita, não do atendimento). O canal de comunicação foi reduzido a Telefone e WhatsApp / Chat, com migração visual dos registros antigos de WhatsApp e Chat. Filtros movidos para o topo da tela, abaixo do título.'
      },
      {
        icon: Coffee,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Escala de Folgas em Cards Quadrados',
        category: 'Escalas',
        description: 'Cada dia do mês agora é um card quadrado arredondado, com destaque para hoje e para feriados de 100% H.E, preservando arrastar e soltar, adição rápida e remoção de folgas.'
      },
      {
        icon: Sparkles,
        iconColor: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
        title: 'Padronização dos Títulos e Visual Moderno',
        category: 'UX / UI',
        description: '12 telas adotaram o padrão de título de Tarefas & Relatórios (linha de contexto em rosa e título na fonte da marca, sem cartão de fundo). Métricas, filtros e tabela de Auditorias QA ganharam visual mais arredondado com barras de progresso, usando os tokens de tema claro, quente e escuro.'
      }
    ]
  },
  {
    version: 'v3.11.0',
    date: 'Outubro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v3.11.0: Refatoração completa da tela de Feedbacks 1:1 (Análise Mensal). Adoção do modelo consolidado em Markdown rico com tabelas, PDI e alinhamentos de metas, fluxo de confirmação de ciência (Estou Ciente) com auditoria de data/hora/usuário, total retrocompatibilidade em modo somente leitura (Read-only com banner contextual) para os feedbacks legados baseados nos 4 pilares, e novos indicadores visuais na listagem.',
    items: [
      {
        icon: FileText,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Novo Formato de Feedback 1:1 em Markdown Consolidado',
        category: 'Feedbacks 1:1',
        description: 'Redação e visualização rica com suporte nativo a títulos, listas, tabelas de metas/PDI, citações e código formatado com sanitização estrita (react-markdown, remark-gfm e rehype-sanitize) e tipografia fluida responsiva.'
      },
      {
        icon: CheckCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Fluxo de Ciência e Auditoria (Estou Ciente / Marcar como Lido)',
        category: 'Compliance & Auditoria',
        description: 'Botão de confirmação de leitura ao final do documento com registro permanente no Firestore da data, hora, UID e nome do colaborador, além de exibição de badge de confirmação e rastreamento de pendências.'
      },
      {
        icon: History,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Modo Legado Protegido (4 Pilares)',
        category: 'Retrocompatibilidade',
        description: 'Preservação integral dos históricos anteriores dos 4 pilares (Produtividade, Qualidade, Comportamento e Pontualidade) em modo somente leitura (Read-only) com banner visual indicativo no topo.'
      },
      {
        icon: Sparkles,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Indicadores Visuais e Usabilidade Aprimorada na Listagem',
        category: 'UX / UI',
        description: 'Badges distintivos de formato (Markdown vs. Legado), status claro de leitura (Confirmado vs. Pendente de Leitura) e filtros por formato, status e mês de referência tanto na gestão quanto em Meu Histórico.'
      }
    ]
  },
  {
    version: 'v3.10.1',
    date: 'Outubro 2026',
    isCurrent: false,
    tag: 'Versão Anterior',
    summary: 'Atualização v3.10.1: Melhorias completas na tela de Tarefas & Relatórios — suporte a Markdown rico (GFM com tabelas, listas e blocos de código) com sanitização estrita contra XSS, gestão de Responsável (assigned_to) e Visualizadores (watchers somente leitura), destaque do Departamento de Origem no cabeçalho e metadados, políticas refinadas de visibilidade RBAC/RLS e correção de contraste WCAG AA nos cartões de status nos temas Claro e Morno.',
    items: [
      {
        icon: FileText,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Markdown Rico com Tabelas e Sanitização Anti-XSS',
        category: 'Tarefas & Relatórios',
        description: 'Renderização segura de descrições em Markdown (GitHub Flavored Markdown via remark-gfm e rehype-sanitize), suportando tabelas responsivas, checklists, links e código com proteção contra scripts maliciosos.'
      },
      {
        icon: User,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Atribuição de Responsável, Visualizadores e Departamento de Origem',
        category: 'Governança & Fluxo',
        description: 'Seleção de colaborador responsável (com direcionamento automático a Gestores e Supervisores quando sem responsável), adição de múltiplos Visualizadores em modo somente leitura e exibição em destaque do Departamento de Origem.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Matriz Estrita de Visibilidade e Controle de Acesso (RLS)',
        category: 'Segurança & Privacidade',
        description: 'Isolamento rigoroso na listagem e no acesso direto: colaboradores visualizam apenas tarefas onde são autores, responsáveis ou visualizadores, enquanto Gestores e Supervisores recebem também todas as demandas sem responsável atribuído.'
      },
      {
        icon: Palette,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Correção de Contraste dos Cartões de Status (Temas Claro e Morno)',
        category: 'UI & Acessibilidade',
        description: 'Revisão das classes de estado ativo nos cartões de filtro de status, garantindo alto contraste tipográfico (WCAG AA/AAA) nos modos Claro, Morno e Escuro.'
      }
    ]
  },
  {
    version: 'v3.10.0',
    date: 'Outubro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v3.10.0: Lançamento do novo módulo de Escala de Folgas (com grade de calendário, cards e suporte a nomes e sobrenomes para homônimos), unificação das Escalas Diária e de Plantão com abas recolhíveis por padrão e botões de atalho, e harmonização visual completa da tela Meu Desempenho com cartões de cor sólida, ícones no canto superior direito e cartão de Próxima Folga sincronizado em tempo real.',
    items: [
      {
        icon: Coffee,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Módulo Completo de Escala de Folgas',
        category: 'Escalas & Gestão',
        description: 'Nova tela independente de folgas com visualização em Calendário Mensal e Cards agrupados, atribuição por drag & drop de colaboradores ativos e identificação clara de nome e sobrenome nos cards para evitar confusão entre homônimos.'
      },
      {
        icon: CalendarDays,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Escalas Diária e de Plantão Unificadas',
        category: 'Operação & Produtividade',
        description: 'Unificação em tela operacional única com switch rápido. Na Escala Diária, os postos de Telefonia, Huggy/Chat e Apoio vêm recolhidos por padrão com destaque da contagem de pessoas alocadas, além de atalhos para Expandir Tudo e Recolher Tudo.'
      },
      {
        icon: Layout,
        iconColor: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
        title: 'Meu Desempenho: Cartões Sólidos & Próxima Folga',
        category: 'Visão do Colaborador',
        description: 'Harmonização visual completa no padrão da Visão Geral de KPIs: cartões de Minha Tarefa Hoje, Próximo Plantão e Próxima Folga em linha única com cor sólida escura, ícones no canto superior direito e sincronização direta com a grade de folgas.'
      },
      {
        icon: TrendingUp,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Gestão Estratégica de KPIs do Setor Redesenhada',
        category: 'Gestão Estratégica',
        description: 'Cockpit executivo no topo com cards escuros sólidos e ícones no canto direito, gráficos com linhas de meta dinâmicas e tooltips glassmorphism, filtros flexíveis de período, alternância entre visão individual e consolidada, exportação CSV e tabela CRUD com edição e exclusão de lançamentos.'
      }
    ]
  },
  {
    version: 'v3.9.0',
    date: 'Outubro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v3.9.0: Grande reformulação no módulo de Perfis dos Usuários e Gamificação. Implementação do novo motor de Insígnias e Emblemas de Feitos com 6 conquistas oficiais 100% calculadas de forma automatizada pelas avaliações semanais e auditorias QA, sem intervenção manual de gestores. Obrigatoriedade de preenchimento de Telefone/WhatsApp e Ramal ao entrar no sistema, personalização da capa do perfil com 8 opções de cores e suporte a imagem HTTPS, e remoção da seção não metrificável de conhecimento técnico em redes.',
    items: [
      {
        icon: Trophy,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: '6 Emblemas Oficiais 100% Automatizados',
        category: 'Gamificação & Feitos',
        description: 'Cálculo automatizado a partir dos dados reais da operação: Desempenho (>= 95% do turno), Auditorias QA (>= 85%), Agilidade TMA (Voz < 10m & Chat < 25m), Fila Limpa (Perdidas <= 2% contra atendidas), Produtividade Mestre (>= 40 finalizados/sem) e Constância de Ouro (100% semanas positivas).'
      },
      {
        icon: Phone,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Obrigatoriedade de Contato e Ramal ao Entrar',
        category: 'Segurança & Comunicação',
        description: 'Verificação automática pós-login: se o usuário não possuir telefone/WhatsApp ou número de ramal cadastrado, a plataforma exibe modal bloqueante exigindo o preenchimento para continuidade do uso.'
      },
      {
        icon: Palette,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Personalização do Banner de Capa do Perfil',
        category: 'Identidade & Customização',
        description: 'Remoção da tag estática de perfil oficial e adição de seletor com 8 opções de cores/gradientes modernos, além da possibilidade de inserir link HTTPS para imagem de capa personalizada visível para todos os colegas.'
      },
      {
        icon: Sparkles,
        iconColor: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
        title: 'Remoção da Seção Manual de Redes',
        category: 'Otimização de Perfil',
        description: 'Eliminação da seção de conhecimento técnico em redes, simplificando o perfil e priorizando indicadores objetivos e metrificados da rotina de atendimento.'
      }
    ]
  },
  {
    version: 'v3.8.4',
    date: 'Outubro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v3.8.4: Reformulação completa do sistema de Feedbacks. Modal de lançamento do Gestor/Supervisor com estrutura guiada (Elogio, Orientação e Ponto de Melhoria com erro/conduta/prazo), canal de observação, seleção obrigatória de Protocolo/ID e tags de competências. Nova aba em Configurações para gestão de tags, reformulação visual moderna na visão do usuário e coluna de status de leitura na Gestão de Dados.',
    items: [
      {
        icon: MessageSquare,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Modal Estruturado do Gestor / Supervisor',
        category: 'Lançamento de Feedbacks',
        description: 'Fluxo guiado por categoria: Elogio (motivo), Orientação (conduta orientada) e Ponto de Melhoria (erro observado, forma correta e prazo). Canal de observação e Switch Sim/Não obrigatório para Protocolo/ID.'
      },
      {
        icon: Tag,
        iconColor: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
        title: 'Gestão de Tags de Competências em Configurações',
        category: 'Personalização & Tags',
        description: 'Aba dedicada na tela de configurações para adicionar, editar e remover tags (Processo, Agilidade, Conhecimento, Qualidade, Cooperação, Pontualidade, Comportamento).'
      },
      {
        icon: CheckCircle2,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Coluna e Controle de Leitura na Gestão de Dados',
        category: 'Gestão de Dados & Auditoria',
        description: 'Coluna dedicada na tabela de feedbacks indicando em tempo real se o colaborador marcou como lido (com data/hora) ou pendente, com contadores de resumo e filtros dedicados.'
      },
      {
        icon: Sparkles,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Visão do Colaborador Totalmente Reformulada',
        category: 'Experiência do Usuário',
        description: 'Design moderno em Meu Histórico com tags destacadas, protocolo, canal e modal de detalhes completo com cards dedicados para cada tipo de retorno.'
      }
    ]
  },
  {
    version: 'v3.8.3',
    date: 'Outubro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v3.8.3: Aprimoramento completo do sistema de notificações. O ícone de notificações na barra superior agora registra o histórico persistente das notificações recentes com ações para marcar como lida e apagar. Além disso, a barra lateral conta com indicador visual de bolinha vermelha pulsante em "Meu Histórico" (ao receber novos feedbacks) e em "Tarefas & Relatórios" (para novas solicitações e atualizações de status).',
    items: [
      {
        icon: Bell,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Histórico Recente de Notificações',
        category: 'Central de Notificações',
        description: 'Registro cronológico persistente de todos os feedbacks recebidos, novos relatórios despachados e alterações de status, com filtro entre todas e não lidas.'
      },
      {
        icon: CheckCircle2,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Ações de Marcar como Lida e Apagar',
        category: 'Gestão de Avisos',
        description: 'Controle individual para marcar avisos como lidos ou apagá-los do histórico, além de navegação direta com 1 clique para o feedback ou relatório correspondente.'
      },
      {
        icon: Sparkles,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Bolinha Vermelha Pulsante na Barra Lateral',
        category: 'Alertas Visuais em Tempo Real',
        description: 'Indicadores animados na barra lateral destacam instantaneamente a chegada de novos feedbacks em "Meu Histórico" e de novas demandas/atualizações em "Tarefas & Relatórios".'
      }
    ]
  },
  {
    version: 'v3.8.2',
    date: 'Outubro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v3.8.2: Melhoria na exportação de auditorias da equipe terceirizada. Os protocolos de atendimento (como 2610.XXXXX e protocolos longos do ERP MK) agora são exportados estritamente como texto puro no arquivo .CSV para evitar conversão indevida ou notação científica no Excel, e foi adicionada a exportação oficial em formato .PDF para facilitar o anexo e compartilhamento dos protocolos unificados.',
    items: [
      {
        icon: FileSpreadsheet,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Preservação de Protocolos em Texto no CSV',
        category: 'Auditorias & Exportação',
        description: 'Aplicação da sintaxe de texto puro ="..." em todos os protocolos terceirizados e do ERP, impedindo que o Excel os converta em números decimais com vírgula ou em notação científica exponencial.'
      },
      {
        icon: FileText,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Nova Exportação em PDF Formatado',
        category: 'Documentos & Anexos',
        description: 'Geração com 1 clique de relatório oficial em formato A4 Paisagem com mini painel de KPIs (Conformidade, Qualidade e FCR) e tabela completa pronta para anexar em chamados.'
      },
      {
        icon: Sparkles,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Download Seguro via Blob UTF-8 BOM',
        category: 'Performance & Compatibilidade',
        description: 'Substituição de data-URI por Blob nativo com cabeçalho UTF-8 BOM, garantindo que acentos e caracteres especiais abram com perfeição em qualquer versão do Excel.'
      }
    ]
  },
  {
    version: 'v3.8.1',
    date: 'Outubro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v3.8.1: Notificações Inteligentes para Tarefas & Relatórios. Notificação automática no navegador para usuários com role de Gestor sempre que uma nova solicitação/relatório for aberto no sistema, e notificação instantânea para o solicitante sempre que o status do seu chamado for alterado pela liderança.',
    items: [
      {
        icon: Bell,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Novo Relatório para Gestores',
        category: 'Demandas & Alertas',
        description: 'Usuários com perfil de Gestor/Supervisor recebem notificação nativa imediata no navegador com link direto quando qualquer colaborador abrir uma nova demanda crítica.'
      },
      {
        icon: RefreshCw,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Atualização de Status para o Solicitante',
        category: 'Acompanhamento de Chamados',
        description: 'O colaborador que abriu o relatório é notificado assim que a liderança alterar o status (ex: Em Andamento, Resolvido) ou emitir parecer oficial.'
      },
      {
        icon: Sparkles,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Central de Notificações com Simuladores',
        category: 'Validação & Testes',
        description: 'Novo menu de testes no sino do cabeçalho permitindo simular com 1 clique a chegada de relatórios para gestores e mudanças de status para colaboradores.'
      }
    ]
  },
  {
    version: 'v3.8.0',
    date: 'Outubro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v3.8.0: Notificações Push no Navegador em tempo real. Agora, quando a liderança registrar um Feedback (Elogio, Ponto de Melhoria ou Orientação) para qualquer colaborador (ex: Eduardo Caetano), o colaborador com o sistema aberto recebe um alerta nativo do sistema operacional/navegador com sinal sonoro suave e foco imediato para visualização e confirmação de leitura.',
    items: [
      {
        icon: Bell,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Notificações Push Web em Tempo Real',
        category: 'Alertas & Desempenho',
        description: 'Sincronização imediata via Firestore e Service Worker: popups nativos na tela avisando sobre novos feedbacks recebidos, mesmo com o navegador minimizado ou em outra aba.'
      },
      {
        icon: Sparkles,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Central de Notificações no Topo',
        category: 'Interface & Produtividade',
        description: 'Novo sino interativo com indicador de permissão, contagem de feedbacks pendentes, botão de disparo de testes de notificação e simulação de feedback.'
      },
      {
        icon: Volume2,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Sinal Sonoro Sintetizado (Chime Harmônico)',
        category: 'Acessibilidade & Áudio',
        description: 'Alerta acústico gerado nativamente via Web Audio API, com controle direto para ligar ou mutar o som nas preferências.'
      },
      {
        icon: History,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Abertura e Foco Automático ao Clicar',
        category: 'Usabilidade & Navegação',
        description: 'Ao clicar no popup de notificação, a janela do HubDesk é trazida para frente e o modal do feedback é aberto automaticamente.'
      }
    ]
  },
  {
    version: 'v3.7.4',
    date: 'Outubro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v3.7.4: Reformulação da tela para "Tarefas & Relatórios", novo sistema colaborativo de comentários em sequência para interação contínua entre solicitante e gestão diretamente dentro do chamado (sem precisar recriar ou editar o relato original), e remoção definitiva da opção de imprimir relatório.',
    items: [
      {
        icon: Layout,
        iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        title: 'Novo Nome Oficial: Tarefas & Relatórios',
        category: 'Navegação & Identidade',
        description: 'Padronização da nomenclatura em todos os menus, navegação lateral do gestor e do colaborador, controle de permissões RBAC e cabeçalhos operacionais.'
      },
      {
        icon: MessageSquare,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Interação Contínua em Comentários na Solicitação',
        category: 'Colaboração & Atendimento',
        description: 'Canal de mensagens em sequência dentro do ticket: gestores solicitam dados pendentes e colaboradores complementam em tempo real com respostas e protocolos sem alterar o original.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Interface Mais Limpa & Remoção de Impressão',
        category: 'Usabilidade',
        description: 'Remoção do botão de impressão física de relatórios para priorizar o fluxo ágil digital e a cópia de resumos formatados para a área de transferência.'
      }
    ]
  },
  {
    version: 'v3.7.3',
    date: 'Outubro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v3.7.3: Redesenho e modernização da tela de Visão Geral KPIs. Remoção do card de % QA dos Indicadores Estratégicos Globais, nova sessão dedicada aos Indicadores da Terceirizada (FCR, Conformidade e % de Qualidade), novo design visual moderno com efeito de vidro (glassmorphism), ícones transparecidos em segundo plano com gradientes temáticos, padronização tipográfica universal (sem fontes blocadas) e navegação interativa direta para Relatórios Críticos ao clicar no cartão de Demandas Pendentes com animação suave de hover.',
    items: [
      {
        icon: Headphones,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Nova Sessão de Indicadores da Terceirizada',
        category: 'Auditorias & Terceirizada',
        description: 'Métricas consolidadas de FCR (First Call Resolution), Índice de Conformidade de Procedimentos e % de Qualidade Positiva dos atendimentos terceirizados em tempo real.'
      },
      {
        icon: Palette,
        iconColor: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
        title: 'Novo Design Glassmorphism & Ícones de Fundo',
        category: 'Design & Interface',
        description: 'Efeito de vidro elegante, degradês contemporâneos e ícones transparecidos integrados ao fundo dos cartões substituindo os ícones antigos do canto superior.'
      },
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Navegação Direta para Relatórios Críticos',
        category: 'Experiência & Interatividade',
        description: 'Ao clicar no cartão de Demandas Pendentes, o usuário é direcionado instantaneamente para a tela de Relatórios Críticos com animação sutil e suave de hover.'
      }
    ]
  },
  {
    version: 'v3.7.2',
    date: 'Outubro 2026',
    isCurrent: false,
    tag: 'Estável',
    summary: 'Atualização v3.7.2: Novo fluxo operacional da Auditoria Terceirizada com importação em lote via arquivo .CSV (Data e Protocolo), descarte automático de protocolos duplicados, indicador no topo com % de progresso e contador de pendentes de preenchimento, edição ágil para preencher todas as colunas pendentes (Protocolo MK, Cliente, Operador, Processo, Procedimento, Qualidade, Saída FCR e Parecer), modelo oficial de CSV para download e padronização exclusiva em chamadas Atendidas.',
    items: [
      {
        icon: FileSpreadsheet,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Importação em Lote via .CSV',
        category: 'Produtividade & Automação',
        description: 'Permite importar arquivo .CSV contendo a data e o protocolo dos atendimentos a serem auditados, com botão de download de modelo padrão de CSV pré-formatado.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Descarte Automático de Protocolos Já Existentes',
        category: 'Integridade de Dados',
        description: 'Caso o arquivo CSV contenha protocolos que já existam no sistema, estes são descartados automaticamente na importação para evitar qualquer duplicidade de auditorias.'
      },
      {
        icon: TrendingUp,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Progresso Atual e Contador de Pendentes no Topo',
        category: 'Gestão Operacional',
        description: 'O topo agora contabiliza o % real de progresso das auditorias concluídas e destaca exatamente quantas chamadas ainda estão pendentes de preenchimento.'
      },
      {
        icon: Edit2,
        iconColor: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
        title: 'Preenchimento Ágil pelo Botão Editar',
        category: 'Qualidade QA',
        description: 'Ao pressionar o botão editar, o auditor preenche com facilidade as informações pendentes: Protocolo MK, Cliente, Operador, Processo, Procedimento, Qualidade, Saída (FCR) e Parecer do auditor.'
      }
    ]
  },
  {
    version: 'v3.7.1',
    date: 'Outubro 2026',
    isCurrent: false,
    tag: 'Versão Anterior',
    summary: 'Atualização v3.7.1: Consolidação definitiva dos 3 Emblemas Oficiais de Feitos (Desempenho de Turno, Auditorias QA e TMA de Telefonia/Chat), layout minimalista e ultra-limpo nos cards de perfil sem textos redundantes ou tags auxiliares, e recalibração da progressão de níveis para a escala 1 a 3.',
    items: [
      {
        icon: Trophy,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Tríade Oficial de Emblemas de Feitos',
        category: 'Gamificação & Reconhecimento',
        description: 'Remoção do emblema de feedbacks e consolidação estrita dos 3 emblemas operacionais automatizados: Emblema de Desempenho (média de pontos no máx. 5% abaixo da média do turno ou superior), Emblema de Auditorias (% QA > 90%) e Emblema de TMA (Telefonia < 10m e Chat < 25m no mês vigente).'
      },
      {
        icon: Layout,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Cards de Perfil Ultra-Limpos & Minimalistas',
        category: 'Ergonomia Visual',
        description: 'Remoção da tag de resultado atual e dos textos explicativos em verde no rodapé dos cards de conquistas, conferindo um design limpo, focado na regra oficial e no status de desbloqueio.'
      },
      {
        icon: Sparkles,
        iconColor: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
        title: 'Calibração da Escala de Níveis (1 a 3)',
        category: 'Progressão Operacional',
        description: 'Ajuste matemático da escala de níveis do perfil para 1 a 3 ({conquistas}/3) perfeitamente alinhada com as 3 insígnias disponíveis na operação.'
      }
    ]
  },
  {
    version: 'v3.7',
    date: 'Outubro 2026',
    isCurrent: false,
    tag: 'Versão Anterior',
    summary: 'Nova grande atualização v3.7: Módulo Completo de Auditoria da Operação Terceirizada (Plantão Noturno / Equipes Externas) com validação anti-duplicidade de protocolos, atalhos rápidos para parecer do auditor, métricas de FCR, reincidência fora de horário, % de qualidade Positiva x Negativa e filtro por período com aproveitamento total do espaço em tela.',
    items: [
      {
        icon: ShieldCheck,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Nova Tela de Auditoria da Equipe Terceirizada',
        category: 'Qualidade & Auditoria Externa',
        description: 'Módulo dedicado para auditar chamadas da empresa terceirizada com registro de data obrigatória em branco para evitar erros, protocolo da chamada, status (Atendida/Abandonada), procedimentos (Conforme/Não conforme), qualidade (Positiva, Neutra, Negativa), processos (Sem acesso, Lentidão/Oscilação, Suporte TV, Informações, Assuntos Financeiros), operador com auto-complete em lista suspensa, protocolo ERP (MK) e nome do cliente.'
      },
      {
        icon: Zap,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Validação Anti-Duplicidade de Protocolo',
        category: 'Integridade de Dados',
        description: 'Bloqueio preventivo e alerta em tempo real caso o usuário tente cadastrar um protocolo que já existe no sistema, impedindo auditorias duplicadas e garantindo a fidedignidade dos registros.'
      },
      {
        icon: Sparkles,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Atalhos Rápidos no Parecer do Auditor',
        category: 'Produtividade & Agilidade',
        description: 'Botões de 1 clique para inserção imediata das conclusões mais recorrentes: "Problema foi resolvido remotamente pelo operador após procedimentos" e "Atendimento encaminhado para equipe N2/N3".'
      },
      {
        icon: BarChart3,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'KPIs Dedicados: FCR, Reincidência e Qualidade Estrita',
        category: 'Indicadores & Gestão',
        description: 'Cálculo de taxa de resolução no primeiro contato (FCR) baseado no desfecho da saída (Resolvido vs Encaminhado), índice de reincidência de clientes fora de horário comercial, e qualidade calculada exclusivamente na proporção Positivos x Negativos (neutros não desviam a média).'
      },
      {
        icon: Layout,
        iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        title: 'Visualização Otimizada & Filtro por Período Sem Scroll Horizontal',
        category: 'Interface & Ergonomia',
        description: 'Aproveitamento de 100% da largura útil da tela com grid responsivo e tabela compacta sem barras de rolagem lateral desnecessárias, além de filtros avançados por período, status, processo e operador.'
      },
      {
        icon: Trophy,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Sistema Automatizado dos 4 Emblemas Oficiais',
        category: 'Gamificação & Reconhecimento Operacional',
        description: 'Ativação 100% automatizada e parametrizada com os 4 emblemas oficiais da plataforma: Emblema de Feedbacks (relação positiva Positivos > Negativos), Emblema de Desempenho (média de pontos no máx. 5% abaixo da média do turno ou superior), Emblema de Auditorias (% QA > 90%) e Emblema de TMA (Telefonia < 10m e Chat < 25m no mês vigente).'
      }
    ]
  },
  {
    version: 'v3.6',
    date: 'Setembro 2026',
    isCurrent: false,
    tag: 'Versão Anterior',
    summary: 'Nova grande atualização v3.6: Tela de Perfil 360° para todos os usuários com Foto via PhotoUrl do Firebase, Nível de 1 a 8 no Card de Role & Foto, Emblemas de Feitos exclusivos da Gestão, Métricas Operacionais 100% Reais (TMA Telefonia/Chat, Pontuação e Auditorias), Tags de Redes (Básico, Médio e Avançado) e Atualização Oficial dos Expedientes da Operação e Plantão Terceirizado Noturno.',
    items: [
      {
        icon: User,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Tela de Perfil & Acesso Centralizado no Card de Role e Foto com Nível (1 a 8)',
        category: 'Perfil & Identidade',
        description: 'Acesso à tela de Perfil agora centralizado exclusivamente no Card do Usuário (onde detém sua Role, Foto oficial via PhotoUrl do Firebase e Nível calculado dinamicamente de 1 a 8 com base nos emblemas conquistados), otimizando a barra lateral.'
      },
      {
        icon: BarChart3,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Métricas Operacionais 100% Reais (Sem Mocks)',
        category: 'Desempenho & Métricas',
        description: 'Cálculo real de dados direto do Firestore: Média de TMA Telefonia (chamadas de voz), Média de TMA Chat (atendimentos Huggy), Média de Pontos de produtividade e % de Conformidade nas Auditorias de QA com atualização em tempo real.'
      },
      {
        icon: Trophy,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Emblemas de Feitos Concedidos Exclusivamente pela Gestão',
        category: 'Gamificação & Mérito',
        description: 'Os emblemas (Top TMA, Top Finalizações, Destaque QA, Guardião da Qualidade, FCR, Plantão de Ferro, Mestre em Redes, Veterano HubDesk) agora são homologados e concedidos exclusivamente pelo Gestor. Os demais membros podem visualizar suas conquistas e seu nível correspondente.'
      },
      {
        icon: Sun,
        iconColor: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20',
        title: 'Expedientes Oficiais Corrigidos & Operação Terceirizada (20:00 às 08:00)',
        category: 'Expediente & Escalas',
        description: 'Ajuste oficial dos horários: Manhã I (08:00 até 14:15), Manhã II (09:00 até 15:15), Tarde (11:00 até 17:15) e Noturno (13:45 até 20:00). A operação noturna externa (20:00 até às 08:00 por terceirizada) fica devidamente registrada nas configurações do sistema no Firestore para controle de plantões e futuras integrações.'
      },
      {
        icon: Network,
        iconColor: 'text-cyan-500 bg-cyan-500/10 border-cyan-500/20',
        title: 'Tags de Conhecimento em Redes & Canais de Comunicação',
        category: 'Competências & Contatos',
        description: 'Definição de proficiência em redes (Básico, Médio e Avançado), chips de habilidades técnicas (GPON, Mikrotik, OSPF, Wi-Fi 6), múltiplos e-mails secundários e link direto para WhatsApp e telefone de contato.'
      }
    ]
  },
  {
    version: 'v3.5',
    date: 'Setembro 2026',
    isCurrent: false,
    tag: 'Versão Anterior',
    summary: 'Novos modos globais de visualização: Modo Escuro de alto contraste e Modo Morno para conforto visual sem extremos, disponíveis em todas as telas.',
    items: [
      {
        icon: Moon,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Modo Escuro (Paleta Suave, Aveludada & Ergonomia Prolongada)',
        category: 'Aparência & Ergonomia',
        description: 'Reformulação completa do modo escuro, substituindo o preto absoluto por tons suaves e repousantes de ardósia (#0f1115) e carvão aveludado (#181a20). Unificação de todas as telas e canva sem descontinuidades, com tipografia suave e barra lateral harmonizada (#121419) para leitura contínua e sem ofuscamento.'
      },
      {
        icon: Coffee,
        iconColor: 'text-amber-700 bg-amber-600/10 border-amber-600/20',
        title: 'Modo Morno (Equilíbrio Sépia, Linho & Conforto Ocular)',
        category: 'Aparência & Ergonomia',
        description: 'O meio-termo ideal para quem não se adapta ao branco luminoso e nem ao escuro total. Paleta inspirada em linho aconchegante, pedra e tons terrosos suaves com tipografia espresso (#261f1c), preservando a barra lateral escura original e eliminando a fadiga visual sem poluição luminosa.'
      },
      {
        icon: Palette,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Seletor de Modo no Canto Superior Direito',
        category: 'Navegação & Sistema',
        description: 'Alternância instantânea de temas em 1 clique posicionada de forma limpa e padronizada exclusivamente no canto superior direito do sistema, presente tanto na visão de Administrador quanto de Colaborador com persistência automática no navegador.'
      }
    ]
  },
  {
    version: 'v3.4',
    date: 'Setembro 2026',
    isCurrent: false,
    tag: 'Versão Anterior',
    summary: 'Nova fórmula equitativa de Líder Geral, Dashboard 360° do Colaborador, Organograma Operacional reformulado com RBAC inteligente e Central de Demanda Diária.',
    items: [
      {
        icon: Network,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Organograma Operacional & RBAC de Edição',
        category: 'Organograma',
        description: 'Reformulação visual e funcional do Organograma Operacional: reconhecimento inteligente de permissões RBAC para Gestores e perfis com edição liberada, badges de status em tempo real (Modo Edição vs Somente Leitura), novo menu rápido de movimentação por clique (sem depender apenas de drag & drop), auto-distribuição inteligente por cargo cadastrado, busca e filtros por turno nos não alocados, e conector vertical hierárquico refinado.'
      },
      {
        icon: Activity,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Nova Central de Demanda e Fila Diária',
        category: 'Demanda Diária',
        description: 'Reformulação visual e analítica profunda do painel de Demanda Diária: novos filtros por presets de período (Mês Atual, 7, 15 e 30 dias, Mês Anterior, Últimos 3 Meses e Personalizado), filtros multicritério por canal (Chamados/Chats), tendência de saldo de fila (Reduziu, Subiu ou Estável), dia da semana (Seg a Dom) e busca rápida. Acompanha novos cards executivos de delta/saldo, gráficos com áreas gradientes de Início vs Fim, comparativo geral por dia da semana e exportação completa em CSV.'
      },
      {
        icon: Award,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Nova Fórmula do Líder Geral por Pontuação Média',
        category: 'Visão Geral KPIs',
        description: 'A determinação do Líder Geral por turno (Dia e Noite) foi atualizada para utilizar a pontuação média calculada com base nas avaliações efetivamente lançadas, eliminando a distorção da pontuação acumulada bruta. Agora, novos colaboradores e analistas com menos avaliações competem com o mesmo critério e mesma régua de justiça operacional.'
      },
      {
        icon: BarChart3,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Dashboard Individual 360° do Colaborador',
        category: 'Hub da Equipe',
        description: 'Reformulação total da tela de relatório individual no Hub da Equipe, transformando-a em uma central de inteligência analítica completa: consolidação do mês vigente por padrão, cards estatísticos de pontuação, finalizações, telefonia (voz), chat Huggy, TMAs e conformidade QA.'
      },
      {
        icon: Sliders,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Filtros Avançados de Período, Mês e Semanas de Avaliação',
        category: 'Filtros & Análise',
        description: 'Novos controles de navegação com atalhos rápidos (Mês Vigente, Mês Anterior, Últimos 3 Meses e Todo o Histórico), dropdown seletor de mês e filtro detalhado por semana de avaliação para analisar recortes específicos ou todo o período consolidado.'
      },
      {
        icon: TrendingUp,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Gráficos Analíticos Dinâmicos & Abas Operacionais',
        category: 'Visualização de Métricas',
        description: 'Gráficos interativos de produção semanal, curva de pontuação e evolução de tempos médios (TMA e TME), combinados com abas de foco em Voz, Chat Huggy, Produtividade e Auditorias QA, além de extrato detalhado semana a semana com exportação em CSV e impressão.'
      }
    ]
  },
  {
    version: 'v3.3',
    date: 'Setembro 2026',
    isCurrent: false,
    tag: 'Versão Anterior',
    summary: 'Análise detalhada passo a passo de auditorias QA, refatoração de todas as visões de Meu Histórico, alternância entre Tabela e Cards e novos filtros avançados.',
    items: [
      {
        icon: ShieldCheck,
        iconColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        title: 'Análise Detalhada de Auditoria QA com Etapas',
        category: 'Qualidade & Auditoria',
        description: 'Substituição do resumo simples por uma análise aprofundada passo a passo (Etapa 01, 02...), exibindo o status de cada critério avaliado, apontamentos específicos do auditor, barra de aproveitamento percentual segmentada e filtros internos de etapas.'
      },
      {
        icon: History,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Refatoração Completa das Visões de Meu Histórico',
        category: 'Experiência do Colaborador',
        description: 'Reformulação integral de todos os modais detalhados: Feedbacks com categorização visual (Elogio, Ponto de Melhoria, Orientação), Avaliações Semanais com score consolidado e fórmula transparente de cálculo, e Avaliação Mensal 1:1 com pontuação por pilares e PDI.'
      },
      {
        icon: Layers,
        iconColor: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
        title: 'Novas Visualizações: Modo Tabela e Modo Cards',
        category: 'Visualização de Dados',
        description: 'Adicionada alternância fluida entre visualização em Tabela detalhada e Grade de Cards visuais interativos, acompanhada por um mini-dashboard de 4 métricas resumidas que se adaptam dinamicamente a cada aba.'
      },
      {
        icon: Filter,
        iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        title: 'Filtros Avançados & Exportação CSV',
        category: 'Produtividade & Gestão',
        description: 'Novo conjunto de filtros combinados: busca instantânea por protocolo, auditor ou processo; atalhos de período rápido (7 dias, 30 dias, mês atual); filtros por status e processo QA; ordenação flexível e exportação dos dados filtrados para CSV.'
      }
    ]
  },
  {
    version: 'v3.2',
    date: 'Setembro 2026',
    isCurrent: false,
    tag: 'Versão Anterior',
    summary: 'Redesenho da tela de login, visualização direta de changelog, nova animação e padronização visual.',
    items: [
      {
        icon: Layout,
        iconColor: 'text-red-500 bg-red-500/10 border-red-500/20',
        title: 'Nova Tela de Login & Changelog Visível',
        category: 'Interface & Acesso',
        description: 'Redesenho completo da interface de autenticação com feed direto de atualizações na tela principal, permitindo acompanhar novidades antes mesmo de efetuar o login.'
      },
      {
        icon: Palette,
        iconColor: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
        title: 'Padronização do Favicon & Tipografia Brand',
        category: 'Identidade Visual',
        description: 'Substituição da logo antiga pelo ícone oficial do favicon na tela de login e barras de navegação, com aplicação da nova tipografia geométrica moderna (.font-brand).'
      },
      {
        icon: Flame,
        iconColor: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
        title: 'Animação Atmosférica de Bolhas Ascendentes',
        category: 'Efeitos Visuais',
        description: 'Nova camada dinâmica no plano de fundo com bolhas e partículas luminosas subindo suavemente até 70% da altura da tela e dissipando de forma natural.'
      }
    ]
  },
  {
    version: 'v3.1',
    date: 'Setembro 2026',
    isCurrent: false,
    tag: 'Versão Anterior',
    summary: 'Refinamento de ícones e grandes novidades nas telas de auditoria QA.',
    items: [
      {
        icon: Palette,
        iconColor: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
        title: 'Alterado ícone do sistema',
        category: 'Identidade Visual',
        description: 'Atualização e refinamento do ícone oficial e dos elementos de identidade visual da aplicação.'
      },
      {
        icon: ShieldCheck,
        iconColor: 'text-red-400 bg-red-500/10 border-red-500/20',
        title: 'Atualização de visualização na tela de auditorias QA',
        category: 'Módulo de Qualidade',
        description: 'Novo painel completo com indicadores em tempo real, ranking de conformidade com pódio da equipe, gráficos analíticos e histórico detalhado com paginação e inspeção rápida.'
      },
      {
        icon: Sliders,
        iconColor: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
        title: 'Atualização na tela de adição de processos de auditoria',
        category: 'Processos & Checklists',
        description: 'Fluxo aprimorado para cadastro e edição de processos de QA, com categorização dinâmica, gerenciamento ágil de perguntas e pré-visualização interativa antes da publicação.'
      }
    ]
  }
];
