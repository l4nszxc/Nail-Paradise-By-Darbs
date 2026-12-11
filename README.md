# Nail Paradise By Darbs — Website, Online Booking & Admin Dashboard

A complete, responsive nail salon website, real-time online appointment booking system, and secure admin dashboard built with **HTML5, CSS3, Bootstrap 5, Vanilla JavaScript, Supabase (PostgreSQL + Auth + Storage)**, and **Vercel**.

---

## Business Details & Booking Rules Included
- **Business Name:** Nail Paradise By Darbs
- **Tagline:** *Making Nails a Creative Art Design — Where Every Tip is a Unique Masterpiece*
- **Contact:** `09109666382` · `darbieparaiso15@gmail.com`
- **Address:** Villa Arce, Brgy. Suqui, Calapan City, Oriental Mindoro, Philippines, 5200
- **Schedule:** `9:00 AM`, `12:00 PM`, `3:00 PM`, `6:00 PM` (Database-enforced **5 clients/day** maximum)
- **Late Policy:** 15-minute grace period; exceeding 15 minutes incurs **+₱50.00**
- **Home Service:** Available for **+₱100.00**

---

## 1. Supabase Setup Guide

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard.
3. Copy the entire contents of `sql/supabase_database.sql` and run it. This creates:
   - All 10 tables (`profiles`, `services`, `gallery_categories`, `gallery`, `promotions`, `business_settings`, `business_hours`, `unavailable_dates`, `bookings`, `booking_status_history`)
   - Row Level Security (RLS) policies protecting private booking data
   - Atomic booking RPC functions (`get_available_slots`, `create_booking`, `check_booking_status`)
   - The `salon-media` Storage bucket and access policies
   - Official service pricing, gallery designs, business hours, and contact info
4. Go to **Project Settings → API** and copy your **Project URL** and **anon / publishable key**.
5. Paste them into `js/config.js`:
   ```js
   SUPABASE_URL: 'https://your-project-id.supabase.co',
   SUPABASE_ANON_KEY: 'your-anon-key',
   ```
   > **Security:** Never put your `service_role` key in any frontend file.

---

## 2. Admin Account Creation

1. In Supabase Dashboard, go to **Authentication → Users → Add User**.
2. Enter the owner's email and a strong password, and check **Auto Confirm User**.
3. Open **SQL Editor** and promote that user to `admin`:
   ```sql
   UPDATE public.profiles
   SET role = 'admin', full_name = 'Darbs (Owner)'
   WHERE email = 'darbieparaiso15@gmail.com';
   ```
4. Sign in at `/admin/login.html`.

---

## 3. Local MySQL Testing (Laragon + phpMyAdmin)

1. Start **Laragon** and open **phpMyAdmin**.
2. Click **Import**, select `sql/laragon_mysql_database.sql`, and click **Go**.
3. This creates the `nail_paradise_by_darbs` MySQL/MariaDB database with equivalent tables, indexes, and seed data.

---

## 4. Vercel Deployment

1. Push this project folder to a **GitHub** repository.
2. Go to [vercel.com](https://vercel.com), click **Add New → Project**, and import your repository.
3. Leave **Framework Preset** as `Other` (static HTML/CSS/JS) and **Output Directory** as `.`.
4. `vercel.json` automatically handles clean URLs (`/about`, `/gallery`, `/promotions`, `/booking`, `/admin/login`, etc.) and asset caching.
5. Click **Deploy**.

---

## 5. Testing Checklist

- [ ] **Public Navigation:** Home, About, Gallery, Promotions, and Book Now load without 404s on desktop and mobile.
- [ ] **Gallery & Lightbox:** Category filters work and clicking any nail design opens the lightbox with a direct *Book This Design* link.
- [ ] **Promotions:** Only active promotions within `start_date`–`end_date` appear.
- [ ] **Booking Flow:** Selecting a date fetches live slot availability (`9:00 AM`, `12:00 PM`, `3:00 PM`, `6:00 PM`), enforces the 5/day limit, calculates add-ons + Home Service (+₱100), and returns a `NPD-YYYYMMDD-XXXX` reference.
- [ ] **Double-Booking Prevention:** Attempting to book an already-taken slot is blocked at the database level.
- [ ] **Status Checker:** Entering both booking reference and contact number displays the booking status; mismatched details are rejected.
- [ ] **Admin Security:** Visiting `/admin/index.html` while logged out redirects to `/admin/login.html`. Non-admin users are blocked.
- [ ] **Admin CRUD:** Confirm/Reject/Complete bookings, add/edit services, upload gallery/promo images to Supabase Storage, and update business settings.
