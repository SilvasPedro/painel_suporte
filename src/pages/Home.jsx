import React, { useEffect, useMemo, useState } from 'react';
import { Search, X, ArrowUpRight, Compass, Loader2, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../context/PermissionsContext';
import { resolveAccessLevel } from '../services/rbac';
import { subscribeHomeLinks } from '../services/homeLinks';
import { groupLinksByCategory, firstName, normalizeHomeLinks, UNCATEGORIZED_ID } from '../utils/homeLinks';
import { MagicCard } from '../components/magicui';
import { EmptyState } from '../components/ui';
import LinkIcon from '../components/home/LinkIcon';
import QuickAddLinkModal from '../components/home/QuickAddLinkModal';

// Quem pode cadastrar links direto da Central (espelha as regras do Firestore: Supervisor, Líder e Apoio; Colaborador e Qualidade não gravam)
const LINK_EDITOR_LEVELS = ['gestor', 'supervisor', 'apoio'];

// Cor do ícone por posição da categoria (ícones de lista; imagens ficam em tile claro)
const TILE_COLORS = [
    'bg-rose-600 text-white',
    'bg-indigo-600 text-white',
    'bg-emerald-600 text-white',
    'bg-amber-500 text-white',
    'bg-sky-600 text-white',
    'bg-fuchsia-600 text-white',
    'bg-teal-600 text-white',
    'bg-orange-600 text-white'
];

const greeting = (date = new Date()) => {
    const h = date.getHours();
    if (h < 12) return 'Bom dia';
    if (h < 18) return 'Boa tarde';
    return 'Boa noite';
};

const LinkCard = ({ link, tone }) => {
    const isImage = !link.icon || link.icon.startsWith('http');
    let host = '';
    try { host = new URL(link.url).hostname.replace(/^www\./, ''); } catch { host = ''; }

    return (
        <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            title={`Abrir ${link.name}`}
        >
            <MagicCard className="h-full p-4 flex items-center gap-3.5 shadow-2xs hover:shadow-md">
                <div className={`icon-3d w-12 h-12 shrink-0 rounded-xl flex items-center justify-center ${isImage ? 'bg-white text-slate-600 border border-slate-200' : tone}`}>
                    <LinkIcon icon={link.icon} url={link.url} className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-primary-hub truncate">{link.name}</p>
                    {host && <p className="text-[11px] text-secondary-hub truncate">{host}</p>}
                </div>
                <ArrowUpRight className="w-4 h-4 text-secondary-hub opacity-0 group-hover:opacity-100 transition-opacity shrink-0" aria-hidden="true" />
            </MagicCard>
        </a>
    );
};

const Home = ({ onNavigate }) => {
    const { currentUser } = useAuth();
    const { canView } = usePermissions();
    const [data, setData] = useState({ categories: [], links: [] });
    const [loading, setLoading] = useState(true);
    const [query, setQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('all');
    const [addOpen, setAddOpen] = useState(false);

    useEffect(() => {
        const unsubscribe = subscribeHomeLinks((fresh) => {
            setData(normalizeHomeLinks(fresh));
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const allSections = useMemo(() => groupLinksByCategory(data), [data]);
    const sections = useMemo(() => {
        const searched = groupLinksByCategory(data, { query });
        return activeCategory === 'all' ? searched : searched.filter(s => s.id === activeCategory);
    }, [data, query, activeCategory]);

    const totalLinks = data.links.length;
    const name = firstName(currentUser?.name || currentUser?.email?.split('@')[0]);
    const canManage = canView('settings');
    const canAddLinks = LINK_EDITOR_LEVELS.includes(resolveAccessLevel(currentUser));

    return (
        <div className="flex-1 overflow-y-auto bg-canvas">
            <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-6">
                {/* Boas-vindas */}
                <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-rose-500">{greeting()}</p>
                        <h1 className="text-2xl sm:text-3xl font-black text-primary-hub mt-1">
                            Bem-vindo, {name}
                        </h1>
                        <p className="text-sm text-secondary-hub mt-1">
                            Central de Links: acesso rápido aos sistemas e serviços do dia a dia do suporte.
                        </p>
                    </div>
                    <div className="flex w-full sm:w-auto items-center gap-2">
                    {canAddLinks && (
                        <button
                            type="button"
                            onClick={() => setAddOpen(true)}
                            className="btn-3d inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                            <Plus className="w-4 h-4" aria-hidden="true" /> Novo link
                        </button>
                    )}
                    <div className="relative w-full sm:w-72">
                        <Search className="w-4 h-4 text-secondary-hub absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Buscar sistema..."
                            aria-label="Buscar sistema"
                            className="w-full bg-surface border border-subtle rounded-xl pl-9 pr-9 py-2.5 text-sm text-primary-hub placeholder:text-secondary-hub focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                        />
                        {query && (
                            <button
                                type="button"
                                onClick={() => setQuery('')}
                                aria-label="Limpar busca"
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-secondary-hub hover:text-primary-hub cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                    </div>
                </header>

                {/* Filtro por categoria */}
                {allSections.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Categorias">
                        {[{ id: 'all', name: `Todos (${totalLinks})` }, ...allSections.map(s => ({ id: s.id, name: `${s.name} (${s.links.length})` }))].map(chip => (
                            <button
                                key={chip.id}
                                type="button"
                                role="tab"
                                aria-selected={activeCategory === chip.id}
                                onClick={() => setActiveCategory(chip.id)}
                                className={`px-3.5 py-1.5 rounded-full text-xs whitespace-nowrap border transition-all cursor-pointer ${
                                    activeCategory === chip.id
                                        ? 'bg-rose-600 text-white border-transparent font-bold shadow-xs'
                                        : 'bg-surface text-secondary-hub border-subtle hover:text-primary-hub font-medium'
                                }`}
                            >
                                {chip.name}
                            </button>
                        ))}
                    </div>
                )}

                {/* Conteúdo */}
                {loading ? (
                    <div className="flex items-center justify-center py-20 text-secondary-hub">
                        <Loader2 className="w-6 h-6 animate-spin" aria-label="Carregando" />
                    </div>
                ) : totalLinks === 0 ? (
                    <div className="bg-surface border border-subtle rounded-2xl p-8">
                        <EmptyState
                            icon={Compass}
                            title="Nenhum link cadastrado ainda"
                            description={canManage
                                ? 'Cadastre os sistemas do setor em Configurações > Central de Links.'
                                : 'Peça a um Supervisor para cadastrar os sistemas do setor.'}
                            actionLabel={canManage && onNavigate ? 'Abrir Configurações' : undefined}
                            onAction={canManage && onNavigate ? () => onNavigate('settings') : undefined}
                        />
                    </div>
                ) : sections.length === 0 ? (
                    <div className="bg-surface border border-subtle rounded-2xl p-8">
                        <EmptyState icon={Search} title="Nada encontrado" description={`Nenhum sistema corresponde a "${query}".`} />
                    </div>
                ) : (
                    sections.map((section) => {
                        const idx = Math.max(0, data.categories.findIndex(c => c.id === section.id));
                        const tone = TILE_COLORS[(section.id === UNCATEGORIZED_ID ? TILE_COLORS.length - 1 : idx) % TILE_COLORS.length];
                        return (
                            <section key={section.id} aria-labelledby={`cat-${section.id}`} className="space-y-3">
                                <div className="flex items-center gap-3">
                                    <h2 id={`cat-${section.id}`} className="text-sm font-bold text-primary-hub">{section.name}</h2>
                                    <span className="text-[11px] font-semibold text-secondary-hub bg-subtle border border-subtle rounded-full px-2 py-0.5">
                                        {section.links.length}
                                    </span>
                                    <div className="flex-1 h-px bg-[var(--border-subtle,#e2e8f0)] opacity-60" />
                                </div>
                                <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                    {section.links.map(link => (
                                        <LinkCard key={link.id} link={link} tone={tone} />
                                    ))}
                                </div>
                            </section>
                        );
                    })
                )}
            </div>
            {canAddLinks && <QuickAddLinkModal isOpen={addOpen} onClose={() => setAddOpen(false)} data={data} />}
        </div>
    );
};

export default Home;
