# Environment Variables Setup

Create a `.env.local` file in your project root with these variables:

```env
# Supabase (you should already have these)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# Stripe Test Keys (get from https://dashboard.stripe.com/test/apikeys)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
```

## Getting Stripe Test Keys

1. Go to https://dashboard.stripe.com/test/apikeys
2. Click "Create secret key" if you don't have one
3. Copy both:
   - **Publishable key** (starts with `pk_test_`)
   - **Secret key** (starts with `sk_test_`)
4. Add them to `.env.local`
5. Restart your dev server: `npm run dev`

## After Adding Keys

The error should be fixed! You'll be able to:
- Add payment methods
- Pre-authorize calls
- Process per-minute billing
- View call history

**Test Card:** 4242 4242 4242 4242 (any future exp, any CVC)

