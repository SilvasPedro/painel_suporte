import React, { useSyncExternalStore } from 'react';
import { Snowflake } from 'lucide-react';
import { getChristmas, subscribeChristmas, setChristmas } from '../../utils/christmasMode';

// Liga/desliga o tema de Natal. `header` combina com ThemeSelector/DepthSelector; `login` é para fundo escuro.
export default function ChristmasToggle({ variant = 'header', className = '' }) {
    const on = useSyncExternalStore(subscribeChristmas, getChristmas, () => false);
    const title = on ? 'Desligar o tema de Natal' : 'Ligar o tema de Natal';

    if (variant === 'login') {
        return (
            <button
                type="button"
                id="btn-christmas-toggle"
                onClick={() => setChristmas(!on)}
                aria-pressed={on}
                title={title}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                    on
                        ? 'bg-sky-400/10 border-sky-300/30 text-sky-200 hover:bg-sky-400/20'
                        : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white hover:bg-white/10'
                } ${className}`}
            >
                <Snowflake className="w-3.5 h-3.5" />
                <span>Natal</span>
            </button>
        );
    }

    return (
        <button
            type="button"
            id="btn-christmas-toggle"
            onClick={() => setChristmas(!on)}
            aria-pressed={on}
            title={title}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border backdrop-blur-md transition-colors duration-200 cursor-pointer ${
                on
                    ? 'bg-white/80 border-white/70 text-gray-900 font-bold shadow-[0_0_0_1px_rgba(0,0,0,0.06)]'
                    : 'bg-gray-200/45 border-white/50 text-gray-600 hover:text-gray-900'
            } ${className}`}
        >
            <Snowflake className={`w-3.5 h-3.5 shrink-0 ${on ? 'text-sky-500' : 'text-gray-400'}`} />
            <span className="whitespace-nowrap">Natal</span>
        </button>
    );
}
