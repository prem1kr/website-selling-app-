# codeVALT Marketplace

codeVALT is a digital-goods marketplace built with Next.js. Buyers can discover and purchase products, sellers can submit and manage listings, and administrators can review marketplace activity.

## Admin Account - Email- kumar016@gmail.com, Password - Kumar@016

## Contents

- [Features](#features)
- [Technology](#technology)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Database and sample products](#database-and-sample-products)
- [Payments and uploads](#payments-and-uploads)
- [Application routes](#application-routes)
- [Project structure](#project-structure)
- [Deployment](#deployment)
- [Important limitations](#important-limitations)

## Features

### Buyers

- Browse the marketplace and view product details, images, and demo media.
- Save favorites, add products to the persistent browser cart, and purchase through Razorpay Checkout.
- See a live cart badge that counts distinct products and remove items or check them out individually.
- View purchases, access downloads, and submit reviews for paid purchases.
- Download free Android APKs published by the administrator from the storefront, marketplace, or buyer downloads.
- Receive in-app updates for payment status, refunds, and seller review responses or moderation.
- Upload and update a profile photo.
- Customize the site appearance with day/night modes and a user-defined color palette.

### Sellers

- Submit products with a source package, product image, and optional demo video.
- Manage listings, orders, sales performance, and reviews.
- Reply to product reviews and flag reviews for administrator attention.
- View commission-adjusted earnings and request eligible seller payouts.
- Receive in-app alerts for new orders, product decisions, reviews, and payout status.
- Upload and update a profile photo.

### Administrators

- Review and manage product submissions, marketplace users, sellers, and reviews.
- Publish free Android APK listings by choosing **Mobile app**, setting the price to **₹0**, uploading an `.apk`, and publishing the listing.
- Link Razorpay Route accounts, review seller payout requests, and release Test Mode transfers.
- Receive in-app alerts for seller applications, product moderation, payout requests, and payment issues.
- Save marketplace contact details and control new seller approvals, product moderation, and buyer downloads.
- Configure commission and payout eligibility schedules. Email notifications and additional security controls are not configured.

### Shared platform

- Floating codeVALT AI assistant for greetings, common marketplace questions, product discovery, detailed listing questions, comparisons, and contextual follow-ups. Relevant published listings include public descriptions, features, included items, technology, seller, pricing, version, ratings, and demos; private source/download URLs are excluded.
- Administrator notification assistant can draft or rewrite in-app announcements for buyers, sellers, and administrators. An administrator must review and explicitly send each announcement; Gemini receives only the admin-entered prompt/draft and selected audience labels.
- Optional OpenAI-compatible provider configuration for open-ended general Q&A. Built-in replies and catalog matching remain available without an API key.
- Role-restricted buyer, seller, and administrator areas.
- Redux-backed in-app notification center with unread counts, mark-as-read controls, and role-specific marketplace events. Authenticated tabs receive updates through a server-sent event stream and refresh from the API when focused.
- MongoDB-backed users, products, sessions, orders, favorites, reviews, and theme preferences.
- Password hashing and revocable HTTP-only session cookies.
- Guest theme preferences stored in the browser; signed-in preferences saved to the user's account.

## Technology

- Next.js App Router, React, and JavaScript
- Custom CSS
- MongoDB with Mongoose
- Razorpay Checkout and payment webhooks
- Cloudinary uploads for product packages and media
- Redux Toolkit for shared client-side state

## Getting started

### Requirements

- Node.js 22 (the Render Blueprint is configured for Node 22)
- npm
- A MongoDB database
- A Cloudinary account to enable product uploads
- A Razorpay account to enable checkout

### Install and configure

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Create `.env.local` in the project root using `.env.example` as a template. If `.env.local` already exists, edit it and preserve any settings you need.
3. Replace the template values with your own MongoDB, Razorpay, and Cloudinary configuration. See [Environment variables](#environment-variables).
4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

Restart the development server after changing environment variables.

## Environment variables

| Variable | Required for | Description |
| --- | --- | --- |
| `MONGODB_URI` | Accounts and marketplace data | MongoDB connection string. |
| `RAZORPAY_KEY_ID` | Checkout | Razorpay API key ID. Use a test-mode key for local development. |
| `RAZORPAY_KEY_SECRET` | Checkout and signature verification | Razorpay API key secret. Keep this server-side. |
| `RAZORPAY_WEBHOOK_SECRET` | Payment confirmation | Secret configured for the Razorpay webhook endpoint. |
| `CRON_SECRET` | Automatic seller payouts | Long random bearer secret used by the protected payout runner and internal approval requests. |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Product and profile uploads | Cloudinary cloud name. This value is used in the browser. |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Product and profile uploads | Cloudinary unsigned upload preset. Configure the preset's allowed formats and limits in Cloudinary. |
| `MARKETPLACE_AI_API_URL` | Optional AI provider | Gemini OpenAI-compatible chat completions endpoint. |
| `MARKETPLACE_AI_API_KEY` | Optional AI provider | Google AI Studio API key. Keep it server-side; never prefix it with `NEXT_PUBLIC_`. |
| `MARKETPLACE_AI_MODEL` | Optional AI provider | Gemini model name. Defaults to `gemini-4-hydrogen`. |

Use the placeholders in `.env.example` only as a template. Do not commit `.env.local`, database credentials, Razorpay secrets, or other private credentials. Variables prefixed with `NEXT_PUBLIC_` are exposed to the browser and must not contain secrets.

To enable Gemini, create an API key in [Google AI Studio](https://aistudio.google.com/apikey), then set `MARKETPLACE_AI_API_KEY` in your local `.env.local` file. The endpoint and model are preconfigured above. Restart Next.js after changing environment variables. Do not paste the key into chat or commit it to source control.

## Database and sample products

Set `MONGODB_URI` to a database you control. For MongoDB Atlas, create a database user with only the permissions the app needs and restrict Network Access to the development or deployment environment where possible. URL-encode special characters in the connection-string username or password.

To insert the bundled sample catalog:

```bash
npm run db:seed
```

The seed script inserts sample products only when the products collection is empty; it skips seeding if products already exist. Run it after configuring `MONGODB_URI`.

Registration creates buyer or seller accounts only. To enable the administrator area, bootstrap an admin account through trusted database access by changing an existing user's `role` to `admin`. There are no default administrator credentials.

## Payments and uploads

### Razorpay

Checkout creates an INR Razorpay order for a buyer. Razorpay Checkout collects payment details; the server verifies the checkout signature and payment status before marking an order paid. The `payment.captured` webhook provides a second, idempotent confirmation path.

For local development:

1. Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` to test-mode API credentials.
2. Start the app with `npm run dev`.
3. In the Razorpay Dashboard, create a webhook pointing to a publicly reachable URL ending in `/api/razorpay/webhook` and subscribe to `payment.captured`, `payment.failed`, `transfer.processed`, `transfer.failed`, `transfer.reversed`, `transfer.partially_reversed`, `refund.created`, `refund.processed`, and `refund.failed`. For local testing, expose the local app through a secure tunnel.
4. Set the webhook signing secret as `RAZORPAY_WEBHOOK_SECRET`, then restart the app.

### Seller payouts with Razorpay Route

Razorpay Route must be enabled for the platform account. See Razorpay's guides for [Linked Accounts](https://razorpay.com/docs/payments/route/linked-account) and [transfers](https://razorpay.com/docs/payments/route/transfer-funds-to-linked-accounts). Create and activate each seller as a Route Linked Account in the Razorpay Dashboard. Use the same email address as the seller's marketplace account, wait for Razorpay's 24-hour Linked Account cooling period, then enter its `acc_...` ID under **Admin → Payouts**. The app verifies the account type and email and stores only the linked-account ID; sellers must provide bank and KYC information directly to Razorpay.

Commission and the selected payout schedule are snapshotted when a sale is paid. The schedule makes each new sale requestable after 7 days, 14 days, or one calendar month. Historical sales are intentionally excluded because they predate the commission agreement. Manual payouts require a seller request and administrator approval. Automatic payouts use the same eligibility schedule and still require an activated seller Route account.

The displayed seller share is an estimate before gateway costs. At release, the transfer is calculated as sale amount minus platform commission, Razorpay fee, and tax. The app waits until Razorpay returns the settled fee and tax, and it does not mark a transfer complete until Razorpay confirms processing. Transfers and refunds use Test Mode by default. Live transfers and refunds remain disabled until an administrator explicitly enables them in **Admin → Settings**.

### Admin payment operations

**Admin → Payments** provides the captured-payment and seller-transfer ledgers, Razorpay webhook health, payment reconciliation, and refund controls. Refunds can be full or partial. Refund requests use Razorpay's refund idempotency header; if the request outcome is uncertain, use the retry control, which repeats the same idempotency key. A refund for a sale whose seller share has transferred is flagged for manual seller-recovery review; the app does not automatically reverse that transfer.

Transfer retries are limited to definitive failures. Before retrying, the app checks Razorpay's transfer history and refuses if it finds an existing or incomplete transfer record. Transfers with an uncertain outcome remain in administrator review until reconciled; do not retry them blindly.

### Automatic seller payouts

Automatic payouts are off by default. To enable them, configure a long, unique `CRON_SECRET` in the deployment environment, select **Automatic after schedule** in **Admin → Settings**, and configure an external scheduler to send an HTTPS `POST` to `/api/admin/payouts/auto-run` with an `Authorization: Bearer <CRON_SECRET>` header. The runner is protected by that secret and processes at most 50 due orders per request. No hosted cron service is provisioned by this repository. Confirm the scheduler is calling the endpoint and review **Admin → Payments** before enabling automatic mode.

Existing USD product prices and order totals are converted to INR at runtime using the agreed ₹92 per USD rate, so legacy listings can be displayed and purchased without first migrating the database. To persist the product-price conversion in MongoDB, back up the database and optionally run this one-time, idempotent migration:

```bash
npm run db:prices:usd-to-inr
```

It converts existing USD product prices to INR and skips products already marked INR. Historical order amounts remain stored in their original currency, while the website displays their totals in INR.

### Cloudinary

Configure an unsigned upload preset and set the two Cloudinary environment variables listed above. The seller and administrator product forms use Cloudinary for source ZIPs, images, and demo videos. Product uploads accept files up to 500 MB; buyer and seller profile photos accept JPEG, PNG, or WebP images up to 5 MB.

Administrators can publish zero-price Mobile app listings with an uploaded APK for public download. Buyers download the APK and install it on a compatible Android device by following the device prompts; websites cannot install apps automatically. AAB files are not offered as direct APK downloads.

**Important:** uploaded assets use Cloudinary URLs, and product or profile records can expose those URLs. The buyer download route checks for a paid purchase, but it does not make the underlying Cloudinary asset private. Treat source packages as publicly retrievable by anyone who obtains the URL. Do not use this setup for confidential or access-controlled files without implementing private or signed asset delivery.

## Application routes

| Route | Purpose |
| --- | --- |
| `/` | Storefront |
| `/marketplace` | Product catalog |
| `/product/[id]` | Product details and reviews |
| `/api/products/[id]/download` | Public download for a published free APK |
| `/signin`, `/signup` | Account access |
| `/buyer/*` | Buyer dashboard, marketplace, favorites, purchases, downloads, and profile |
| `/seller/*` | Seller dashboard, products, orders, payouts, reviews, and profile |
| `/admin/*` | Administrator dashboard and management tools |
| `/admin/notifications` | Review and send AI-drafted in-app announcements |
| `/cart`, `/checkout` | Shopping cart and checkout |
| `/api/notifications` | Authenticated in-app notification inbox and read state |

The buyer, seller, and administrator areas enforce role-based access in both page layouts and API routes. The storefront and published product catalog are available without signing in.

## Project structure

```text
codevalt-marketplace/
├── app/
│   ├── admin/
│   │   ├── payouts/
│   │   ├── products/
│   │   ├── reviews/
│   │   ├── sellers/
│   │   ├── settings/
│   │   ├── users/
│   │   ├── layout.js
│   │   ├── page.js
│   │   └── admin.css
│   ├── api/
│   │   ├── admin/
│   │   ├── auth/
│   │   ├── checkout/
│   │   ├── favorites/
│   │   ├── orders/
│   │   ├── products/
│   │   ├── reviews/
│   │   ├── seller/
│   │   ├── razorpay/
│   │   └── users/
│   ├── buyer/
│   │   ├── downloads/
│   │   ├── favorites/
│   │   ├── marketplace/
│   │   ├── profile/
│   │   ├── purchases/
│   │   ├── layout.js
│   │   └── page.js
│   ├── cart/
│   ├── checkout/
│   ├── marketplace/
│   ├── order/
│   │   ├── confirmed/
│   │   ├── failed/
│   │   ├── pending/
│   │   └── layout.js
│   ├── product/[id]/
│   ├── seller/
│   │   ├── add-product/
│   │   ├── orders/
│   │   ├── payouts/
│   │   ├── products/
│   │   ├── profile/
│   │   ├── reviews/
│   │   ├── layout.js
│   │   └── page.js
│   ├── signin/
│   ├── signup/
│   ├── globals.css
│   ├── layout.js
│   ├── page.js
│   └── providers.js
├── components/
│   ├── CloudinaryUpload.js
│   ├── FilterToolbar.js
│   ├── RouteGuard.js
│   └── ThemeProvider.js
├── lib/
│   ├── auth/
│   │   └── session.js
│   ├── db/
│   │   ├── models/
│   │   ├── mongoose.js
│   │   ├── review-stats.js
│   │   └── serializers.js
│   ├── features/products/
│   │   └── productsSlice.js
│   ├── redux/
│   │   └── store.js
│   ├── store.js
│   ├── currency.js
│   └── razorpay.js
├── scripts/
│   ├── convert-usd-prices-to-inr.js
│   └── seed-products.js
├── .github/
│   └── copilot-instructions.md
├── .vscode/
│   └── tasks.json
├── .env.example
├── AGENTS.md
├── package.json
├── package-lock.json
├── README.md
└── render.yaml
```

## Deployment

The included `render.yaml` configures a Node web service using Node.js 22, `npm ci`, `npm run build`, and `npm start`.

For Render or another host:

1. Configure all required environment variables in the host's secret/environment settings. Do not add secret values to `render.yaml` or source control.
2. Ensure the MongoDB deployment permits connections from the application host, using the narrowest practical network allowlist.
3. Deploy the application and note its public URL.
4. Optionally back up MongoDB and run `npm run db:prices:usd-to-inr` to persist legacy product-price conversions.
5. In Razorpay, configure `<your-app-url>/api/razorpay/webhook` for the payment and transfer events listed above.
6. Set the Razorpay key ID, key secret, webhook secret, and `CRON_SECRET` as host secrets, then redeploy. Live checkout can be enabled, but live transfers and refunds remain blocked until explicitly enabled in Admin Settings.

Build and run locally in production mode with:

```bash
npm run build
npm start
```

## Screenshoots

`Buyers`
![alt text](<Screenshot 2026-11-30 092015.png>)
![alt text](<Screenshot 2026-11-30 092030.png>)
![alt text](<Screenshot 2026-11-30 092056.png>)
![alt text](<Screenshot 2026-11-30 092136.png>) 
![alt text](<Screenshot 2026-11-30 092145.png>)
![alt text](<Screenshot 2026-11-30 092156.png>) 
![alt text](<Screenshot 2026-11-30 092203.png>)
![alt text](<Screenshot 2026-11-30 092209.png>) 
![alt text](<Screenshot 2026-11-30 092217.png>)

`Sellers`
![alt text](<Screenshot 2026-11-30 093026.png>) 
![alt text](<Screenshot 2026-11-30 093035.png>)
 ![alt text](<Screenshot 2026-11-30 093048.png>)
![alt text](<Screenshot 2026-11-30 093056.png>)
![alt text](<Screenshot 2026-11-30 093104.png>)
![alt text](<Screenshot 2026-11-30 093112.png>)
![alt text](<Screenshot 2026-11-30 092217-1.png>)

`Admin`
 ![alt text](<Screenshot 2026-11-30 093309.png>)
![alt text](<Screenshot 2026-11-30 093318.png>)
![alt text](<Screenshot 2026-11-30 093326.png>) 
![alt text](<Screenshot 2026-11-30 093334.png>) 
![alt text](<Screenshot 2026-11-30 093342.png>)
![alt text](<Screenshot 2026-11-30 093350.png>)
![alt text](<Screenshot 2026-11-30 093358.png>)