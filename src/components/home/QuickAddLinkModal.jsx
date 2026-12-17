import React, { useState } from 'react';
import { Plus, Loader2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { saveHomeLinks } from '../../services/homeLinks';
import {
    ICON_CATALOG, MAX_LINKS, MAX_NAME,
    cleanLinkName, normalizeUrl, normalizeIconRef, newId, normalizeHomeLinks
} from '../../utils/homeLinks';
import { useNotification } from '../../context/NotificationContext';
import LinkIcon, { ICON_COMPONENTS } from './LinkIcon';

const EMPTY_FORM = { name: '', url: '', categoryId: '', iconMode: 'auto', iconLucide: 'Globe', iconUrl: '' };
const inputCls = 'w-full bg-subtle border border-subtle rounded-xl px-3 py-2 text-sm text-primary-hub placeholder:text-secondary-hub focus:outline-none focus:ring-2 focus:ring-rose-500/40 disabled:opacity-60';
const labelCls = 'block text-xs font-semibold text-secondary-hub mb-1';

const formToIcon = (f) => {
    if (f.iconMode === 'lucide') return `lucide:${f.iconLucide}`;
    if (f.iconMode === 'image') return f.iconUrl.trim();
    return '';
};

/** Atalho para cadastrar um link novo direto da Central de Links, sem ir às Configurações. */
export const QuickAddLinkModal = ({ isOpen, onClose, data }) => {
    const { showToast } = useNotification();
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);

    const close = () => {
        if (saving) return;
        setForm(EMPTY_FORM);
        onClose();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const name = cleanLinkName(form.name);
        const url = normalizeUrl(form.url);
        if (!name) { showToast('Informe o nome do serviço.', 'error'); return; }
        if (!url) { showToast('Informe um endereço válido (http ou https).', 'error'); return; }
        const rawIcon = formToIcon(form);
        const icon = normalizeIconRef(rawIcon);
        if (rawIcon && !icon) { showToast('O endereço da imagem do ícone é inválido.', 'error'); return; }
        if (data.links.length >= MAX_LINKS) { showToast(`Limite de ${MAX_LINKS} links atingido.`, 'error'); return; }

        setSaving(true);
        try {
            const entry = { id: newId('lnk'), name, url, categoryId: form.categoryId, icon };
            await saveHomeLinks(normalizeHomeLinks({ ...data, links: [...data.links, entry] }));
            showToast(`"${name}" adicionado à Central de Links.`, 'success');
            setForm(EMPTY_FORM);
            onClose();
        } catch {
            showToast('Não foi possível salvar. Verifique sua permissão e tente novamente.', 'error');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={close}
            title="Adicionar novo link"
            description="O link aparece para toda a equipe na Central de Links."
            size="lg"
            closeOnOverlay={false}
        >
            <form onSubmit={handleSubmit} className="space-y-4" aria-label="Novo link">
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className={labelCls} htmlFor="qal-name">Nome do serviço</label>
                        <input id="qal-name" autoFocus value={form.name} maxLength={MAX_NAME} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Zendesk" className={inputCls} />
                    </div>
                    <div>
                        <label className={labelCls} htmlFor="qal-cat">Categoria</label>
                        <select id="qal-cat" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className={inputCls}>
                            <option value="">Outros (sem categoria)</option>
                            {data.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    </div>
                </div>
                <div>
                    <label className={labelCls} htmlFor="qal-url">Endereço (URL)</label>
                    <input id="qal-url" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://..." inputMode="url" className={inputCls} />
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
                        <div className="grid grid-cols-8 sm:grid-cols-10 gap-1.5" role="radiogroup" aria-label="Ícones disponíveis">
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
                        <input value={form.iconUrl} onChange={(e) => setForm({ ...form, iconUrl: e.target.value })} placeholder="https://site.com/logo.png" aria-label="Endereço da imagem do ícone" inputMode="url" className={inputCls} />
                    )}
                    <div className="flex items-center gap-3 pt-1">
                        <div className="icon-3d w-11 h-11 rounded-xl flex items-center justify-center bg-white text-slate-600 border border-slate-200">
                            <LinkIcon icon={normalizeIconRef(formToIcon(form))} url={normalizeUrl(form.url)} className="w-5 h-5" />
                        </div>
                        <span className="text-xs text-secondary-hub">Pré-visualização do ícone</span>
                    </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-subtle">
                    <button type="button" onClick={close} disabled={saving} className="px-4 py-2.5 rounded-xl border border-subtle bg-subtle text-xs font-semibold text-secondary-hub hover:text-primary-hub cursor-pointer disabled:opacity-50">
                        Cancelar
                    </button>
                    <button type="submit" disabled={saving} className="btn-3d inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer">
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        Adicionar link
                    </button>
                </div>
            </form>
        </Modal>
    );
};

export default QuickAddLinkModal;
