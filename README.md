# Nova Studio

A modern Next.js starter project using JavaScript and custom CSS.

## Development

```bash
npm run dev
```

Open http://localhost:3000.

## Site themes

Use the floating **Theme** control on any page to switch between day and night modes and customize the background, surface, text, and accent colors. Signed-in users' preferences are saved to their account and follow them across devices; visitors who are signed out keep preferences in the current browser.

## Cloudinary uploads

Cloudinary is used only by the seller and admin upload controls for package ZIPs, preview images, and demo videos. The rest of the product form uses regular inputs. Uploaded URLs are saved with the product; a paid buyer can access the package URL in their downloads. Uploads use the unsigned preset configured in `.env.local`; the matching variable names are in `.env.example`. The preset must be configured as unsigned in Cloudinary; restart the development server after changing environment values.

Uploaded assets use public Cloudinary URLs, so source ZIPs are accessible to anyone who obtains the URL. Product and account data are persisted in MongoDB; Redux is used for client-side shared state where needed.

## MongoDB and Stripe backend

The backend uses MongoDB Atlas with Mongoose for accounts, sessions, products, favorites, and orders. Authentication uses bcrypt password hashes and revocable HTTP-only session cookies. Buyers can create Stripe Checkout sessions; a verified Stripe webhook marks orders as paid.

Private routes are role-restricted: `/buyer/*` is for buyers, `/seller/*` is for sellers, `/admin/*` is for admins, and checkout/order pages require a buyer session. Unauthorized visitors are redirected to sign-in, and API routes enforce permissions independently. The public storefront and product catalog remain browsable without an account.

1. In Atlas, rotate the database password shown in your screenshot, create a database user with only the permissions this app needs, and allow your development IP under Network Access.
2. Next.js does not load `.env.example`; it is a template. Add `MONGODB_URI` to the existing `.env.local` alongside its Cloudinary entries, using the **new** database user/password. The template uses this cluster's standard, non-SRV URI to avoid Node.js SRV DNS lookup failures. URL-encode special characters in the password.
3. Add a Stripe test secret as `STRIPE_SECRET_KEY`. Run `stripe listen --forward-to localhost:3000/api/stripe/webhook` and set the printed signing secret as `STRIPE_WEBHOOK_SECRET`.
4. Restart Next.js, then run `npm run db:seed` once to seed the sample catalog. Newly registered accounts are buyers or sellers; create the first admin by signing up and promoting that account's `role` to `admin` in Atlas Data Explorer.

Never commit `.env.local`, share database credentials, or expose Stripe secret keys in browser code. Stripe seller payouts/Connect onboarding are not implemented yet.

## Production

```bash
npm run build
npm start
```

## Deploying on Render

The `render.yaml` Blueprint creates a Node web service using `npm ci` and `npm run build`. In Render, create a new Blueprint from this GitHub repository and enter the requested values for `MONGODB_URI`, Stripe, and Cloudinary. Do not put secret values in `render.yaml` or GitHub.

Before deploying, allow the Render service's outbound IP addresses in the MongoDB Atlas Network Access list. After Render provides the service URL, add `https://<your-service>.onrender.com/api/stripe/webhook` as a Stripe webhook endpoint for `checkout.session.completed` and `checkout.session.expired`, then set the endpoint's signing secret as `STRIPE_WEBHOOK_SECRET` in Render and redeploy.
