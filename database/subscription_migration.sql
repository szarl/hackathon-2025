-- Subscription System Migration
-- This migration creates all necessary tables for the subscription system

-- Create subscription plans table
CREATE TABLE IF NOT EXISTS subscription_plans (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE, -- 'free', 'standard', 'family'
    display_name VARCHAR(100) NOT NULL, -- 'Free', 'Standard', 'Family'
    price_monthly DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    stripe_price_id VARCHAR(255), -- NULL for free plan
    features JSONB NOT NULL DEFAULT '{}',
    limits JSONB NOT NULL DEFAULT '{}',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create user subscriptions table
CREATE TABLE IF NOT EXISTS user_subscriptions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES subscription_plans(id),
    stripe_subscription_id VARCHAR(255) UNIQUE,
    stripe_customer_id VARCHAR(255),
    status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'active', 'canceled', 'past_due', 'unpaid', 'trialing'
    current_period_start TIMESTAMP WITH TIME ZONE,
    current_period_end TIMESTAMP WITH TIME ZONE,
    cancel_at_period_end BOOLEAN DEFAULT FALSE,
    trial_end TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create usage tracking table
CREATE TABLE IF NOT EXISTS user_usage (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES user_subscriptions(id),
    month_year VARCHAR(7) NOT NULL, -- Format: '2024-01'
    flowers_count INTEGER DEFAULT 0,
    scans_count INTEGER DEFAULT 0,
    chat_messages_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, month_year)
);

-- Create family sharing table
CREATE TABLE IF NOT EXISTS family_members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    family_owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    member_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    member_email VARCHAR(255) NOT NULL, -- For pending invitations
    role VARCHAR(20) DEFAULT 'member', -- 'owner', 'member', 'viewer'
    invited_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    accepted_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'accepted', 'declined'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create smart home data table
CREATE TABLE IF NOT EXISTS smart_home_data (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    device_type VARCHAR(50) NOT NULL, -- 'temperature', 'humidity', 'light', 'air_quality'
    value DECIMAL(10,2) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    location VARCHAR(100) -- Room or area identifier
);

-- Create subscription billing history table
CREATE TABLE IF NOT EXISTS subscription_billing (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    subscription_id UUID NOT NULL REFERENCES user_subscriptions(id),
    stripe_invoice_id VARCHAR(255) UNIQUE,
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    status VARCHAR(50) NOT NULL, -- 'paid', 'pending', 'failed'
    invoice_url TEXT,
    paid_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default subscription plans
INSERT INTO subscription_plans (name, display_name, price_monthly, features, limits) VALUES
(
    'free',
    'Free',
    0.00,
    '{
        "flowers": "Up to 3 flowers",
        "scans": "3 scans per month",
        "chat": "5 conversations per month",
        "calendar": "Basic calendar access",
        "tasks": "Basic task management",
        "notifications": false,
        "sharing": false,
        "smart_home": false,
        "ai_analysis": "Basic recommendations"
    }',
    '{
        "max_flowers": 3,
        "max_scans_per_month": 3,
        "max_chat_messages_per_month": 5,
        "push_notifications": false,
        "family_sharing": false,
        "smart_home_integration": false,
        "advanced_ai": false
    }'
),
(
    'standard',
    'Standard',
    8.00,
    '{
        "flowers": "Unlimited flowers",
        "scans": "Unlimited scans",
        "chat": "Unlimited conversations",
        "calendar": "Full calendar access",
        "tasks": "Advanced task management",
        "notifications": "Push notifications for tasks",
        "sharing": false,
        "smart_home": false,
        "ai_analysis": "Advanced recommendations"
    }',
    '{
        "max_flowers": -1,
        "max_scans_per_month": -1,
        "max_chat_messages_per_month": -1,
        "push_notifications": true,
        "family_sharing": false,
        "smart_home_integration": false,
        "advanced_ai": false
    }'
),
(
    'family',
    'Family',
    19.00,
    '{
        "flowers": "Unlimited flowers + sharing",
        "scans": "Unlimited scans",
        "chat": "Unlimited conversations",
        "calendar": "Full calendar access",
        "tasks": "Advanced task management",
        "notifications": "Push notifications + suggestions",
        "sharing": "Share flowers with family",
        "smart_home": "Smart home integration",
        "ai_analysis": "AI house condition analysis"
    }',
    '{
        "max_flowers": -1,
        "max_scans_per_month": -1,
        "max_chat_messages_per_month": -1,
        "push_notifications": true,
        "family_sharing": true,
        "smart_home_integration": true,
        "advanced_ai": true
    }'
);

-- Enable Row Level Security on all tables
ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE smart_home_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_billing ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for subscription_plans (public read access)
CREATE POLICY "Anyone can view subscription plans" ON subscription_plans
    FOR SELECT USING (true);

-- Create RLS policies for user_subscriptions
CREATE POLICY "Users can view their own subscriptions" ON user_subscriptions
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own subscriptions" ON user_subscriptions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own subscriptions" ON user_subscriptions
    FOR UPDATE USING (auth.uid() = user_id);

-- Create RLS policies for user_usage
CREATE POLICY "Users can view their own usage" ON user_usage
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own usage" ON user_usage
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own usage" ON user_usage
    FOR UPDATE USING (auth.uid() = user_id);

-- Create RLS policies for family_members
CREATE POLICY "Users can view family members they own or are part of" ON family_members
    FOR SELECT USING (auth.uid() = family_owner_id OR auth.uid() = member_user_id);

CREATE POLICY "Family owners can manage family members" ON family_members
    FOR ALL USING (auth.uid() = family_owner_id);

