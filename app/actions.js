'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '../lib/db';
import { isStaff, token } from '../lib/auth';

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
  await db()`with c as (
      update customers set stamps = stamps + 1, last_stamp = now()
      where id = ${form.get('id')} and stamps < 10
        and (last_stamp is null or last_stamp < now() - interval '10 minutes')
      returning id)
    insert into events (customer_id, type) select id, 'stamp' from c`;
  revalidatePath('/staff');
}

export async function redeem(form) {
  if (!(await isStaff())) redirect('/staff');
  await db()`with c as (
      update customers set stamps = 0 where id = ${form.get('id')} and stamps = 10 returning id)
    insert into events (customer_id, type) select id, 'reward' from c`;
  revalidatePath('/staff');
}
