-- Test if calendar tables exist and work
SELECT 'Tables exist!' as status;

-- Check if tables have data
SELECT COUNT(*) as time_slots_count FROM creator_time_slots;
SELECT COUNT(*) as booking_requests_count FROM booking_requests;

-- Show any existing time slots
SELECT * FROM creator_time_slots ORDER BY created_at DESC LIMIT 5;
