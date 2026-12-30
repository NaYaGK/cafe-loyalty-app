import { db } from './db';

/**
 * Adds a stamp to a customer by ID if below 10 stamps and outside the 10-minute cooldown.
 * Returns the updated customer ID if a stamp was added, or null otherwise.
 */
export async function addStampById(customerId) {
  const [row] = await db()`with c as (
      update customers set stamps = stamps + 1, last_stamp = now()
      where id = ${customerId} and stamps < 10
        and (last_stamp is null or last_stamp < now() - interval '10 minutes')
      returning id)
    insert into events (customer_id, type) select id, 'stamp' from c returning customer_id`;
  return row?.customer_id ?? null;
}

/**
 * Adds a stamp to a customer by 10-digit phone number.
 * Returns { stamped: boolean, reason?: string, customerId?: string }.
 */
export async function addStampByPhone(phone) {
  const [customer] = await db()`select id, stamps from customers where phone = ${phone}`;
  if (!customer) return { stamped: false, reason: 'customer_not_found' };
  if (customer.stamps >= 10) return { stamped: false, reason: 'card_full', customerId: customer.id };

  const stampedId = await addStampById(customer.id);
  if (!stampedId) return { stamped: false, reason: 'cooldown_active', customerId: customer.id };
  return { stamped: true, customerId: stampedId };
}
