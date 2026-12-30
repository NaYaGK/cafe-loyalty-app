import webpush from 'web-push';
import { db } from './db';

/**
 * Finds subscribed customers who have not received a stamp in `days` days (or never stamped).
 */
export async function getSubscribedReminders(days = 7) {
  const safeDays = Math.max(1, Math.min(365, Number(days) || 7));
  const rows = await db()`
    select c.id, c.name, c.stamps, p.id as sub_id, p.endpoint, p.p256dh, p.auth
    from push_subscriptions p
    join customers c on c.id = p.customer_id
    where c.last_stamp is null
       or c.last_stamp < now() - make_interval(days => ${safeDays})
    order by c.last_stamp asc nulls first
    limit 100
  `;
  return rows.map((r) => ({
    subId: r.sub_id,
    customerId: r.id,
    subscription: { endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } },
    payload: JSON.stringify({
      title: r.stamps >= 10 ? 'Free coffee ready!' : 'Café Loyalty Reminder',
      body:
        r.stamps >= 10
          ? `Hi ${r.name}, your free cold coffee (10/10 stamps) is waiting!`
          : `Hi ${r.name}, you have ${r.stamps}/10 stamps. Visit us or place an order today!`,
      url: `/card/${r.id}`,
    }),
  }));
}

/**
 * Sends Web Push notifications to inactive subscribed customers.
 * Removes expired (404/410) subscriptions automatically.
 */
export async function dispatchReminders(days = 7) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:admin@example.com';

  const targets = await getSubscribedReminders(days);
  if (!publicKey || !privateKey) {
    return { mode: 'dry-run', total: targets.length, sent: 0 };
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);

  let sent = 0;
  for (const item of targets) {
    try {
      await webpush.sendNotification(item.subscription, item.payload);
      sent += 1;
    } catch (err) {
      if (err?.statusCode === 404 || err?.statusCode === 410) {
        await db()`delete from push_subscriptions where id = ${item.subId}`;
      }
    }
  }

  return { mode: 'live', total: targets.length, sent };
}
