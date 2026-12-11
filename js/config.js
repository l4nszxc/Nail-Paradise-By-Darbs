/**
 * Nail Paradise By Darbs — Environment & Supabase Configuration
 * Replace SUPABASE_URL and SUPABASE_ANON_KEY with your project's public values
 * from Supabase Dashboard -> Project Settings -> API.
 * NEVER place your service_role / secret key in frontend files.
 */
window.NP_CONFIG = {
  SUPABASE_URL: window.__ENV__?.SUPABASE_URL || 'https://ellujtntxhjqmeewgujn.supabase.co',
  SUPABASE_ANON_KEY: window.__ENV__?.SUPABASE_ANON_KEY || 'sb_publishable_dRbGY1_xo24Ybsh5bqVxUA_m1x2fkew',
  STORAGE_BUCKET: 'salon-media',
  BUSINESS_DEFAULTS: {
    business_name: 'Nail Paradise By Darbs',
    tagline: 'Making Nails a Creative Art Design — Where Every Tip is a Unique Masterpiece',
    phone: '09109666382',
    email: 'darbieparaiso15@gmail.com',
    address: 'Villa Arce, Brgy. Suqui, Calapan City, Oriental Mindoro, Philippines, 5200',
    facebook_url: 'https://www.facebook.com/profile.php?id=61578896473885',
    instagram_url: 'https://www.instagram.com/nailparadisebydarbs',
    max_daily_bookings: 5,
    max_late_minutes: 15,
    late_fee: 50,
    home_service_fee: 100
  }
};
