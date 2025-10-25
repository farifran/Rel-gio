/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Get DOM elements
const timeInput = document.getElementById('alarmTime') as HTMLInputElement;
const setAlarmBtn = document.getElementById('setAlarmBtn') as HTMLButtonElement;
const statusMessage = document.getElementById('statusMessage') as HTMLParagraphElement;
const holaMundoMessage = document.getElementById('holaMundoMessage') as HTMLParagraphElement;

/**
 * Converts a VAPID key string to a Uint8Array.
 */
function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Registers the service worker and subscribes to push notifications.
 */
async function registerServiceWorkerAndSubscribe() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error('Push notifications are not supported by this browser.');
  }

  const registration = await navigator.serviceWorker.register('/sw.js');
  
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Permission not granted for notifications.');
  }

  // Check for existing subscription
  let subscription = await registration.pushManager.getSubscription();
  if (subscription) {
    return subscription;
  }

  const response = await fetch('/api/vapid');
  const { publicKey } = await response.json();
  const applicationServerKey = urlBase64ToUint8Array(publicKey);

  subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey,
  });

  return subscription;
}

/**
 * Handles setting the alarm by sending the subscription to the server.
 */
async function setAlarm() {
  const timeValue = timeInput.value;
  holaMundoMessage.classList.remove('visible');

  if (!timeValue) {
    statusMessage.textContent = 'Please select a valid time.';
    return;
  }

  // Calculate target time
  const now = new Date();
  const targetTime = new Date();
  const [hours, minutes] = timeValue.split(':').map(Number);
  targetTime.setHours(hours, minutes, 0, 0);

  if (targetTime <= now) {
    targetTime.setDate(targetTime.getDate() + 1);
  }

  statusMessage.textContent = 'Setting up notification...';

  try {
    const subscription = await registerServiceWorkerAndSubscribe();
    
    const res = await fetch('/api/subscribe', {
      method: 'POST',
      body: JSON.stringify({ subscription, targetTime: targetTime.toISOString() }),
      headers: { 'Content-Type': 'application/json' },
    });

    if (!res.ok) {
        throw new Error('Failed to schedule notification on the server.');
    }

    const timeFormatter = new Intl.DateTimeFormat('default', {
      hour: '2-digit',
      minute: '2-digit',
    });
    statusMessage.textContent = `Notification scheduled for ${timeFormatter.format(targetTime)}.`;

  } catch (error) {
    statusMessage.textContent = (error as Error).message || 'Failed to set notification.';
    console.error('Error setting alarm:', error);
  }
}

// Initial check for browser support
if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    (setAlarmBtn.disabled as boolean) = true;
    statusMessage.textContent = 'Push notifications are not supported on this browser.';
}

setAlarmBtn.addEventListener('click', setAlarm);
