const prefix='control-'+self.registration.scope
const version=prefix+'-1'
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(['./','index.html','app.js','style.css','manifest.webmanifest','180.png','192.png','512.png'])))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>e.respondWith(caches.open(version).then(async c=>await c.match(e.request)||fetch(e.request)))
