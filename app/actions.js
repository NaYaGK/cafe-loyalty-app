'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '../lib/db';
import { isStaff, token } from '../lib/auth';
import { addStampById, addStampByPhone } from '../lib/stamps';
import { dispatchReminders } from '../lib/reminders';

export async function join(form) {
  const name = String(form.get('name')).trim().slice(0, 40);
  const phone = String(form.get('phone')).trim();
  if (!name || !/^\d{10}$/.test(phone)) redirect('/?msg=invalid');
  const [row] = await db()`insert into customers (name, phone) values (${name}, ${phone})
    on conflict (phone) do nothing returning id`;
  if (row) redirect(`/card/${row.id}`);
  const [existing] = await db()`select id from customers where phone = ${phone}`;
  redirect(existing ? `/card/${existing.id}` : '/?msg=exists');
}

export async function customerLogin(form) {
  const phone = String(form.get('phone')).trim();
  if (!/^\d{10}$/.test(phone)) redirect('/?msg=invalid_phone');
  const [row] = await db()`select id from customers where phone = ${phone}`;
  redirect(row ? `/card/${row.id}` : '/?msg=not_found');
}

export async function login(form) {
  if (form.get('password') !== process.env.STAFF_PASSWORD) redirect('/staff?msg=wrong');
  (await cookies()).set('staff', token(), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', maxAge: 43200 });
  redirect('/staff');
}

export async function stamp(form) {
  if (!(await isStaff())) redirect('/staff');
  await addStampById(form.get('id'));
  revalidatePath('/staff');
}

export async function confirmPayment(form) {
  if (!(await isStaff())) redirect('/staff');
  const phone = String(form.get('phone') ?? '').trim();
  if (!/^\d{10}$/.test(phone)) redirect('/staff?pay=invalid');
  const result = await addStampByPhone(phone);
  if (!result.stamped) redirect(`/staff?phone=${phone}&pay=${result.reason}`);
  revalidatePath('/staff');
  redirect(`/staff?phone=${phone}&pay=stamped`);
}

export async function sendReminders(form) {
  if (!(await isStaff())) redirect('/staff');
  const days = Number(form.get('days')) || 7;
  const result = await dispatchReminders(days);
  redirect(`/staff?rem=${result.mode}&count=${result.mode === 'live' ? result.sent : result.total}`);
}

export async function redeem(form) {
  if (!(await isStaff())) redirect('/staff');
  await db()`with c as (
      update customers set stamps = 0 where id = ${form.get('id')} and stamps = 10 returning id)
    insert into events (customer_id, type) select id, 'reward' from c`;
  revalidatePath('/staff');
}
