import QRCode from 'qrcode';
import { db } from '../../lib/db';
import { isStaff } from '../../lib/auth';
import { login, stamp, redeem } from '../actions';
export default async function Staff({ searchParams }) {
  const { msg, phone = '' } = await searchParams;
  if (!(await isStaff())) return <form action={login}>
    <h1>Staff sign in</h1>
    <input type="password" name="password" placeholder="Password" required />
    <button>Sign in</button>
    <p role="status">{msg && 'Wrong password.'}</p>
  </form>;
  const sql = db();
  const [c] = phone ? await sql`select id, name, stamps from customers where phone = ${phone}` : [];
  const [t] = await sql`select count(*) filter (where type='stamp') as stamps, count(*) filter (where type='reward') as rewards from events`;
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
    <p>Stamps given: {t.stamps}. Rewards given: {t.rewards}.</p>
    <section><h2>Join QR code</h2><img src={qr} alt="QR code to join the loyalty card" /></section>
  </>;
}
