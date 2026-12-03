import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Plus, Pencil, Trash2, Check, X, Loader2, FolderPlus, ExternalLink, Search, ArrowUp, ArrowDown } from 'lucide-react';
import { subscribeHomeLinks, saveHomeLinks } from '../../services/homeLinks';
import {
    ICON_CATALOG, MAX_LINKS, MAX_CATEGORIES, MAX_NAME, MAX_CATEGORY,
    cleanLinkName, cleanCategoryName, normalizeUrl, normalizeIconRef, newId, normalizeHomeLinks, moveCategory
} from '../../utils/homeLinks';
import { useNotification } from '../../context/NotificationContext';
import { usePermissions } from '../../context/PermissionsContext';
import LinkIcon, { ICON_COMPONENTS } from '../home/LinkIcon';

const EMPTY_FORM = { id: null, name: '', url: '', categoryId: '', iconMode: 'auto', iconLucide: 'Globe', iconUrl: '' };

const inputCls = 'w-full bg-subtle border border-subtle rounded-xl px-3 py-2 text-sm text-primary-hub placeholder:text-secondary-hub focus:outline-none focus:ring-2 focus:ring-rose-500/40 disabled:opacity-60';
const labelCls = 'block text-xs font-semibold text-secondary-hub mb-1';

/** Rola até o topo o primeiro contêiner com barra de rolagem acima do elemento (e a janela, se for o caso). */
const scrollToTop = (el) => {
    let node = el?.parentElement;
    while (node && node !== document.body) {
        const { overflowY } = getComputedStyle(node);
        if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
            node.scrollTo({ top: 0, behavior: 'smooth' });
        }
        node = node.parentElement;
    }
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
};

const formToIcon = (f) => {
    if (f.iconMode === 'lucide') return `lucide:${f.iconLucide}`;
    if (f.iconMode === 'image') return f.iconUrl.trim();
    return '';
};

const linkToForm = (link) => {
    if (link.icon.startsWith('lucide:')) return { ...EMPTY_FORM, ...link, iconMode: 'lucide', iconLucide: link.icon.slice(7) };
    if (link.icon) return { ...EMPTY_FORM, ...link, iconMode: 'image', iconUrl: link.icon };
    return { ...EMPTY_FORM, ...link, iconMode: 'auto' };
};

