# Per-Minute Billing System - Setup Guide

## Overview
Your Friendsly app now has a complete per-minute billing system integrated with Stripe. Fans are charged based on actual call duration, rounded up to the nearest minute.

## Setup Steps

### 1. Run Database Migration

**Go to your Supabase Dashboard > SQL Editor**

Run the file: `billing-system-schema.sql`

This creates:
- Pricing columns in `creator_profiles` (live_rate_per_minute, scheduled_rate_per_minute, min_call_duration)
- `user_payment_methods` table (stores Stripe customer & payment method info)
- `call_sessions` table (tracks billable calls with Stripe integration)

### 2. Configure Stripe

**A. Get your Stripe API keys:**
1. Go to https://dashboard.stripe.com/test/apikeys
2. Copy your Publishable key and Secret key

**B. Create `.env.local` file in project root:**
```env
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
```

**C. Configure Daily.co Webhooks (for automatic billing on browser close):**
1. Go to Daily.co dashboard > Developers > Webhooks
2. Add webhook URL: `https://your-domain.com/api/webhooks/daily`
3. Subscribe to event: `participant.left`
4. Save the webhook secret (optional, for verification)

### 3. Test with Stripe Test Mode

Use these test cards:
- **Success:** 4242 4242 4242 4242
- **Decline:** 4000 0000 0000 0002
- Any future expiration date
- Any 3-digit CVC

## How It Works

### For Fans (Joining Live Calls)

1. **Click "Join Live"** on a creator's card
2. If no payment method:
   - **PaymentSetupModal** appears
   - Enter card details (Stripe Elements)
   - Card saved securely to Stripe
3. **CallCostConfirmation** modal shows:
   - Creator's rate (e.g., $5/min)
   - Max authorization (e.g., $150 for 30 min)
   - Consent checkbox
4. Click **"Confirm & Join Call"**
   - Payment is pre-authorized (hold on card)
   - Fan joins queue
5. When promoted to active:
   - Call timer starts
   - Video call begins
6. When fan clicks **"Leave Session"** or closes browser:
   - Call timer stops
   - Duration calculated and rounded up
   - **Exact amount charged** (e.g., 7.5 min → 8 min → $40)
   - **CallSummary** modal shows receipt
7. View history anytime via **"View Call History"** button

### For Creators (Setting Pricing)

1. Go to **"Manage Profile"** → **"Setup Profile"**
2. Step 3 is now **"Pricing"**:
   - **Live Queue Rate:** Set per-minute rate for instant calls
   - **Scheduled Rate:** Set rate for booked 1:1 sessions
   - **Min Duration:** Minimum billable minutes
3. Save profile
4. Rates update immediately for new calls

## Key Features

### Payment Flow
- **Pre-authorization:** Max amount held before call
- **Capture on completion:** Only actual duration charged
- **Round-up billing:** 2min 15sec = 3 minutes billed
- **Automatic fallback:** Daily.co webhook ensures billing even if user closes tab

### UI Components Created

1. **PaymentSetupModal** - Stripe Elements card collection
2. **CallCostConfirmation** - Show rate, get consent, pre-authorize
3. **CallSummary** - Post-call receipt with duration and charge
4. **CallHistory** - View all past calls, earnings, export CSV

### API Routes

- `POST /api/payment/setup` - Save payment method
- `POST /api/payment/authorize-call` - Pre-authorize before joining
- `POST /api/payment/finalize-call` - Capture payment after call
- `POST /api/webhooks/daily` - Handle Daily.co participant events

### Database Tables

**call_sessions** tracks:
- Call timing (start, end, duration)
- Pricing (rate snapshot, amounts)
- Stripe IDs (payment intent, charge)
- Status (pending_auth → authorized → active → completed)

**user_payment_methods** stores:
- Stripe customer ID
- Payment method ID
- Card details (brand, last4, exp)

## Testing Checklist

