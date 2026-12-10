/* eslint-disable no-undef */
// Service Worker para Notificações Push e Background Messaging (v3.8.0)
importScripts('https://www.gstatic.com/firebasejs/10.8.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.1/firebase-messaging-compat.js');

const firebaseConfig = {
    apiKey: "AIzaSyDyJHliLhSH5Oxq9iS5m1WA2yfFNgfQQAE",
    authDomain: "prodigyapp-73141.firebaseapp.com",
    projectId: "prodigyapp-73141",
    storageBucket: "prodigyapp-73141.firebasestorage.app",
    messagingSenderId: "573565202933",
    appId: "1:573565202933:web:c0615b224663a0931430bc",
    measurementId: "G-TD5TN22MEN"
};

try {
    firebase.initializeApp(firebaseConfig);
    const messaging = firebase.messaging();

    // Lida com notificações recebidas via FCM quando o navegador está em segundo plano
    messaging.onBackgroundMessage((payload) => {
        console.log('[firebase-messaging-sw.js] Notificação FCM em segundo plano:', payload);
        
        const title = payload?.notification?.title || payload?.data?.title || '📢 HubDesk • Novo Alerta';
        const options = {
            body: payload?.notification?.body || payload?.data?.body || 'Você possui uma nova atualização.',
            icon: '/favicon_red.png',
            badge: '/favicon_red.png',
            vibrate: [200, 100, 200],
            tag: payload?.data?.tag || `hubdesk-fcm-${Date.now()}`,
            data: payload?.data || {},
            actions: [
                { action: 'open', title: 'Ver Agora' }
            ]
        };

        self.registration.showNotification(title, options);
    });
} catch (err) {
    console.warn('[firebase-messaging-sw.js] Firebase Messaging não inicializado:', err);
}

// Evento ao clicar na notificação nativa do sistema operacional ou navegador
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const notificationData = event.notification.data || {};

    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
            // Se já existir uma aba do HubDesk aberta, foca nela e envia mensagem para abrir o item
            for (const client of clientList) {
                if ('focus' in client) {
                    client.postMessage({
                        type: 'HUBDESK_NOTIFICATION_CLICK',
                        data: notificationData
                    });
                    return client.focus();
                }
            }
            // Se nenhuma janela estiver aberta, abre a tela de histórico
            if (self.clients.openWindow) {
                return self.clients.openWindow('/?tab=history');
            }
        })
    );
});

// ==========================================================================
// PWA (v5.0.0): instalação no celular, arquivos estáticos em cache e página offline.
// Nunca guarda dados: API, Firestore e Storage sempre vão direto para a rede.
// ==========================================================================
const PWA_CACHE = 'hubdesk-pwa-v5.0.0';
const PRECACHE = ['/offline.html', '/icons/icon-192.png', '/icons/icon-512.png', '/manifest.webmanifest'];
const STATIC_PATH = /^\/(assets|fonts|icons|logos)\/|\.(?:svg|png|woff2?|otf)$/i;

self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(PWA_CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k.startsWith('hubdesk-pwa-') && k !== PWA_CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;
    if (url.pathname.startsWith('/api/')) return;
    // Em desenvolvimento (localhost) o navegador sempre busca na rede
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return;

    // Telas: rede primeiro; sem internet, mostra a página offline
    if (request.mode === 'navigate') {
        event.respondWith(fetch(request).catch(() => caches.match('/offline.html')));
        return;
    }

    // Arquivos estáticos: responde do cache e atualiza em segundo plano
    if (STATIC_PATH.test(url.pathname)) {
        event.respondWith(
            caches.open(PWA_CACHE).then((cache) => cache.match(request).then((cached) => {
                const fresh = fetch(request).then((response) => {
                    if (response && response.ok) cache.put(request, response.clone());
                    return response;
                }).catch(() => cached);
                return cached || fresh;
            }))
        );
    }
});
