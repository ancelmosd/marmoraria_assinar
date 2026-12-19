/* Service worker — Orçamento Marmoraria
   Troque a VERSAO a cada publicação para forçar a atualização do cache. */
const VERSAO = 'marmoraria-v32';
const ARQUIVOS = [
  './',
  './index.html',
  './editor_cad.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './favicon-32.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if (e.data === 'atualizar') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Supabase, WhatsApp e qualquer outro domínio: direto na rede, sem cache
  if (url.origin !== self.location.origin) return;
  // Página de assinatura do cliente: sempre da rede, nunca do cache
  if (url.pathname.endsWith('/assinar.html')) return;

  // Editor CAD (carregado em iframe): rede primeiro, cache se estiver offline.
  // Tratado à parte para não sobrescrever o index.html no cache.
  if (url.pathname.endsWith('/editor_cad.html')) {
    e.respondWith(
      fetch(req).then(r => {
        if (r.ok) { const cp = r.clone(); caches.open(VERSAO).then(c => c.put('./editor_cad.html', cp)); }
        return r;
      }).catch(() => caches.match('./editor_cad.html'))
    );
    return;
  }

  // Página do app: rede primeiro (pega a versão nova), cache se estiver offline
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(r => {
        if (r.ok) { const cp = r.clone(); caches.open(VERSAO).then(c => c.put('./index.html', cp)); }
        return r;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Ícones e manifesto: cache primeiro
  e.respondWith(
    caches.match(req).then(c => c || fetch(req).then(r => {
      if (r.ok) { const cp = r.clone(); caches.open(VERSAO).then(ca => ca.put(req, cp)); }
      return r;
    }))
  );
});
