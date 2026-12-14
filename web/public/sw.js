/*
 * Geek-Cater's driver outbox (Sprint 9.6). A driver's stop steps and delivery proof are POSTs to /api/drive/*. When the phone has no
 * signal the request is kept here, in IndexedDB, with the time the driver tapped it already in its body, and the page is told it is
 * "Saved on this phone". It is sent on the Background Sync event, or when the page says the phone is back online where Background Sync
 * is missing. Nothing is retried on a timer.
 */
const DB = "geek-cater-drive";
const STORE = "outbox";
const TAG = "drive-outbox";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function tx(mode, work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const result = work(t.objectStore(STORE));
    t.oncomplete = () => resolve(result && "result" in result ? result.result : undefined);
    t.onerror = () => reject(t.error);
  });
}

const put = (item) => tx("readwrite", (store) => store.add(item));
const all = () => tx("readonly", (store) => store.getAll());
const remove = (id) => tx("readwrite", (store) => store.delete(id));

async function tell(message) {
  for (const client of await self.clients.matchAll({ type: "window" })) client.postMessage(message);
}

async function sendOrKeep(request) {
  const body = await request.clone().arrayBuffer();
  const item = { url: request.url, contentType: request.headers.get("content-type"), body, keptAt: Date.now() };
  try {
    // Never follow a redirect: a signed-out session answers with one, and the step must not count as sent.
    return await fetch(new Request(request, { redirect: "manual" }));
  } catch {
    await put(item);
    if (self.registration.sync) {
      try {
        await self.registration.sync.register(TAG);
      } catch {
        // No Background Sync permission: the page sends the outbox on its online event.
      }
    }
    return new Response(JSON.stringify({ kept: true }), { status: 202, headers: { "Content-Type": "application/json" } });
  }
}

/** Sends what was kept, oldest first. Stops at the first one the network or the session cannot take, to keep their order. */
async function flush() {
  const items = await all();
  let sent = 0;
  const refused = [];
  for (const item of items) {
    let response;
    try {
      response = await fetch(item.url, {
        method: "POST",
        headers: item.contentType ? { "Content-Type": item.contentType } : {},
        body: item.body,
        credentials: "same-origin",
        redirect: "manual",
      });
    } catch {
      await tell({ type: TAG, sent, refused, waiting: items.length - sent - refused.length });
      throw new Error("Still offline.");
    }
    if (response.type === "opaqueredirect" || response.status === 401 || response.status >= 500) {
      await tell({ type: TAG, sent, refused, waiting: items.length - sent - refused.length, signIn: response.type === "opaqueredirect" || response.status === 401 });
      return;
    }
    await remove(item.id);
    if (response.ok) sent += 1;
    else refused.push((await response.text()).slice(0, 300));
  }
  await tell({ type: TAG, sent, refused, waiting: 0 });
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "POST" || url.origin !== self.location.origin || !url.pathname.startsWith("/api/drive/")) return;
  event.respondWith(sendOrKeep(event.request));
});

self.addEventListener("sync", (event) => {
  if (event.tag === TAG) event.waitUntil(flush());
});

self.addEventListener("message", (event) => {
  if (event.data === "flush") event.waitUntil(flush().catch(() => undefined));
  if (event.data === "count") event.waitUntil(all().then((items) => tell({ type: TAG, sent: 0, refused: [], waiting: items.length })));
});