export const HomeLinksTab = () => {
    const { showToast } = useNotification();
    const { canEdit } = usePermissions();
    const isEditable = canEdit('settings');

    const [data, setData] = useState({ categories: [], links: [] });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [newCategory, setNewCategory] = useState('');
    const [editingCategory, setEditingCategory] = useState(null); // { id, name }
    const [form, setForm] = useState(EMPTY_FORM);
    const [search, setSearch] = useState('');
    const rootRef = useRef(null);
    const nameInputRef = useRef(null);

    useEffect(() => {
        const unsubscribe = subscribeHomeLinks((fresh) => {
            setData(fresh);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const persist = async (next, okMessage) => {
        setSaving(true);
        try {
            await saveHomeLinks(next);
            if (okMessage) showToast(okMessage, 'success');
            return true;
        } catch {
            showToast('Não foi possível salvar. Verifique sua permissão e tente novamente.', 'error');
            return false;
        } finally {
            setSaving(false);
        }
    };

    // ---------- Categorias ----------
    const handleAddCategory = async (e) => {
        e.preventDefault();
        const name = cleanCategoryName(newCategory);
        if (!name) return;
        if (data.categories.length >= MAX_CATEGORIES) {
            showToast(`Limite de ${MAX_CATEGORIES} categorias atingido.`, 'error');
            return;
        }
        if (data.categories.some(c => c.name.toLowerCase() === name.toLowerCase())) {
            showToast('Já existe uma categoria com esse nome.', 'error');
            return;
        }
        const ok = await persist({ ...data, categories: [...data.categories, { id: newId('cat'), name }] }, `Categoria "${name}" criada.`);
        if (ok) setNewCategory('');
    };

    const handleRenameCategory = async () => {
        const name = cleanCategoryName(editingCategory?.name);
        if (!name) return;
        if (data.categories.some(c => c.id !== editingCategory.id && c.name.toLowerCase() === name.toLowerCase())) {
            showToast('Já existe uma categoria com esse nome.', 'error');
            return;
        }
        const ok = await persist({ ...data, categories: data.categories.map(c => (c.id === editingCategory.id ? { ...c, name } : c)) }, 'Categoria renomeada.');
        if (ok) setEditingCategory(null);
    };

    const handleMoveCategory = async (cat, direction) => {
        const moved = moveCategory(data.categories, cat.id, direction);
        if (moved === data.categories) return;
        await persist({ ...data, categories: moved }, `Grupo "${cat.name}" movido.`);
    };

    const handleDeleteCategory = async (cat) => {
        const count = data.links.filter(l => l.categoryId === cat.id).length;
        const extra = count > 0 ? ` Os ${count} link(s) dela passarão para "Outros".` : '';
        if (!window.confirm(`Excluir a categoria "${cat.name}"?${extra}`)) return;
        await persist({
            categories: data.categories.filter(c => c.id !== cat.id),
            links: data.links.map(l => (l.categoryId === cat.id ? { ...l, categoryId: '' } : l))
        }, `Categoria "${cat.name}" excluída.`);
    };

    // ---------- Links ----------
    const handleSaveLink = async (e) => {
        e.preventDefault();
        const name = cleanLinkName(form.name);
        const url = normalizeUrl(form.url);
        if (!name) { showToast('Informe o nome do serviço.', 'error'); return; }
        if (!url) { showToast('Informe um endereço válido (http ou https).', 'error'); return; }

        const rawIcon = formToIcon(form);
        const icon = normalizeIconRef(rawIcon);
        if (rawIcon && !icon) { showToast('O endereço da imagem do ícone é inválido.', 'error'); return; }

        const entry = { id: form.id || newId('lnk'), name, url, categoryId: form.categoryId, icon };
        let links;
        if (form.id) {
            links = data.links.map(l => (l.id === form.id ? entry : l));
        } else {
            if (data.links.length >= MAX_LINKS) { showToast(`Limite de ${MAX_LINKS} links atingido.`, 'error'); return; }
            links = [...data.links, entry];
        }
        const ok = await persist(normalizeHomeLinks({ ...data, links }), form.id ? 'Link atualizado.' : `"${name}" adicionado à Central de Links.`);
        if (ok) setForm(EMPTY_FORM);
    };

    const handleDeleteLink = async (link) => {
        if (!window.confirm(`Remover "${link.name}" da Central de Links?`)) return;
        if (form.id === link.id) setForm(EMPTY_FORM);
        await persist({ ...data, links: data.links.filter(l => l.id !== link.id) }, `"${link.name}" removido.`);
    };

    // Ao editar, volta ao topo da tela e leva o cursor ao nome do serviço
    const handleEditLink = (link) => {
        setForm(linkToForm(link));
        scrollToTop(rootRef.current);
        setTimeout(() => nameInputRef.current?.focus({ preventScroll: true }), 250);
    };

    const filteredLinks = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return data.links;
        const catName = (id) => data.categories.find(c => c.id === id)?.name || 'Outros';
        return data.links.filter(l =>
            l.name.toLowerCase().includes(q) || l.url.toLowerCase().includes(q) || catName(l.categoryId).toLowerCase().includes(q)
        );
    }, [data, search]);

    const previewIcon = normalizeIconRef(formToIcon(form));
    const previewUrl = normalizeUrl(form.url);

    if (loading) {
        return <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-secondary-hub" aria-label="Carregando" /></div>;
    }

    const categoryName = (id) => data.categories.find(c => c.id === id)?.name || 'Outros';

    return (
        <div ref={rootRef} className="w-full min-w-0 space-y-6">
            <div className="w-full bg-surface rounded-3xl border border-subtle shadow-xs p-6 lg:p-8 space-y-6">
                <div className="border-b border-subtle pb-5">
                    <h2 className="text-lg sm:text-xl font-bold text-primary-hub flex items-center gap-2">
                        <Compass className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                        Central de Links
                    </h2>
                    <p className="text-xs sm:text-sm text-secondary-hub mt-0.5 leading-relaxed">
                        Cadastre os sistemas usados no dia a dia do suporte. Eles aparecem como cartões na Central de Links (Meu Espaço), agrupados por categoria.
                    </p>
                </div>

                {!isEditable && (
                    <p className="text-xs text-amber-700 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
                        Seu perfil só pode visualizar esta lista.
                    </p>
                )}

                {/* Categorias */}
                <section className="space-y-3" aria-labelledby="home-cats">
                    <h3 id="home-cats" className="text-sm font-bold text-primary-hub">Categorias (grupos)</h3>
                    <p className="text-xs text-secondary-hub">A ordem abaixo é a ordem em que os grupos aparecem na Central de Links. Use as setas para mudar. Links sem categoria ficam sempre no fim, em &quot;Outros&quot;.</p>
                    <div className="flex flex-wrap gap-2">
                        {data.categories.length === 0 && <span className="text-xs text-secondary-hub">Nenhuma categoria criada.</span>}
                        {data.categories.map((cat, catIndex) => (
                            <div key={cat.id} className="flex items-center gap-1 bg-subtle border border-subtle rounded-full pl-3 pr-1 py-1">
                                {editingCategory?.id === cat.id ? (
                                    <>
                                        <input
                                            autoFocus
                                            value={editingCategory.name}
                                            maxLength={MAX_CATEGORY}
                                            aria-label="Novo nome da categoria"
                                            onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                                            onKeyDown={(e) => { if (e.key === 'Enter') handleRenameCategory(); if (e.key === 'Escape') setEditingCategory(null); }}
                                            className="bg-transparent text-xs text-primary-hub w-28 focus:outline-none"
                                        />
                                        <button type="button" onClick={handleRenameCategory} disabled={saving} aria-label="Confirmar" className="p-1 rounded-full text-emerald-600 hover:bg-surface cursor-pointer"><Check className="w-3.5 h-3.5" /></button>
                                        <button type="button" onClick={() => setEditingCategory(null)} aria-label="Cancelar" className="p-1 rounded-full text-secondary-hub hover:bg-surface cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                                    </>
                                ) : (
                                    <>
                                        <span className="text-xs font-semibold text-primary-hub">{cat.name}</span>
                                        <span className="text-[10px] text-secondary-hub">({data.links.filter(l => l.categoryId === cat.id).length})</span>
                                        {isEditable && (
                                            <>
                                                <button type="button" onClick={() => handleMoveCategory(cat, -1)} disabled={saving || catIndex === 0} aria-label={`Mover ${cat.name} para antes`} title="Mover para antes" className="p-1 rounded-full text-secondary-hub hover:bg-surface cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"><ArrowUp className="w-3 h-3 -rotate-90" /></button>
                                                <button type="button" onClick={() => handleMoveCategory(cat, 1)} disabled={saving || catIndex === data.categories.length - 1} aria-label={`Mover ${cat.name} para depois`} title="Mover para depois" className="p-1 rounded-full text-secondary-hub hover:bg-surface cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"><ArrowDown className="w-3 h-3 -rotate-90" /></button>
                                                <button type="button" onClick={() => setEditingCategory({ id: cat.id, name: cat.name })} aria-label={`Renomear ${cat.name}`} className="p-1 rounded-full text-secondary-hub hover:bg-surface cursor-pointer"><Pencil className="w-3 h-3" /></button>
                                                <button type="button" onClick={() => handleDeleteCategory(cat)} disabled={saving} aria-label={`Excluir ${cat.name}`} className="p-1 rounded-full text-rose-600 hover:bg-surface cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                                            </>
                                        )}
                                    </>
                                )}
                            </div>
                        ))}
                    </div>
                    {isEditable && (
                        <form onSubmit={handleAddCategory} className="flex gap-2 max-w-md">
                            <input
                                value={newCategory}
                                maxLength={MAX_CATEGORY}
                                onChange={(e) => setNewCategory(e.target.value)}
                                placeholder="Nova categoria (ex.: Atendimento, Rede, Financeiro)"
                                aria-label="Nome da nova categoria"
                                className={inputCls}
                            />
                            <button type="submit" disabled={saving || !newCategory.trim()} className="btn-3d inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer whitespace-nowrap">
                                <FolderPlus className="w-4 h-4" /> Criar
                            </button>
                        </form>
                    )}
                </section>

                {/* Formulário de link */}
                {isEditable && (
                    <form onSubmit={handleSaveLink} className="space-y-4 border-t border-subtle pt-6" aria-label="Formulário de link">
                        <h3 className="text-sm font-bold text-primary-hub">{form.id ? 'Editar link' : 'Adicionar novo link'}</h3>
                        <div className="grid gap-4 md:grid-cols-3">
                            <div>
                                <label className={labelCls} htmlFor="hl-name">Nome do serviço</label>
                                <input id="hl-name" ref={nameInputRef} value={form.name} maxLength={MAX_NAME} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Zendesk" className={inputCls} />
                            </div>
                            <div>
                                <label className={labelCls} htmlFor="hl-url">Endereço (URL)</label>
                                <input id="hl-url" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://..." inputMode="url" className={inputCls} />
                            </div>
                            <div>
                                <label className={labelCls} htmlFor="hl-cat">Categoria</label>
                                <select id="hl-cat" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className={inputCls}>
                                    <option value="">Outros (sem categoria)</option>
                                    {data.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <span className={labelCls}>Ícone</span>
                            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Tipo de ícone">
                                {[['auto', 'Automático (ícone do site)'], ['lucide', 'Escolher da lista'], ['image', 'Endereço de uma imagem']].map(([mode, label]) => (
                                    <button
                                        key={mode}
                                        type="button"
                                        role="radio"
                                        aria-checked={form.iconMode === mode}
                                        onClick={() => setForm({ ...form, iconMode: mode })}
                                        className={`px-3 py-1.5 rounded-full text-xs border cursor-pointer transition-all ${form.iconMode === mode ? 'bg-rose-600 text-white border-transparent font-bold' : 'bg-subtle text-secondary-hub border-subtle font-medium hover:text-primary-hub'}`}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>

                            {form.iconMode === 'lucide' && (
                                <div className="grid grid-cols-8 sm:grid-cols-10 gap-1.5 max-w-xl" role="radiogroup" aria-label="Ícones disponíveis">
                                    {ICON_CATALOG.map(name => {
                                        const Comp = ICON_COMPONENTS[name];
                                        return (
                                            <button
                                                key={name}
                                                type="button"
                                                role="radio"
                                                aria-checked={form.iconLucide === name}
                                                aria-label={name}
                                                title={name}
                                                onClick={() => setForm({ ...form, iconLucide: name })}
                                                className={`aspect-square flex items-center justify-center rounded-lg border cursor-pointer ${form.iconLucide === name ? 'bg-rose-600 text-white border-transparent' : 'bg-subtle text-secondary-hub border-subtle hover:text-primary-hub'}`}
                                            >
                                                <Comp className="w-4 h-4" />
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                            {form.iconMode === 'image' && (
                                <input value={form.iconUrl} onChange={(e) => setForm({ ...form, iconUrl: e.target.value })} placeholder="https://site.com/logo.png" aria-label="Endereço da imagem do ícone" inputMode="url" className={`${inputCls} max-w-xl`} />
                            )}

                            <div className="flex items-center gap-3 pt-1">
                                <div className="icon-3d w-11 h-11 rounded-xl flex items-center justify-center bg-white text-slate-600 border border-slate-200">
                                    <LinkIcon icon={previewIcon} url={previewUrl} className="w-5 h-5" />
                                </div>
                                <span className="text-xs text-secondary-hub">Pré-visualização do ícone</span>
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <button type="submit" disabled={saving} className="btn-3d inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer">
                                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : form.id ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                                {form.id ? 'Salvar alterações' : 'Adicionar link'}
                            </button>
                            {form.id && (
                                <button type="button" onClick={() => setForm(EMPTY_FORM)} className="px-4 py-2.5 rounded-xl border border-subtle bg-subtle text-xs font-semibold text-secondary-hub hover:text-primary-hub cursor-pointer">
                                    Cancelar edição
                                </button>
                            )}
                        </div>
                    </form>
                )}

                {/* Lista */}
                <section className="space-y-3 border-t border-subtle pt-6" aria-labelledby="home-list">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <h3 id="home-list" className="text-sm font-bold text-primary-hub">
                            Links cadastrados ({search.trim() ? `${filteredLinks.length} de ${data.links.length}` : data.links.length})
                        </h3>
                        {data.links.length > 0 && (
                            <div className="relative w-full sm:w-72">
                                <Search className="w-4 h-4 text-secondary-hub absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Buscar por nome, endereço ou categoria..."
                                    aria-label="Buscar nos links cadastrados"
                                    className={`${inputCls} pl-9`}
                                />
                            </div>
                        )}
                    </div>
                    {data.links.length === 0 ? (
                        <p className="text-xs text-secondary-hub">Nenhum link cadastrado.</p>
                    ) : filteredLinks.length === 0 ? (
                        <p className="text-xs text-secondary-hub">Nenhum link encontrado para "{search.trim()}".</p>
                    ) : (
                        <ul className="divide-y divide-subtle border border-subtle rounded-2xl overflow-hidden">
                            {filteredLinks.map(link => (
                                <li key={link.id} className="flex items-center gap-3 px-3 py-2.5 bg-surface">
                                    <div className="w-9 h-9 shrink-0 rounded-lg flex items-center justify-center bg-white text-slate-600 border border-slate-200">
                                        <LinkIcon icon={link.icon} url={link.url} className="w-5 h-5" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-semibold text-primary-hub truncate">{link.name}</p>
                                        <p className="text-[11px] text-secondary-hub truncate">{categoryName(link.categoryId)} &bull; {link.url}</p>
                                    </div>
                                    <a href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${link.name}`} className="p-2 rounded-lg text-secondary-hub hover:text-primary-hub hover:bg-subtle"><ExternalLink className="w-4 h-4" /></a>
                                    {isEditable && (
                                        <>
                                            <button type="button" onClick={() => handleEditLink(link)} aria-label={`Editar ${link.name}`} className="p-2 rounded-lg text-secondary-hub hover:text-primary-hub hover:bg-subtle cursor-pointer"><Pencil className="w-4 h-4" /></button>
                                            <button type="button" onClick={() => handleDeleteLink(link)} disabled={saving} aria-label={`Remover ${link.name}`} className="p-2 rounded-lg text-rose-600 hover:bg-subtle cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                                        </>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </div>
    );
};

export default HomeLinksTab;
