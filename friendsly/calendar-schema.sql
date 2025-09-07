-- Calendar Booking System Database Schema
-- Run this in your Supabase SQL Editor

-- Create creator time slots table
CREATE TABLE creator_time_slots (
  id BIGSERIAL PRIMARY KEY,
  creator_id UUID NOT NULL,
  slot_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create booking requests table
CREATE TABLE booking_requests (
  id BIGSERIAL PRIMARY KEY,
  fan_id UUID NOT NULL,
  creator_id UUID NOT NULL,
  time_slot_id BIGINT REFERENCES creator_time_slots(id),
  request_message TEXT,
  status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected', 'completed'
  room_name TEXT,
  room_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  session_date TIMESTAMP WITH TIME ZONE -- When the session is scheduled
);

-- Add indexes for better performance
CREATE INDEX idx_time_slots_creator ON creator_time_slots(creator_id);
CREATE INDEX idx_time_slots_date ON creator_time_slots(slot_date);
CREATE INDEX idx_booking_requests_creator ON booking_requests(creator_id);
CREATE INDEX idx_booking_requests_fan ON booking_requests(fan_id);
CREATE INDEX idx_booking_requests_status ON booking_requests(status);

-- Add RLS policies for security
ALTER TABLE creator_time_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_requests ENABLE ROW LEVEL SECURITY;

-- Allow public read access to time slots (so fans can see availability)
CREATE POLICY "time_slots_read_public" ON creator_time_slots FOR SELECT USING (true);

-- Allow creators to manage their own time slots
CREATE POLICY "time_slots_manage_own" ON creator_time_slots FOR ALL USING (auth.uid() = creator_id);

-- Allow public read access to booking requests (for transparency)
CREATE POLICY "booking_requests_read_public" ON booking_requests FOR SELECT USING (true);

-- Allow fans to create booking requests
CREATE POLICY "booking_requests_create" ON booking_requests FOR INSERT WITH CHECK (auth.uid() = fan_id);

-- Allow creators to update booking requests for their slots
CREATE POLICY "booking_requests_update_creator" ON booking_requests FOR UPDATE USING (auth.uid() = creator_id);

-- Comments for documentation
COMMENT ON TABLE creator_time_slots IS 'Available time slots that creators set for 1:1 bookings';
COMMENT ON TABLE booking_requests IS 'Fan requests to book specific creator time slots';
COMMENT ON COLUMN booking_requests.status IS 'pending, approved, rejected, completed';
