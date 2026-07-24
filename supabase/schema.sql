-- MissedCallFix Complete Supabase Schema
-- Run this in Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql/new)

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- BUSINESSES (Your customers)
-- ============================================
CREATE TABLE businesses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clerk_user_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  business_type TEXT DEFAULT 'general', -- plumbing, hvac, electrical, dental, general
  service_area TEXT, -- "Dallas metro", "Austin area"
  twilio_phone_number TEXT UNIQUE, -- The Twilio number assigned to this business
  twilio_account_sid TEXT,
  twilio_auth_token TEXT,
  cal_com_link TEXT,
  cal_com_api_key TEXT,
  cal_com_username TEXT,
  services JSONB DEFAULT '[]'::jsonb, -- [{"name": "Water Heater Repair", "duration": 60, "price": 200}]
  hours JSONB DEFAULT '{}'::jsonb, -- {"mon": "9-17", "tue": "9-17", "sat": "9-12"}
  timezone TEXT DEFAULT 'America/Chicago',
  brand_voice_examples TEXT[],
  custom_first_message TEXT,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  stripe_price_id TEXT,
  stripe_current_period_end TIMESTAMPTZ,
  trial_ends_at TIMESTAMPTZ,
  settings JSONB DEFAULT '{}'::jsonb, -- Feature flags, preferences
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for Clerk lookups
CREATE INDEX idx_businesses_clerk_user_id ON businesses(clerk_user_id);
CREATE INDEX idx_businesses_twilio_phone ON businesses(twilio_phone_number);

-- ============================================
-- CONVERSATIONS (Each missed call interaction)
-- ============================================
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  customer_phone TEXT NOT NULL,
  customer_name TEXT,
  status TEXT DEFAULT 'new', -- new, active, qualifying, booking, booked, closed, spam
  state JSONB DEFAULT '{}'::jsonb, -- Extracted entities, preferences, booking info
  last_inbound_at TIMESTAMPTZ,
  last_outbound_at TIMESTAMPTZ,
  message_count INTEGER DEFAULT 0,
  metadata JSONB DEFAULT '{}'::jsonb, -- Source: missed_call, inbound_sms, manual
  booked_at TIMESTAMPTZ,
  booking_details JSONB, -- Cal.com event ID, service, time, etc.
  closed_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_conversations_business ON conversations(business_id);
CREATE INDEX idx_conversations_customer ON conversations(customer_phone);
CREATE INDEX idx_conversations_status ON conversations(status);
CREATE INDEX idx_conversations_created ON conversations(created_at DESC);

-- ============================================
-- MESSAGES (Every SMS in/out)
-- ============================================
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  direction TEXT NOT NULL, -- inbound, outbound
  body TEXT NOT NULL,
  twilio_sid TEXT,
  status TEXT DEFAULT 'sent', -- sent, delivered, failed, received
  ai_generated BOOLEAN DEFAULT FALSE,
  tokens_used INTEGER,
  model_used TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_messages_conversation ON messages(conversation_id, created_at);
CREATE INDEX idx_messages_twilio_sid ON messages(twilio_sid);

-- ============================================
-- USAGE EVENTS (For billing/metering)
-- ============================================
CREATE TABLE usage_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL, -- sms_sent, sms_received, call_handled, booking_made
  quantity INTEGER DEFAULT 1,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_usage_business_date ON usage_events(business_id, created_at);
CREATE INDEX idx_usage_type ON usage_events(event_type);

-- ============================================
-- SUBSCRIPTIONS (Stripe sync)
-- ============================================
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  stripe_subscription_id TEXT UNIQUE NOT NULL,
  stripe_customer_id TEXT NOT NULL,
  stripe_price_id TEXT,
  status TEXT, -- active, past_due, canceled, trialing
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN DEFAULT FALSE,
  trial_start TIMESTAMPTZ,
  trial_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_subscriptions_business ON subscriptions(business_id);
