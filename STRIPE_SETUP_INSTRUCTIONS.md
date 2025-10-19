# Stripe Subscription Setup Instructions

Follow these steps to configure Stripe products, environment variables, webhooks, and test the flow.

1. Install deps: `npm install stripe @stripe/stripe-js`
2. Create Standard ($8) and Family ($19) prices in Stripe; capture price IDs
3. Add env vars: STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_STANDARD_PRICE_ID, STRIPE_FAMILY_PRICE_ID, NEXT_PUBLIC_APP_URL
4. Run SQL: `database/subscription_migration.sql`
5. Create webhook endpoint to `/api/stripe/webhook` for subscription + invoice events
6. Test upgrade from settings → Upgrade Plan

Use Stripe test card: 4242 4242 4242 4242.
