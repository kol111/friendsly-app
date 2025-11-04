-- Per-Minute Billing System Database Migration
-- Run this in your Supabase SQL Editor

-- 1. Add pricing columns to creator_profiles
ALTER TABLE creator_profiles 
ADD COLUMN IF NOT EXISTS live_rate_per_minute DECIMAL(10, 2) DEFAULT 5.00,
ADD COLUMN IF NOT EXISTS scheduled_rate_per_minute DECIMAL(10, 2) DEFAULT 10.00,
ADD COLUMN IF NOT EXISTS min_call_duration INTEGER DEFAULT 1;

COMMENT ON COLUMN creator_profiles.live_rate_per_minute IS 'Rate per minute for live queue calls in USD';
COMMENT ON COLUMN creator_profiles.scheduled_rate_per_minute IS 'Rate per minute for scheduled 1:1 sessions in USD';
COMMENT ON COLUMN creator_profiles.min_call_duration IS 'Minimum billable minutes for calls';

-- 2. Create user_payment_methods table
CREATE TABLE IF NOT EXISTS user_payment_methods (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_customer_id TEXT NOT NULL,
  stripe_payment_method_id TEXT NOT NULL,
  card_brand TEXT,
  card_last4 TEXT,
  card_exp_month INTEGER,
  card_exp_year INTEGER,
  is_default BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, stripe_payment_method_id)
);

COMMENT ON TABLE user_payment_methods IS 'Stores Stripe payment method info for users';

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_payment_methods_user_id ON user_payment_methods(user_id);
CREATE INDEX IF NOT EXISTS idx_user_payment_methods_default ON user_payment_methods(user_id, is_default) WHERE is_default = true;

-- 3. Create call_sessions table for billable calls
CREATE TABLE IF NOT EXISTS call_sessions (
  id BIGSERIAL PRIMARY KEY,
  creator_id UUID NOT NULL REFERENCES auth.users(id),
  fan_id UUID NOT NULL REFERENCES auth.users(id),
  session_type TEXT NOT NULL CHECK (session_type IN ('live', 'scheduled')),
  queue_entry_id BIGINT REFERENCES queue(id),
  scheduled_session_id BIGINT REFERENCES one_on_one_sessions(id),
  
  -- Pricing snapshot
  rate_per_minute DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'usd',
  
  -- Call timing
  call_started_at TIMESTAMPTZ,
  call_ended_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  duration_minutes_billed INTEGER,
  
  -- Stripe payment tracking
  stripe_payment_intent_id TEXT,
  stripe_charge_id TEXT,
  amount_authorized INTEGER, -- Amount in cents
  amount_charged INTEGER,     -- Final amount in cents
  
  -- Status tracking
  status TEXT DEFAULT 'pending_auth' CHECK (status IN (
    'pending_auth',    -- Waiting for payment authorization
    'authorized',      -- Payment pre-authorized
    'active',          -- Call is in progress
    'completed',       -- Call ended, payment captured
    'failed',          -- Payment failed
    'refunded',        -- Payment was refunded
    'cancelled'        -- Call cancelled before starting
  )),
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE call_sessions IS 'Tracks billable call sessions with Stripe payment integration';
COMMENT ON COLUMN call_sessions.amount_authorized IS 'Pre-authorized amount in cents (estimated max cost)';
COMMENT ON COLUMN call_sessions.amount_charged IS 'Actual amount charged in cents (based on call duration)';

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_call_sessions_creator_id ON call_sessions(creator_id);
CREATE INDEX IF NOT EXISTS idx_call_sessions_fan_id ON call_sessions(fan_id);
CREATE INDEX IF NOT EXISTS idx_call_sessions_status ON call_sessions(status);
CREATE INDEX IF NOT EXISTS idx_call_sessions_created_at ON call_sessions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_call_sessions_stripe_payment_intent ON call_sessions(stripe_payment_intent_id);

-- 4. Enable RLS
ALTER TABLE user_payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE call_sessions ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies for user_payment_methods
DROP POLICY IF EXISTS "Users can view own payment methods" ON user_payment_methods;
CREATE POLICY "Users can view own payment methods" 
  ON user_payment_methods FOR SELECT 
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own payment methods" ON user_payment_methods;
CREATE POLICY "Users can insert own payment methods" 
  ON user_payment_methods FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own payment methods" ON user_payment_methods;
CREATE POLICY "Users can update own payment methods" 
  ON user_payment_methods FOR UPDATE 
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own payment methods" ON user_payment_methods;
CREATE POLICY "Users can delete own payment methods" 
  ON user_payment_methods FOR DELETE 
  USING (auth.uid() = user_id);

-- 6. RLS Policies for call_sessions
DROP POLICY IF EXISTS "Users can view their own call sessions" ON call_sessions;
CREATE POLICY "Users can view their own call sessions" 
  ON call_sessions FOR SELECT 
  USING (auth.uid() = creator_id OR auth.uid() = fan_id);

DROP POLICY IF EXISTS "System can insert call sessions" ON call_sessions;
CREATE POLICY "System can insert call sessions" 
  ON call_sessions FOR INSERT 
  WITH CHECK (auth.uid() = creator_id OR auth.uid() = fan_id);

DROP POLICY IF EXISTS "System can update call sessions" ON call_sessions;
CREATE POLICY "System can update call sessions" 
  ON call_sessions FOR UPDATE 
  USING (auth.uid() = creator_id OR auth.uid() = fan_id);

-- Success message
SELECT 'Per-minute billing tables created successfully!' as status;

