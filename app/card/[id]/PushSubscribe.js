'use client';
import { useState } from 'react';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export default function PushSubscribe({ customerId }) {
  const [status, setStatus] = useState('');
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  if (!publicKey) return null;

  async function enableNotifications() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      setStatus('Push notifications are not supported on this browser.');
      return;
    }
    try {
      setStatus('Enabling...');
      const reg = await navigator.serviceWorker.register('/sw.js');
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setStatus('Notification permission denied.');
        return;
      }
      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ customerId, subscription }),
      });
      setStatus(res.ok ? 'Reminders enabled!' : 'Failed to save subscription.');
    } catch {
      setStatus('Could not enable notifications.');
    }
  }

  return (
    <div>
      <button type="button" onClick={enableNotifications}>
        Enable visit & reward reminders
      </button>
      {status && <p role="status">{status}</p>}
    </div>
  );
}
