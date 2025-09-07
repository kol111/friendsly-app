-- Add missing columns to queue table
-- Run this in your Supabase SQL Editor

-- Only add creator_id if it doesn't exist (skip if already exists)
-- ALTER TABLE queue ADD COLUMN creator_id TEXT; -- SKIP: Already exists

-- Add the new columns we need for Daily.co integration
ALTER TABLE queue ADD COLUMN IF NOT EXISTS room_name TEXT;
ALTER TABLE queue ADD COLUMN IF NOT EXISTS room_url TEXT;

-- Optional: Add an index for better performance
CREATE INDEX IF NOT EXISTS idx_queue_creator_id ON queue(creator_id);

-- You can also add comments to document the columns
COMMENT ON COLUMN queue.creator_id IS 'ID of the creator whose queue this entry belongs to';
COMMENT ON COLUMN queue.room_name IS 'Daily.co room name for this session';
COMMENT ON COLUMN queue.room_url IS 'Daily.co room URL for this session';
