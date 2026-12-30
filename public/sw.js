// Runs in the browser even when no tab is open, and shows the notifications.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

const tabs = () => self.clients.matchAll({ type: "window", includeUncontrolled: true });

self.addEventListener("push", (event) => {
  if (!event.data) return;
  const { title, body, url } = event.data.json();
  event.waitUntil(Promise.all([
    self.registration.showNotification(title, { body, icon: "/icon-192.png", tag: url, renotify: true, data: { url } }),
    // Open pages show the change straight away.
    tabs().then((open) => open.forEach((tab) => tab.postMessage("changed"))),
  ]));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { url } = event.notification.data;
  event.waitUntil(tabs().then(async ([tab]) => {
    if (!tab) return self.clients.openWindow(url);
    await tab.focus();
    return tab.navigate(url).catch(() => self.clients.openWindow(url));
  }));
});
