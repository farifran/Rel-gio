/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Listen for push events from the server
self.addEventListener('push', (event) => {
  const notificationData = {
    title: 'Hola Mundo!',
    options: {
      body: 'Your scheduled time has arrived.',
      icon: '/icon.png', // Optional: Add an icon to your public folder
      badge: '/badge.png', // Optional: Add a badge icon
    },
  };

  const promiseChain = self.registration.showNotification(
    notificationData.title,
    notificationData.options
  );

  event.waitUntil(promiseChain);
});

// Listen for notification clicks
self.addEventListener('notificationclick', (event) => {
  event.notification.close(); // Close the notification

  // Open the app's window or focus it if already open
  const promiseChain = clients
    .matchAll({
      type: 'window',
      includeUncontrolled: true,
    })
    .then((windowClients) => {
      let matchingClient = null;

      for (let i = 0; i < windowClients.length; i++) {
        const windowClient = windowClients[i];
        if (windowClient.url === self.registration.scope) {
          matchingClient = windowClient;
          break;
        }
      }

      if (matchingClient) {
        return matchingClient.focus();
      } else {
        return clients.openWindow(self.registration.scope);
      }
    });

  event.waitUntil(promiseChain);
});
