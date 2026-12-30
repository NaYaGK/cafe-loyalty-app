import { notFound } from 'next/navigation';
import { db } from '../../../lib/db';
import PushSubscribe from './PushSubscribe';
export default async function Card({ params }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [c] = await db()`select name, stamps from customers where id = ${id}`;
  if (!c) notFound();
  return <section>
    <h1>{c.name}, {c.stamps}/10</h1>
    <div className="dots">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < c.stamps ? 'full' : ''} />)}</div>
    <p>{c.stamps === 10 ? 'Your free cold coffee is ready.' : 'Bookmark this page and refresh it after each visit.'}</p>
    <PushSubscribe customerId={id} />
  </section>;
}
