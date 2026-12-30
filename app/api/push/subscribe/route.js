import { NextResponse } from 'next/server';
import { db } from '../../../../lib/db';

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const customerId = String(body?.customerId ?? '').trim();
  const sub = body?.subscription;
  const endpoint = sub?.endpoint;
  const p256dh = sub?.keys?.p256dh;
  const auth = sub?.keys?.auth;

  if (!/^[0-9a-f-]{36}$/.test(customerId) || !endpoint || !p256dh || !auth) {
    return NextResponse.json({ error: 'Invalid subscription payload' }, { status: 400 });
  }

  await db()`
    insert into push_subscriptions (customer_id, endpoint, p256dh, auth)
    values (${customerId}, ${endpoint}, ${p256dh}, ${auth})
    on conflict (endpoint) do update
      set customer_id = excluded.customer_id,
          p256dh = excluded.p256dh,
          auth = excluded.auth
  `;

  return NextResponse.json({ subscribed: true }, { status: 200 });
}
