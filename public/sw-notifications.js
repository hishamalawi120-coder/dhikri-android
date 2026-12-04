self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  const dhikrId = event.notification && event.notification.data && event.notification.data.dhikrId
    ? event.notification.data.dhikrId
    : '';
  const targetUrl = dhikrId ? '/?dhikrId=' + encodeURIComponent(dhikrId) : '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if ('focus' in client) {
          client.postMessage({ type: 'OPEN_DHIKR', dhikrId: dhikrId });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
