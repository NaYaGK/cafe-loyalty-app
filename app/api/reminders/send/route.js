import { NextResponse } from 'next/server';
import { dispatchReminders } from '../../../../lib/reminders';

export async function POST(request) {
  const secret = process.env.REMINDER_SECRET;
  if (secret) {
    const provided = request.headers.get('x-reminder-secret');
    if (provided !== secret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  let days = 7;
  try {
    const body = await request.json();
    if (body?.days) days = Number(body.days);
  } catch {
    // Optional JSON body; default to 7 days
  }

  const result = await dispatchReminders(days);
  return NextResponse.json(result, { status: 200 });
}
