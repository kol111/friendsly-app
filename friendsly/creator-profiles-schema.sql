-- Creator Profiles System Database Schema
-- Run this in your Supabase SQL Editor

-- Create creator profiles table
CREATE TABLE creator_profiles (
  id BIGSERIAL PRIMARY KEY,
  creator_id UUID NOT NULL UNIQUE,
  display_name TEXT,
  description TEXT DEFAULT 'Hey there! I''m excited to connect with you.',
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add RLS policies
ALTER TABLE creator_profiles ENABLE ROW LEVEL SECURITY;

-- Allow public read access to profiles
CREATE POLICY "profiles_read_public" ON creator_profiles FOR SELECT USING (true);

-- Allow creators to manage their own profiles
CREATE POLICY "profiles_manage_own" ON creator_profiles FOR ALL USING (auth.uid() = creator_id);

-- Create indexes for better performance
CREATE INDEX idx_creator_profiles_creator_id ON creator_profiles(creator_id);

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_creator_profiles_updated_at 
    BEFORE UPDATE ON creator_profiles 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Comments for documentation
COMMENT ON TABLE creator_profiles IS 'Creator profile information including descriptions and avatars';
COMMENT ON COLUMN creator_profiles.creator_id IS 'UUID of the creator (matches auth.users.id)';
COMMENT ON COLUMN creator_profiles.display_name IS 'Public display name for the creator';
COMMENT ON COLUMN creator_profiles.description IS 'Creator bio/description shown on their profile';
COMMENT ON COLUMN creator_profiles.avatar_url IS 'URL to creator avatar image';
