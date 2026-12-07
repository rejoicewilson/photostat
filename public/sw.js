// Online-only: never cache authenticated pages, API responses or credentials.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate' || event.request.method !== 'GET') return;
  if (new URL(event.request.url).pathname.startsWith('/api/')) return;
  event.respondWith(fetch(event.request).catch(() => new Response(`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#0649a5"><title>e-Waves DigiCare | Offline</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#eef5ff;color:#10264d;font:18px system-ui,sans-serif}main{max-width:28rem;padding:2rem;text-align:center}button{border:0;border-radius:12px;background:#0649a5;color:white;padding:14px 28px;font:inherit;cursor:pointer}</style>
<main><h1>e-Waves DigiCare</h1><h2>You're offline</h2><p>Connect to the internet to open the app and record entries.</p><p lang="ml">ആപ്പ് തുറക്കാൻ ഇന്റർനെറ്റ് കണക്ഷൻ ആവശ്യമാണ്.</p><button onclick="location.reload()">Try again / വീണ്ടും ശ്രമിക്കുക</button></main></html>`,
    {status:503, headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});