1. **Creator Setup:**
   - [ ] Sign in as creator
   - [ ] Go to Profile Setup → Set pricing (e.g., $5/min live, $10/min scheduled)
   - [ ] Save profile
   - [ ] Go Live

2. **Fan Payment Setup:**
   - [ ] Sign in as fan (different browser/incognito)
   - [ ] Browse creators
   - [ ] Click "Join Live" on live creator
   - [ ] PaymentSetupModal appears
   - [ ] Enter test card: 4242 4242 4242 4242
   - [ ] Card saves successfully

3. **Call Authorization:**
   - [ ] CallCostConfirmation shows rate and max cost
   - [ ] Check consent box
   - [ ] Click "Confirm & Join Call"
   - [ ] Check Stripe dashboard - see authorized payment intent

4. **During Call:**
   - [ ] Fan enters queue waiting room
   - [ ] Creator admits fan (or auto-promoted)
   - [ ] Video call starts
   - [ ] Check database - call_sessions has call_started_at

5. **End Call:**
   - [ ] Fan clicks "Leave Session"
   - [ ] CallSummary modal appears with:
     - Duration (rounded up)
     - Rate per minute
     - Total charged
   - [ ] Check Stripe dashboard - payment captured for exact amount
   - [ ] Check database - call_sessions status = 'completed'

6. **Call History:**
   - [ ] Click "View Call History"
   - [ ] See completed call listed
   - [ ] Export to CSV works

## Pricing Examples

**Live Rate: $5/min**
- 2min 30sec call = 3 minutes = $15
- 5min exact = 5 minutes = $25
- 10min 5sec = 11 minutes = $55

**Scheduled Rate: $10/min**
- 15min call = 15 minutes = $150
- 30min call = 30 minutes = $300

## Production Checklist

Before going live:
1. [ ] Switch to Stripe live keys (remove `_test_` prefix)
2. [ ] Update Daily.co webhook to production domain
3. [ ] Test with real card (will be charged!)
4. [ ] Set up Stripe webhooks for payment failures
5. [ ] Add refund UI for creators/support team
6. [ ] Configure payout schedule for creators
7. [ ] Add tax/fee handling if required

## Support & Troubleshooting

### Payment Pre-Auth Fails
- Check Stripe API keys in `.env.local`
- Verify user has valid payment method
- Check browser console for errors

### Billing Not Finalizing
- Verify Daily.co webhook is configured
- Check `/api/webhooks/daily` receives events
- Manually test with "Leave Session" button

### Call History Empty
- Run database migration
- Check RLS policies allow user to view their sessions
- Verify calls have status='completed'

## Files Modified/Created

**New Files:**
- `src/lib/stripe.ts` - Stripe SDK wrapper
- `src/lib/billingManager.ts` - Billing logic
- `src/components/features/PaymentSetupModal.tsx`
- `src/components/features/CallCostConfirmation.tsx`
- `src/components/features/CallSummary.tsx`
- `src/components/features/CallHistory.tsx`
- `src/components/providers/StripeProvider.tsx`
- `src/app/api/payment/setup/route.ts`
- `src/app/api/payment/authorize-call/route.ts`
- `src/app/api/payment/finalize-call/route.ts`
- `src/app/api/webhooks/daily/route.ts`
- `billing-system-schema.sql`

**Modified Files:**
- `src/app/layout.tsx` - Added StripeProvider wrapper
- `src/app/page.tsx` - Integrated billing into joinCreatorQueue, leaveFan, status changes
- `src/components/features/CreatorProfileSetup.tsx` - Added Step 3: Pricing
- `src/app/profile-setup/page.tsx` - Save pricing with profile

## Next Steps

1. Run the database migration
2. Add Stripe API keys to `.env.local`
3. Restart your dev server: `npm run dev`
4. Test the flow end-to-end
5. Configure Daily.co webhooks
6. Go live!

Your per-minute billing system is ready to use! 🎉

