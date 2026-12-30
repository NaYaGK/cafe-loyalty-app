# Café loyalty card (portfolio demo)
Next.js + Neon Postgres. Customers scan a QR, get a web stamp card; staff stamp it.

## Run it
1. Create a free Neon project and run `schema.sql` in its SQL editor.
2. Copy `.env.example` to `.env.local` and fill it in.
3. `npm install`, then `npm run dev`. Staff screen: `/staff`.

## Deploy on Vercel
Import your repository, add the three variables from `.env.example`, deploy,
then set `SITE_URL` to the live address and redeploy so the QR points there.

## Known limits
No rate limiting on sign-in or join, one shared staff password, no phone verification.
Use made-up data. Vercel Hobby is for non-commercial use only.
