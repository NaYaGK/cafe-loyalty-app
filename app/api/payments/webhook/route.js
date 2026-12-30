import { NextResponse } from 'next/server';
import { addStampByPhone } from '../../../../lib/stamps';

const PAID_STATUSES = new Set(['paid', 'succeeded', 'captured', 'completed']);

export async function POST(request) {
  const expectedSecret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (expectedSecret) {
    const provided = request.headers.get('x-webhook-secret');
    if (provided !== expectedSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const phone = String(body?.phone ?? '').trim();
  const status = String(body?.status ?? '').trim().toLowerCase();

  if (!/^\d{10}$/.test(phone)) {
    return NextResponse.json({ error: 'Invalid 10-digit phone' }, { status: 400 });
  }
  if (!PAID_STATUSES.has(status)) {
    return NextResponse.json({ ignored: true, reason: 'payment_not_paid' }, { status: 200 });
  }

  const result = await addStampByPhone(phone);
  if (!result.stamped) {
    const statusCode = result.reason === 'customer_not_found' ? 404 : 200;
    return NextResponse.json(result, { status: statusCode });
  }

  return NextResponse.json({ stamped: true, customerId: result.customerId }, { status: 200 });
}
