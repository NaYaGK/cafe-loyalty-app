import QRCode from 'qrcode';
import { db } from '../../lib/db';
import { isStaff } from '../../lib/auth';
import { login, stamp, redeem, confirmPayment, sendReminders } from '../actions';
const payMessages = {
  stamped: 'Payment confirmed — 1 stamp added automatically.',
  customer_not_found: 'No card found for this phone number.',
  card_full: 'Card already has 10/10 stamps. Give reward first.',
  cooldown_active: 'Already stamped within the last 10 minutes.',
  invalid: 'Enter a valid 10-digit phone number.',
};
export default async function Staff({ searchParams }) {
  const { msg, phone = '', pay, rem, count } = await searchParams;
  if (!(await isStaff())) return <form action={login}>
    <h1>Staff sign in</h1>
    <input type="password" name="password" placeholder="Password" required />
    <button>Sign in</button>
    <p role="status">{msg && 'Wrong password.'}</p>
  </form>;
  const sql = db();
  const [c] = phone ? await sql`select id, name, stamps from customers where phone = ${phone}` : [];
  const [t] = await sql`select count(*) filter (where type='stamp') as stamps, count(*) filter (where type='reward') as rewards from events`;
  const customers = await sql`
    select c.id, c.name, c.phone, c.stamps, c.last_stamp,
           exists(select 1 from push_subscriptions p where p.customer_id = c.id) as subscribed
    from customers c
    order by c.last_stamp asc nulls first, c.name asc
    limit 100
  `;
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const qr = await QRCode.toDataURL(process.env.SITE_URL || 'http://localhost:3000', { width: 320 });
  return <>
    <h1>Counter</h1>
    <form><input name="phone" defaultValue={phone} placeholder="Customer phone" inputMode="numeric" /><button>Find card</button></form>
    {phone && !c && <p>No card for this number.</p>}
    {c && <section>
      <h2>{c.name}, {c.stamps}/10</h2>
      <form action={stamp}><input type="hidden" name="id" value={c.id} /><button disabled={c.stamps >= 10}>Add stamp</button></form>
      <form action={redeem}><input type="hidden" name="id" value={c.id} /><button disabled={c.stamps < 10}>Give reward</button></form>
      <p>Only one stamp is counted every 10 minutes.</p>
    </section>}
    <section>
      <h2>Payment received (auto-stamp)</h2>
      <form action={confirmPayment}>
        <input name="phone" defaultValue={phone} placeholder="Customer 10-digit phone" inputMode="numeric" pattern="[0-9]{10}" required />
        <button>Payment received — Add stamp</button>
      </form>
      {pay && <p role="status">{payMessages[pay]}</p>}
    </section>
    <section>
      <h2>Customer reminders</h2>
      <form action={sendReminders}>
        <input type="number" name="days" defaultValue={7} min={1} max={365} placeholder="Inactive days" required />
        <button>Send visit / order reminders</button>
      </form>
      {rem === 'live' && <p role="status">Sent {count} push notification(s).</p>}
      {rem === 'dry-run' && <p role="status">Found {count} subscribed customer(s) (set VAPID keys to send push notifications).</p>}
    </section>
    <section>
      <h2>Card holders ({customers.length})</h2>
      {customers.length === 0 ? (
        <p>No customers yet.</p>
      ) : (
        <ul className="list">
          {customers.map((u) => {
            const inactive = !u.last_stamp || new Date(u.last_stamp).getTime() < sevenDaysAgo;
            const lastVisit = u.last_stamp ? new Date(u.last_stamp).toLocaleDateString('en-IN') : 'Never';
            return (
              <li key={u.id}>
                <div>
                  <strong>{u.name}</strong> ({u.phone}) — {u.stamps}/10
                </div>
                <small>
                  Last visit: {lastVisit} {inactive ? '• Inactive (>7d)' : ''} • {u.subscribed ? 'Push on' : 'No push'}
                </small>
              </li>
            );
          })}
        </ul>
      )}
    </section>
    <p>Stamps given: {t.stamps}. Rewards given: {t.rewards}.</p>
    <section><h2>Join QR code</h2><img src={qr} alt="QR code to join the loyalty card" /></section>
  </>;
}
