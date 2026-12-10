import React, { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { isStandalone, isIos, isMobileViewport, wasInstallDismissedRecently, dismissInstallPrompt } from '../utils/pwa';

/**
 * Convite para instalar o Hubdesk como aplicativo (PWA) no celular.
 * Android/Chrome: usa o evento de instalação. iPhone/iPad: mostra o passo "Compartilhar > Tela de Início".
 * Some quando já está instalado, em telas grandes ou por 14 dias depois de dispensado.
 */
export default function InstallPrompt() {
    const [deferred, setDeferred] = useState(null);
    const [visible, setVisible] = useState(false);
    const ios = isIos();

    useEffect(() => {
        if (isStandalone() || !isMobileViewport() || wasInstallDismissedRecently()) return undefined;
        const onPrompt = (e) => { e.preventDefault(); setDeferred(e); setVisible(true); };
        const onInstalled = () => { setVisible(false); setDeferred(null); };
        window.addEventListener('beforeinstallprompt', onPrompt);
        window.addEventListener('appinstalled', onInstalled);
        // iOS não dispara o evento: mostra a dica depois de alguns segundos
        const timer = ios ? setTimeout(() => setVisible(true), 4000) : null;
        return () => {
            window.removeEventListener('beforeinstallprompt', onPrompt);
            window.removeEventListener('appinstalled', onInstalled);
            if (timer) clearTimeout(timer);
        };
    }, [ios]);

    if (!visible) return null;

    const close = () => { dismissInstallPrompt(); setVisible(false); };
    const install = async () => {
        if (!deferred) return;
        deferred.prompt();
        try { await deferred.userChoice; } catch { /* usuário fechou */ }
        setDeferred(null);
        setVisible(false);
    };

    return (
        <div
            role="dialog"
            aria-label="Instalar o Hubdesk"
            className="lg:hidden fixed inset-x-3 z-[90] rounded-2xl border border-white/10 bg-[#0d0f15] text-zinc-100 shadow-2xl p-4 flex items-start gap-3"
            style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}
        >
            <img src="/icons/icon-192.png" alt="" className="w-11 h-11 rounded-xl shrink-0" />
            <div className="flex-1 min-w-0">
                <p className="text-sm font-bold">Instale o Hubdesk no celular</p>
                {ios && !deferred ? (
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                        Toque em <Share className="inline w-3.5 h-3.5 -mt-0.5" aria-hidden="true" /> <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>.
                    </p>
                ) : (
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">Abre em tela cheia, como um aplicativo, direto da tela inicial.</p>
                )}
                {deferred && (
                    <button type="button" onClick={install} className="mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer">
                        <Download className="w-3.5 h-3.5" aria-hidden="true" /> Instalar
                    </button>
                )}
            </div>
            <button type="button" onClick={close} aria-label="Dispensar" className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0">
                <X className="w-4 h-4" />
            </button>
        </div>
    );
}
