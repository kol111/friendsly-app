# Calendar Setup Instructions

## Step 1: Run Database Schema
1. Open your **Supabase Dashboard**
2. Go to **SQL Editor**
3. Copy and paste the entire contents of `calendar-schema.sql`
4. Click **Run**

## Step 2: Test the System
1. **As Creator:**
   - Click "📅 Manage Calendar"
   - Add a time slot (date, start time, end time)
   - Click "👀 Preview My Profile" to see how it looks

2. **As Fan:**
   - Click "Explore Creators"
   - You should see creator profiles with:
     - 🔴 "Join Live Queue" (if creator is live)
     - 📅 Available time slots with "Book" buttons (if not live)

## That's it!
The calendar booking system will work once you run the SQL schema.
