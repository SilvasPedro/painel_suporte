import React, { useState } from 'react';
import {
    Globe, Link as LinkLucide, Headphones, MessageCircle, MessagesSquare, Mail, Phone, Wifi,
    Router, Server, Database, Monitor, Cloud, Shield, ShieldCheck, Lock, KeyRound,
    Users, UserCog, ClipboardList, FileText, FileSpreadsheet, BookOpen, GraduationCap,
    Calendar, Clock, BarChart3, LineChart, Map as MapIcon, Wrench, Terminal, Code2,
    Ticket, LifeBuoy, Bell, Video, Radio, Package, CreditCard, Briefcase
} from 'lucide-react';
import { parseIconRef, faviconUrl } from '../../utils/homeLinks';

// Mesmos nomes de ICON_CATALOG (utils/homeLinks.js)
export const ICON_COMPONENTS = {
    Globe, Link: LinkLucide, Headphones, MessageCircle, MessagesSquare, Mail, Phone, Wifi,
    Router, Server, Database, Monitor, Cloud, Shield, ShieldCheck, Lock, KeyRound,
    Users, UserCog, ClipboardList, FileText, FileSpreadsheet, BookOpen, GraduationCap,
    Calendar, Clock, BarChart3, LineChart, Map: MapIcon, Wrench, Terminal, Code2,
    Ticket, LifeBuoy, Bell, Video, Radio, Package, CreditCard, Briefcase
};

/**
 * Ícone de um link: imagem informada, favicon automático do site ou ícone da lista.
 * Se a imagem não carregar, cai no globo.
 */
export const LinkIcon = ({ icon, url, className = 'w-6 h-6' }) => {
    const [failed, setFailed] = useState(false);
    const ref = parseIconRef(icon);

    if (ref.type === 'lucide') {
        const Comp = ICON_COMPONENTS[ref.name] || Globe;
        return <Comp className={className} aria-hidden="true" />;
    }

    const src = ref.type === 'image' ? ref.url : faviconUrl(url);
    if (!src || failed) return <Globe className={className} aria-hidden="true" />;

    return (
        <img
            src={src}
            alt=""
            className={`${className} object-contain`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
        />
    );
};

export default LinkIcon;
