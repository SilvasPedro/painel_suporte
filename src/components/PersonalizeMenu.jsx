import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Palette, Check, Sun, Moon, Coffee, Box, Square, Snowflake, PartyPopper, CalendarClock, Ban } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { FONTS } from '../utils/fontMode';
import { getSeasonChoice, setSeason, subscribeSeason, getActiveSeason } from '../utils/seasonMode';

const THEME_OPTIONS = [
    { id: 'light', label: 'Claro', icon: Sun, color: 'text-amber-500' },
    { id: 'warm', label: 'Morno', icon: Coffee, color: 'text-amber-700' },
    { id: 'dark', label: 'Escuro', icon: Moon, color: 'text-red-500' }
];

const DEPTH_OPTIONS = [
    { id: '3d', label: 'Efeito 3D', icon: Box },
    { id: 'flat', label: 'Flat', icon: Square }
];

const SEASON_OPTIONS = [
    { id: 'auto', label: 'Automático', hint: 'Natal e Ano Novo pela data', icon: CalendarClock },
    { id: 'none', label: 'Nenhum', hint: 'Sem efeitos sazonais', icon: Ban },
    { id: 'christmas', label: 'Natal', hint: 'Neve caindo e molduras', icon: Snowflake },
    { id: 'newyear', label: 'Ano Novo', hint: 'Confete e faíscas', icon: PartyPopper }
];

function Section({ title, children }) {
    return (
        <div className="px-4 py-3 border-b border-subtle last:border-b-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-hub mb-2">{title}</p>
            {children}
        </div>
    );
}

const optionClass = (active) =>
    `relative flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
        active
            ? 'border-red-500/60 bg-red-500/10 text-primary-hub'
            : 'border-subtle bg-subtle/60 text-secondary-hub hover:text-primary-hub hover:bg-subtle'
    }`;

// Botão único de personalização do topo: tema, estilo dos ícones, fonte e estilo sazonal.
// Tudo é salvo no localStorage (ThemeContext e seasonMode), então a escolha vale nas próximas visitas.
export default function PersonalizeMenu({ className = '' }) {
    const { theme, setTheme, depth, setDepth, font, setFont } = useTheme();
    const seasonChoice = useSyncExternalStore(subscribeSeason, getSeasonChoice, () => 'auto');
    const activeSeason = useSyncExternalStore(subscribeSeason, getActiveSeason, () => 'none');
    const [open, setOpen] = useState(false);
    const rootRef = useRef(null);

    useEffect(() => {
        if (!open) return undefined;
        const onPointerDown = (e) => {
            if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
        };
        const onKey = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    return (
        <div ref={rootRef} className={`relative ${className}`}>
            <button
                type="button"
                id="btn-personalize"
                onClick={() => setOpen((v) => !v)}
                aria-haspopup="dialog"
                aria-expanded={open}
                title="Personalizar: tema, ícones, fonte e estilo sazonal"
                className={`inline-flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    open
                        ? 'bg-subtle border-red-500/50 text-primary-hub'
                        : 'bg-subtle/70 border-subtle text-secondary-hub hover:text-primary-hub hover:bg-subtle'
                }`}
            >
                <Palette className="w-4 h-4 text-red-500" />
                <span className="hidden lg:inline">Personalizar</span>
            </button>

            {open && (
                <div
                    role="dialog"
                    aria-label="Personalização do sistema"
                    className="animate-in fade-in zoom-in-95 duration-150 absolute right-0 top-full mt-2 w-[min(22rem,calc(100vw-1.5rem))] max-h-[calc(100vh-5rem)] overflow-y-auto rounded-2xl border border-subtle bg-surface shadow-2xl z-[60] text-primary-hub origin-top-right"
                >
                    <Section title="Tema">
                        <div className="grid grid-cols-3 gap-2">
                            {THEME_OPTIONS.map(({ id, label, icon: Icon, color }) => (
                                <button key={id} type="button" aria-pressed={theme === id} onClick={() => setTheme(id)} className={`${optionClass(theme === id)} justify-center`}>
                                    <Icon className={`w-4 h-4 ${theme === id ? color : 'text-muted-hub'}`} />
                                    {label}
                                </button>
                            ))}
                        </div>
                    </Section>

                    <Section title="Estilo dos ícones">
                        <div className="grid grid-cols-2 gap-2">
                            {DEPTH_OPTIONS.map(({ id, label, icon: Icon }) => (
                                <button key={id} type="button" aria-pressed={depth === id} onClick={() => setDepth(id)} className={`${optionClass(depth === id)} justify-center`}>
                                    <Icon className={`w-4 h-4 ${depth === id ? 'text-red-500' : 'text-muted-hub'}`} />
                                    {label}
                                </button>
                            ))}
                        </div>
                    </Section>

                    <Section title="Fonte do sistema">
                        <div className="grid grid-cols-2 gap-2">
                            {Object.values(FONTS).map((f) => (
                                <button key={f.id} type="button" aria-pressed={font === f.id} onClick={() => setFont(f.id)} className={`${optionClass(font === f.id)} flex-col items-start gap-0.5`}>
                                    <span className="text-lg leading-none" style={{ fontFamily: f.sample }}>Aa</span>
                                    <span className="text-xs font-bold" style={{ fontFamily: f.sample }}>{f.name}</span>
                                    <span className="text-[10px] font-medium text-muted-hub leading-tight">{f.description}</span>
                                    {font === f.id && <Check className="absolute top-2 right-2 w-3.5 h-3.5 text-red-500" />}
                                </button>
                            ))}
                        </div>
                    </Section>

                    <Section title="Estilo sazonal">
                        <div className="grid grid-cols-2 gap-2">
                            {SEASON_OPTIONS.map(({ id, label, hint, icon: Icon }) => (
                                <button key={id} type="button" aria-pressed={seasonChoice === id} onClick={() => setSeason(id)} className={`${optionClass(seasonChoice === id)} flex-col items-start gap-0.5`}>
                                    <span className="flex items-center gap-1.5 text-xs font-bold">
                                        <Icon className={`w-4 h-4 ${seasonChoice === id ? 'text-red-500' : 'text-muted-hub'}`} />
                                        {label}
                                    </span>
                                    <span className="text-[10px] font-medium text-muted-hub leading-tight">{hint}</span>
                                    {seasonChoice === id && <Check className="absolute top-2 right-2 w-3.5 h-3.5 text-red-500" />}
                                </button>
                            ))}
                        </div>
                        {seasonChoice === 'auto' && (
                            <p className="mt-2 text-[10px] text-muted-hub">
                                Agora: {activeSeason === 'christmas' ? 'Natal' : activeSeason === 'newyear' ? 'Ano Novo' : 'nenhum efeito'}.
                            </p>
                        )}
                    </Section>

                    <p className="px-4 py-2.5 text-[10px] text-muted-hub bg-subtle/50 rounded-b-2xl">
                        Suas escolhas ficam salvas neste navegador.
                    </p>
                </div>
            )}
        </div>
    );
}