-- Create RLS policies for smart_home_data
CREATE POLICY "Users can view their own smart home data" ON smart_home_data
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own smart home data" ON smart_home_data
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own smart home data" ON smart_home_data
    FOR UPDATE USING (auth.uid() = user_id);

-- Create RLS policies for subscription_billing
CREATE POLICY "Users can view their own billing history" ON subscription_billing
    FOR SELECT USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_id ON user_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_stripe_customer_id ON user_subscriptions(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_status ON user_subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_user_usage_user_id_month ON user_usage(user_id, month_year);
CREATE INDEX IF NOT EXISTS idx_family_members_owner_id ON family_members(family_owner_id);
CREATE INDEX IF NOT EXISTS idx_family_members_member_id ON family_members(member_user_id);
CREATE INDEX IF NOT EXISTS idx_smart_home_data_user_id ON smart_home_data(user_id);
CREATE INDEX IF NOT EXISTS idx_smart_home_data_recorded_at ON smart_home_data(recorded_at);
CREATE INDEX IF NOT EXISTS idx_subscription_billing_user_id ON subscription_billing(user_id);

-- Create function to automatically assign free plan to new users
CREATE OR REPLACE FUNCTION assign_free_plan_to_new_user()
RETURNS TRIGGER AS $$
DECLARE
    free_plan_id UUID;
BEGIN
    -- Get the free plan ID
    SELECT id INTO free_plan_id FROM subscription_plans WHERE name = 'free' LIMIT 1;
    
    -- Insert a free subscription for the new user
    INSERT INTO user_subscriptions (user_id, plan_id, status)
    VALUES (NEW.id, free_plan_id, 'active');
    
    -- Initialize usage tracking for current month
    INSERT INTO user_usage (user_id, month_year)
    VALUES (NEW.id, TO_CHAR(NOW(), 'YYYY-MM'))
    ON CONFLICT (user_id, month_year) DO NOTHING;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically assign free plan to new users
DROP TRIGGER IF EXISTS trigger_assign_free_plan ON auth.users;
CREATE TRIGGER trigger_assign_free_plan
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION assign_free_plan_to_new_user();

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers to automatically update updated_at
CREATE TRIGGER update_subscription_plans_updated_at
    BEFORE UPDATE ON subscription_plans
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_subscriptions_updated_at
    BEFORE UPDATE ON user_subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_usage_updated_at
    BEFORE UPDATE ON user_usage
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create function to check usage limits
CREATE OR REPLACE FUNCTION check_usage_limit(
    p_user_id UUID,
    p_limit_type VARCHAR(50),
    p_increment INTEGER DEFAULT 1
)
RETURNS BOOLEAN AS $$
DECLARE
    current_usage INTEGER;
    max_limit INTEGER;
    current_plan_name VARCHAR(50);
BEGIN
    -- Get current subscription plan
    SELECT sp.name INTO current_plan_name
    FROM user_subscriptions us
    JOIN subscription_plans sp ON us.plan_id = sp.id
    WHERE us.user_id = p_user_id AND us.status = 'active'
    LIMIT 1;
    
    -- If no active subscription, default to free plan
    IF current_plan_name IS NULL THEN
        current_plan_name := 'free';
    END IF;
    
    -- Get the limit for this plan and limit type
    SELECT (sp.limits->>p_limit_type)::INTEGER INTO max_limit
    FROM subscription_plans sp
    WHERE sp.name = current_plan_name;
    
    -- -1 means unlimited
    IF max_limit = -1 THEN
        RETURN TRUE;
    END IF;
    
    -- Get current usage for this month
    SELECT 
        CASE p_limit_type
            WHEN 'max_flowers' THEN flowers_count
            WHEN 'max_scans_per_month' THEN scans_count
            WHEN 'max_chat_messages_per_month' THEN chat_messages_count
            ELSE 0
        END INTO current_usage
    FROM user_usage
    WHERE user_id = p_user_id AND month_year = TO_CHAR(NOW(), 'YYYY-MM');
    
    -- If no usage record exists, current_usage will be NULL, treat as 0
    IF current_usage IS NULL THEN
        current_usage := 0;
    END IF;
    
    -- Check if adding the increment would exceed the limit
    RETURN (current_usage + p_increment) <= max_limit;
END;
$$ LANGUAGE plpgsql;

-- Create function to increment usage
CREATE OR REPLACE FUNCTION increment_usage(
    p_user_id UUID,
    p_usage_type VARCHAR(50),
    p_increment INTEGER DEFAULT 1
)
RETURNS VOID AS $$
BEGIN
    INSERT INTO user_usage (user_id, month_year, flowers_count, scans_count, chat_messages_count)
    VALUES (
        p_user_id,
        TO_CHAR(NOW(), 'YYYY-MM'),
        CASE WHEN p_usage_type = 'flowers' THEN p_increment ELSE 0 END,
        CASE WHEN p_usage_type = 'scans' THEN p_increment ELSE 0 END,
        CASE WHEN p_usage_type = 'chat' THEN p_increment ELSE 0 END
    )
    ON CONFLICT (user_id, month_year)
    DO UPDATE SET
        flowers_count = user_usage.flowers_count + CASE WHEN p_usage_type = 'flowers' THEN p_increment ELSE 0 END,
        scans_count = user_usage.scans_count + CASE WHEN p_usage_type = 'scans' THEN p_increment ELSE 0 END,
        chat_messages_count = user_usage.chat_messages_count + CASE WHEN p_usage_type = 'chat' THEN p_increment ELSE 0 END,
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql;


