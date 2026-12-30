import { join, customerLogin } from './actions';
const messages = {
  invalid: 'Enter your name and a 10-digit number.',
  invalid_phone: 'Enter a valid 10-digit phone number.',
  exists: 'This number already has a card. Ask our staff for help.',
  not_found: 'No card found for this number. Create one above.',
};
export default async function Join({ searchParams }) {
  const { msg } = await searchParams;
  return <>
    <h1>Get your coffee card</h1>
    <p>10 stamps earns a free cold coffee. This is a demo, so use a made-up number.</p>
    <section>
      <h2>New customer</h2>
      <form action={join}>
        <input name="name" placeholder="Your name" required maxLength={40} />
        <input name="phone" placeholder="10-digit phone" inputMode="numeric" pattern="[0-9]{10}" required />
        <button>Create my card</button>
      </form>
    </section>
    <section>
      <h2>Already have a card?</h2>
      <form action={customerLogin}>
        <input name="phone" placeholder="10-digit phone" inputMode="numeric" pattern="[0-9]{10}" required />
        <button>Open my card</button>
      </form>
    </section>
    {msg && <p role="status">{messages[msg]}</p>}
  </>;
}