CREATE INDEX idx_subscriptions_stripe ON subscriptions(stripe_subscription_id);

-- ============================================
-- WEBHOOK LOGS (Debugging)
-- ============================================
CREATE TABLE webhook_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source TEXT NOT NULL, -- twilio, stripe, cal.com
  event_type TEXT,
  payload JSONB,
  processed BOOLEAN DEFAULT FALSE,
  error TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_webhook_source ON webhook_logs(source);
CREATE INDEX idx_webhook_created ON webhook_logs(created_at DESC);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Businesses can only see their own data
CREATE POLICY "Businesses see own data" ON businesses
  FOR ALL USING (clerk_user_id = current_setting('request.jwt.claims', true)::json->>'sub');

-- Conversations: business_id matches user's business
CREATE POLICY "Conversations scoped to business" ON conversations
  FOR ALL USING (
    business_id IN (
      SELECT id FROM businesses 
      WHERE clerk_user_id = current_setting('request.jwt.claims', true)::json->>'sub'
    )
  );

-- Messages scoped via conversation
CREATE POLICY "Messages scoped to business conversations" ON messages
  FOR ALL USING (
    conversation_id IN (
      SELECT id FROM conversations c
      JOIN businesses b ON c.business_id = b.id
      WHERE b.clerk_user_id = current_setting('request.jwt.claims', true)::json->>'sub'
    )
  );

-- Usage events
CREATE POLICY "Usage events scoped to business" ON usage_events
  FOR ALL USING (
    business_id IN (
      SELECT id FROM businesses 
      WHERE clerk_user_id = current_setting('request.jwt.claims', true)::json->>'sub'
    )
  );

-- Subscriptions
CREATE POLICY "Subscriptions scoped to business" ON subscriptions
  FOR ALL USING (
    business_id IN (
      SELECT id FROM businesses 
      WHERE clerk_user_id = current_setting('request.jwt.claims', true)::json->>'sub'
    )
  );

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_businesses_updated_at BEFORE UPDATE ON businesses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_conversations_updated_at BEFORE UPDATE ON conversations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Increment message count atomically
CREATE OR REPLACE FUNCTION increment_message_count(convo_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE conversations 
  SET message_count = message_count + 1,
      updated_at = NOW()
  WHERE id = convo_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get business usage for current billing period
CREATE OR REPLACE FUNCTION get_business_usage(biz_id UUID, period_start TIMESTAMPTZ)
RETURNS TABLE (
  sms_sent BIGINT,
  sms_received BIGINT,
  calls_handled BIGINT,
  bookings_made BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(SUM(CASE WHEN event_type = 'sms_sent' THEN quantity END), 0),
    COALESCE(SUM(CASE WHEN event_type = 'sms_received' THEN quantity END), 0),
    COALESCE(SUM(CASE WHEN event_type = 'call_handled' THEN quantity END), 0),
    COALESCE(SUM(CASE WHEN event_type = 'booking_made' THEN quantity END), 0)
  FROM usage_events
  WHERE business_id = biz_id
    AND created_at >= period_start;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- SAMPLE DATA (Optional - for testing)
-- ============================================
/*
INSERT INTO businesses (
  clerk_user_id, name, business_type, service_area,
  twilio_phone_number, cal_com_link,
  services, hours, timezone
) VALUES (
  'user_test_123', 'Mike\'s Plumbing', 'plumbing', 'Dallas-Fort Worth Metro',
  '+12145551234', 'https://cal.com/mikes-plumbing',
  '[{"name": "Emergency Leak Repair", "duration": 60, "price": 150}, 
    {"name": "Water Heater Install", "duration": 120, "price": 800},
    {"name": "Drain Cleaning", "duration": 45, "price": 120}]',
  '{"mon": "8-18", "tue": "8-18", "wed": "8-18", "thu": "8-18", "fri": "8-18", "sat": "9-14"}',
  'America/Chicago'
);
*/