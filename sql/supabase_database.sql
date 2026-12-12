-- ============================================================================
-- NAIL PARADISE BY DARBS — SUPABASE (POSTGRESQL) DATABASE SCHEMA
-- Compatible with Supabase SQL Editor
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

-- Admin & user profiles linked to Supabase auth.users
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL DEFAULT 'Administrator',
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('admin', 'staff', 'customer')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Services & Nail Art Add-ons
CREATE TABLE IF NOT EXISTS public.services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    duration_minutes INTEGER NOT NULL DEFAULT 120 CHECK (duration_minutes > 0),
    image_url TEXT,
    is_addon BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_services_category_active ON public.services (category, is_active, sort_order);

-- Gallery Categories (manageable by admin)
CREATE TABLE IF NOT EXISTS public.gallery_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Gallery Nail Design Samples
CREATE TABLE IF NOT EXISTS public.gallery (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID REFERENCES public.gallery_categories(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    image_url TEXT NOT NULL,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    is_visible BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_gallery_visible_featured ON public.gallery (is_visible, is_featured, category_id);

-- Promotions & Seasonal Offers
CREATE TABLE IF NOT EXISTS public.promotions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    original_price NUMERIC(10, 2) NOT NULL CHECK (original_price >= 0),
    discounted_price NUMERIC(10, 2) NOT NULL CHECK (discounted_price >= 0),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_promo_dates CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_promotions_active_dates ON public.promotions (is_active, start_date, end_date);

-- Singleton Business Settings
CREATE TABLE IF NOT EXISTS public.business_settings (
    id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    business_name TEXT NOT NULL DEFAULT 'Nail Paradise By Darbs',
    tagline TEXT NOT NULL DEFAULT 'Making Nails a Creative Art Design — Where Every Tip is a Unique Masterpiece',
    description TEXT NOT NULL DEFAULT 'Bespoke softgel extensions, gel polish, and luxury handcrafted nail art in Calapan City, Oriental Mindoro.',
    phone TEXT NOT NULL DEFAULT '09109666382',
    email TEXT NOT NULL DEFAULT 'darbieparaiso15@gmail.com',
    address TEXT NOT NULL DEFAULT 'Villa Arce, Brgy. Suqui, Calapan City, Oriental Mindoro, Philippines, 5200',
    facebook_url TEXT DEFAULT 'https://www.facebook.com/profile.php?id=61578896473885',
    instagram_url TEXT DEFAULT 'https://www.instagram.com/nailparadisebydarbs',
    logo_url TEXT DEFAULT 'assets/brand/logo.jpg',
    max_daily_bookings INTEGER NOT NULL DEFAULT 4 CHECK (max_daily_bookings > 0),
    max_late_minutes INTEGER NOT NULL DEFAULT 15 CHECK (max_late_minutes >= 0),
    late_fee NUMERIC(10, 2) NOT NULL DEFAULT 50.00 CHECK (late_fee >= 0),
    home_service_fee NUMERIC(10, 2) NOT NULL DEFAULT 100.00 CHECK (home_service_fee >= 0),
    booking_rules TEXT NOT NULL DEFAULT 'Maximum of 5 clients per day. 15-minute late grace period applies; exceeding 15 minutes incurs an additional ₱50.00 fee. Home service is available for an additional ₱100.00.',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Business Operating Hours & Daily Time Slots
CREATE TABLE IF NOT EXISTS public.business_hours (
    id INTEGER PRIMARY KEY,
    day_of_week INTEGER NOT NULL UNIQUE CHECK (day_of_week BETWEEN 0 AND 6),
    day_name TEXT NOT NULL,
    is_open BOOLEAN NOT NULL DEFAULT TRUE,
    open_time TIME NOT NULL DEFAULT '09:00',
    close_time TIME NOT NULL DEFAULT '18:00',
    time_slots JSONB NOT NULL DEFAULT '["09:00", "12:00", "15:00", "18:00"]'::JSONB
);

-- Blocked / Unavailable Dates
CREATE TABLE IF NOT EXISTS public.unavailable_dates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    unavailable_date DATE NOT NULL UNIQUE,
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Customer Bookings
CREATE TABLE IF NOT EXISTS public.bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_reference TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    contact_number TEXT NOT NULL,
    email TEXT,
    social_contact TEXT,
    service_id UUID REFERENCES public.services(id) ON DELETE SET NULL,
    addon_ids JSONB NOT NULL DEFAULT '[]'::JSONB,
    addon_summary TEXT,
    gallery_design_id UUID REFERENCES public.gallery(id) ON DELETE SET NULL,
    inspiration_image_url TEXT,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    service_type TEXT NOT NULL DEFAULT 'studio' CHECK (service_type IN ('studio', 'home_service')),
    home_address TEXT,
    base_price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (base_price >= 0),
    addons_price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (addons_price >= 0),
    home_service_fee NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (home_service_fee >= 0),
    total_price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (total_price >= 0),
    notes TEXT,
    admin_notes TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bookings_date_status ON public.bookings (appointment_date, status);
CREATE INDEX IF NOT EXISTS idx_bookings_reference ON public.bookings (booking_reference);

-- Prevent double-booking the same slot when status is pending or confirmed
CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_unique_active_slot
    ON public.bookings (appointment_date, appointment_time)
    WHERE status IN ('pending', 'confirmed');

-- Booking Status Audit History
CREATE TABLE IF NOT EXISTS public.booking_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
    old_status TEXT,
    new_status TEXT NOT NULL,
    changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_booking_history_booking_id ON public.booking_status_history (booking_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 2. HELPER FUNCTIONS & TRIGGERS
-- ----------------------------------------------------------------------------

-- Check if current authenticated user is an administrator
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND role = 'admin'
    );
$$;

-- Auto-update updated_at column
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_services_updated_at ON public.services;
CREATE TRIGGER trg_services_updated_at BEFORE UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_gallery_updated_at ON public.gallery;
CREATE TRIGGER trg_gallery_updated_at BEFORE UPDATE ON public.gallery FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_promotions_updated_at ON public.promotions;
CREATE TRIGGER trg_promotions_updated_at BEFORE UPDATE ON public.promotions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_business_settings_updated_at ON public.business_settings;
CREATE TRIGGER trg_business_settings_updated_at BEFORE UPDATE ON public.business_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_bookings_updated_at ON public.bookings;
CREATE TRIGGER trg_bookings_updated_at BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile when a new Supabase Auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, email, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
        NEW.email,
        'customer'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Automatically log booking status changes
CREATE OR REPLACE FUNCTION public.log_booking_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO public.booking_status_history (booking_id, old_status, new_status, changed_by, note)
        VALUES (NEW.id, NULL, NEW.status, auth.uid(), 'Booking submitted');
    ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO public.booking_status_history (booking_id, old_status, new_status, changed_by, note)
        VALUES (NEW.id, OLD.status, NEW.status, auth.uid(), NEW.admin_notes);
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_booking_status_history ON public.bookings;
CREATE TRIGGER trg_booking_status_history
    AFTER INSERT OR UPDATE ON public.bookings
    FOR EACH ROW EXECUTE FUNCTION public.log_booking_status_change();

-- ----------------------------------------------------------------------------
-- 3. PUBLIC BOOKING RPC FUNCTIONS (SECURE, ATOMIC, NO PRIVATE DATA LEAK)
-- ----------------------------------------------------------------------------

-- Get available time slots for a specific date
CREATE OR REPLACE FUNCTION public.get_available_slots(p_date DATE)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_dow INTEGER;
    v_hours RECORD;
    v_unavailable RECORD;
    v_max_daily INTEGER;
    v_booked_count INTEGER;
    v_slot TEXT;
    v_slot_time TIME;
    v_is_taken BOOLEAN;
    v_slots JSONB := '[]'::JSONB;
BEGIN
    IF p_date IS NULL THEN
        RETURN jsonb_build_object('is_open', FALSE, 'reason', 'Please select a valid date.', 'slots', '[]'::JSONB);
    END IF;

    IF p_date < CURRENT_DATE THEN
        RETURN jsonb_build_object('is_open', FALSE, 'reason', 'Past dates cannot be booked.', 'slots', '[]'::JSONB);
    END IF;

    SELECT reason INTO v_unavailable FROM public.unavailable_dates WHERE unavailable_date = p_date LIMIT 1;
    IF FOUND THEN
        RETURN jsonb_build_object(
            'is_open', FALSE,
            'reason', COALESCE(v_unavailable.reason, 'Salon is closed on this date.'),
            'slots', '[]'::JSONB
        );
    END IF;

    v_dow := EXTRACT(DOW FROM p_date)::INTEGER;
    SELECT * INTO v_hours FROM public.business_hours WHERE day_of_week = v_dow LIMIT 1;
    IF NOT FOUND OR NOT v_hours.is_open THEN
        RETURN jsonb_build_object('is_open', FALSE, 'reason', 'Closed on this day of the week.', 'slots', '[]'::JSONB);
    END IF;

    SELECT max_daily_bookings INTO v_max_daily FROM public.business_settings WHERE id = 1;
    v_max_daily := COALESCE(v_max_daily, 4);

    SELECT COUNT(*) INTO v_booked_count
    FROM public.bookings
    WHERE appointment_date = p_date
      AND status IN ('pending', 'confirmed');

    FOR v_slot IN SELECT jsonb_array_elements_text(v_hours.time_slots)
    LOOP
        v_slot_time := v_slot::TIME;

        SELECT EXISTS (
            SELECT 1 FROM public.bookings
            WHERE appointment_date = p_date
              AND appointment_time = v_slot_time
              AND status IN ('pending', 'confirmed')
        ) INTO v_is_taken;

        -- Also block past time slots if booking for today
        IF p_date = CURRENT_DATE AND v_slot_time <= LOCALTIME THEN
            v_is_taken := TRUE;
        END IF;

        v_slots := v_slots || jsonb_build_object(
            'time', to_char(v_slot_time, 'HH24:MI'),
            'label', to_char(v_slot_time, 'FMHH12:MI AM'),
            'available', (NOT v_is_taken) AND (v_booked_count < v_max_daily)
        );
    END LOOP;

    RETURN jsonb_build_object(
        'is_open', TRUE,
        'max_daily_bookings', v_max_daily,
        'booked_count', v_booked_count,
        'remaining_capacity', GREATEST(v_max_daily - v_booked_count, 0),
        'slots', v_slots
    );
END;
$$;

-- Create a new booking atomically with server-side validation & pricing
CREATE OR REPLACE FUNCTION public.create_booking(
    p_customer_name TEXT,
    p_contact_number TEXT,
    p_email TEXT DEFAULT NULL,
    p_social_contact TEXT DEFAULT NULL,
    p_service_id UUID DEFAULT NULL,
    p_addon_ids UUID[] DEFAULT ARRAY[]::UUID[],
    p_gallery_design_id UUID DEFAULT NULL,
    p_appointment_date DATE DEFAULT NULL,
    p_appointment_time TIME DEFAULT NULL,
    p_service_type TEXT DEFAULT 'studio',
    p_home_address TEXT DEFAULT NULL,
    p_notes TEXT DEFAULT NULL,
    p_inspiration_image_url TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_service_price NUMERIC(10,2) := 0;
    v_service_name TEXT := 'Custom Nail Design';
    v_settings RECORD;
    v_hours RECORD;
    v_dow INTEGER;
    v_booked_count INTEGER;
    v_addons_price NUMERIC(10,2) := 0;
    v_addon_summary TEXT := '';
    v_home_fee NUMERIC(10,2) := 0;
    v_total_price NUMERIC(10,2) := 0;
    v_ref TEXT;
    v_booking_id UUID;
BEGIN
    -- Basic input validation
    IF COALESCE(TRIM(p_customer_name), '') = '' THEN
        RAISE EXCEPTION 'Customer name is required.';
    END IF;
    IF COALESCE(TRIM(p_contact_number), '') = '' THEN
        RAISE EXCEPTION 'Contact number is required.';
    END IF;
    IF p_appointment_date IS NULL OR p_appointment_time IS NULL THEN
        RAISE EXCEPTION 'Appointment date and time are required.';
    END IF;
    IF p_appointment_date < CURRENT_DATE THEN
        RAISE EXCEPTION 'Cannot book a past date.';
    END IF;
    IF p_service_type NOT IN ('studio', 'home_service') THEN
        RAISE EXCEPTION 'Invalid service type.';
    END IF;
    IF p_service_type = 'home_service' AND COALESCE(TRIM(p_home_address), '') = '' THEN
        RAISE EXCEPTION 'Home address is required for home service bookings.';
    END IF;

    -- Fetch settings and optional service
    SELECT * INTO v_settings FROM public.business_settings WHERE id = 1;
    IF p_service_id IS NOT NULL THEN
        SELECT price, name INTO v_service_price, v_service_name
        FROM public.services WHERE id = p_service_id AND is_active = TRUE;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'Selected service is not available.';
        END IF;
    END IF;

    -- Check unavailable date
    IF EXISTS (SELECT 1 FROM public.unavailable_dates WHERE unavailable_date = p_appointment_date) THEN
        RAISE EXCEPTION 'The salon is unavailable on the selected date.';
    END IF;

    -- Check business hours & valid slot
    v_dow := EXTRACT(DOW FROM p_appointment_date)::INTEGER;
    SELECT * INTO v_hours FROM public.business_hours WHERE day_of_week = v_dow AND is_open = TRUE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'The salon is closed on this day.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM jsonb_array_elements_text(v_hours.time_slots) AS s(val)
        WHERE s.val::TIME = p_appointment_time
    ) THEN
        RAISE EXCEPTION 'The selected time slot is not valid.';
    END IF;

    -- Serialize concurrent bookings for the same date
    PERFORM pg_advisory_xact_lock(hashtext(p_appointment_date::TEXT));

    -- Check daily capacity (default max 5 clients per day)
    SELECT COUNT(*) INTO v_booked_count
    FROM public.bookings
    WHERE appointment_date = p_appointment_date
      AND status IN ('pending', 'confirmed');

    IF v_booked_count >= COALESCE(v_settings.max_daily_bookings, 4) THEN
        RAISE EXCEPTION 'Daily booking limit has been reached for this date.';
    END IF;

    -- Check specific slot availability
    IF EXISTS (
        SELECT 1 FROM public.bookings
        WHERE appointment_date = p_appointment_date
          AND appointment_time = p_appointment_time
          AND status IN ('pending', 'confirmed')
    ) THEN
        RAISE EXCEPTION 'This time slot has just been booked. Please select another time.';
    END IF;

    -- Calculate add-ons
    IF p_addon_ids IS NOT NULL AND array_length(p_addon_ids, 1) > 0 THEN
        SELECT
            COALESCE(SUM(price), 0),
            COALESCE(STRING_AGG(name || ' (₱' || TRIM(to_char(price, '999990.00')) || ')', ', '), '')
        INTO v_addons_price, v_addon_summary
        FROM public.services
        WHERE id = ANY(p_addon_ids) AND is_active = TRUE AND is_addon = TRUE;
    END IF;

    IF p_service_type = 'home_service' THEN
        v_home_fee := COALESCE(v_settings.home_service_fee, 100.00);
    END IF;

    v_total_price := v_service_price + v_addons_price + v_home_fee;

    -- Generate unique reference e.g. NPD-20261212-A7F3
    v_ref := 'NPD-' || to_char(p_appointment_date, 'YYYYMMDD') || '-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 4));

    INSERT INTO public.bookings (
        booking_reference, customer_name, contact_number, email, social_contact,
        service_id, addon_ids, addon_summary, gallery_design_id, inspiration_image_url,
        appointment_date, appointment_time, service_type, home_address,
        base_price, addons_price, home_service_fee, total_price, notes, status
    )
    VALUES (
        v_ref, TRIM(p_customer_name), TRIM(p_contact_number), NULLIF(TRIM(p_email), ''), NULLIF(TRIM(p_social_contact), ''),
        p_service_id, to_jsonb(COALESCE(p_addon_ids, ARRAY[]::UUID[])), NULLIF(v_addon_summary, ''), p_gallery_design_id, NULLIF(TRIM(p_inspiration_image_url), ''),
        p_appointment_date, p_appointment_time, p_service_type, NULLIF(TRIM(p_home_address), ''),
        v_service_price, v_addons_price, v_home_fee, v_total_price, NULLIF(TRIM(p_notes), ''), 'pending'
    )
    RETURNING id INTO v_booking_id;

    RETURN jsonb_build_object(
        'success', TRUE,
        'booking_id', v_booking_id,
        'booking_reference', v_ref,
        'status', 'pending',
        'service_name', v_service_name,
        'addon_summary', v_addon_summary,
        'appointment_date', p_appointment_date,
        'appointment_time', to_char(p_appointment_time, 'FMHH12:MI AM'),
        'service_type', p_service_type,
        'total_price', v_total_price
    );
END;
$$;

-- Secure booking status lookup requiring BOTH reference number and contact number
CREATE OR REPLACE FUNCTION public.check_booking_status(
    p_reference TEXT,
    p_contact_number TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_row RECORD;
BEGIN
    SELECT
        b.booking_reference,
        b.customer_name,
        b.appointment_date,
        to_char(b.appointment_time, 'FMHH12:MI AM') AS appointment_time_label,
        b.service_type,
        b.addon_summary,
        b.total_price,
        b.status,
        b.created_at,
        s.name AS service_name
    INTO v_row
    FROM public.bookings b
    LEFT JOIN public.services s ON s.id = b.service_id
    WHERE UPPER(TRIM(b.booking_reference)) = UPPER(TRIM(p_reference))
      AND REGEXP_REPLACE(b.contact_number, '[^0-9]', '', 'g') = REGEXP_REPLACE(p_contact_number, '[^0-9]', '', 'g')
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('found', FALSE, 'message', 'No booking matched that reference and contact number.');
    END IF;

    RETURN jsonb_build_object(
        'found', TRUE,
        'booking_reference', v_row.booking_reference,
        'customer_name', v_row.customer_name,
        'service_name', v_row.service_name,
        'addon_summary', v_row.addon_summary,
        'appointment_date', v_row.appointment_date,
        'appointment_time', v_row.appointment_time_label,
        'service_type', v_row.service_type,
        'total_price', v_row.total_price,
        'status', v_row.status,
        'created_at', v_row.created_at
    );
END;
$$;

-- Grant execute on public RPC functions to anon & authenticated roles
GRANT EXECUTE ON FUNCTION public.get_available_slots(DATE) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_booking(TEXT, TEXT, TEXT, TEXT, UUID, UUID[], UUID, DATE, TIME, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_booking_status(TEXT, TEXT) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unavailable_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_status_history ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Users can view own profile or admin" ON public.profiles
    FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "Admin can manage all profiles" ON public.profiles
    FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Services
CREATE POLICY "Public can view active services" ON public.services
    FOR SELECT USING (is_active = TRUE OR public.is_admin());
CREATE POLICY "Admin can manage services" ON public.services
    FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Gallery Categories
CREATE POLICY "Public can view active gallery categories" ON public.gallery_categories
    FOR SELECT USING (is_active = TRUE OR public.is_admin());
CREATE POLICY "Admin can manage gallery categories" ON public.gallery_categories
    FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Gallery
CREATE POLICY "Public can view visible gallery items" ON public.gallery
    FOR SELECT USING (is_visible = TRUE OR public.is_admin());
CREATE POLICY "Admin can manage gallery" ON public.gallery
    FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Promotions
CREATE POLICY "Public can view active current promotions" ON public.promotions
    FOR SELECT USING ((is_active = TRUE AND CURRENT_DATE BETWEEN start_date AND end_date) OR public.is_admin());
CREATE POLICY "Admin can manage promotions" ON public.promotions
    FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Business Settings
CREATE POLICY "Public can view business settings" ON public.business_settings
    FOR SELECT USING (TRUE);
CREATE POLICY "Admin can update business settings" ON public.business_settings
    FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Business Hours
CREATE POLICY "Public can view business hours" ON public.business_hours
    FOR SELECT USING (TRUE);
CREATE POLICY "Admin can manage business hours" ON public.business_hours
    FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Unavailable Dates
CREATE POLICY "Public can view unavailable dates" ON public.unavailable_dates
    FOR SELECT USING (TRUE);
CREATE POLICY "Admin can manage unavailable dates" ON public.unavailable_dates
    FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Bookings (Strictly Admin-only direct access; public uses RPCs)
CREATE POLICY "Admin can manage all bookings" ON public.bookings
    FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Booking Status History (Strictly Admin-only)
CREATE POLICY "Admin can view and manage booking history" ON public.booking_status_history
    FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 5. SUPABASE STORAGE BUCKET & POLICIES
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public)
VALUES ('salon-media', 'salon-media', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public can view salon media" ON storage.objects
    FOR SELECT USING (bucket_id = 'salon-media');

CREATE POLICY "Public can upload inspiration images" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'salon-media' AND (storage.foldername(name))[1] = 'inspirations');

CREATE POLICY "Admin can upload salon media" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'salon-media' AND public.is_admin());

CREATE POLICY "Admin can update salon media" ON storage.objects
    FOR UPDATE USING (bucket_id = 'salon-media' AND public.is_admin());

CREATE POLICY "Admin can delete salon media" ON storage.objects
    FOR DELETE USING (bucket_id = 'salon-media' AND public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. INITIAL SEED DATA (FROM OFFICIAL PRICE LIST & BUSINESS INFO)
-- ----------------------------------------------------------------------------

-- Singleton Business Settings
INSERT INTO public.business_settings (
    id, business_name, tagline, description, phone, email, address,
    facebook_url, instagram_url, logo_url, max_daily_bookings,
    max_late_minutes, late_fee, home_service_fee, booking_rules
)
VALUES (
    1,
    'Nail Paradise By Darbs',
    'Making Nails a Creative Art Design — Where Every Tip is a Unique Masterpiece',
    'Bespoke softgel extensions, gel polish, and luxury handcrafted nail art in Calapan City, Oriental Mindoro.',
    '09109666382',
    'darbieparaiso15@gmail.com',
    'Villa Arce, Brgy. Suqui, Calapan City, Oriental Mindoro, Philippines, 5200',
    'https://www.facebook.com/profile.php?id=61578896473885',
    'https://www.instagram.com/nailparadisebydarbs',
    'assets/brand/logo.jpg',
    4,
    15,
    50.00,
    100.00,
    'Maximum of 5 clients per day across scheduled slots (9:00 AM, 12:00 PM, 3:00 PM, 6:00 PM). 15-minute grace period applies; exceeding 15 minutes incurs an additional ₱50.00 late fee. Home service is available for an additional ₱100.00.'
)
ON CONFLICT (id) DO NOTHING;

-- Business Hours (0=Sunday .. 6=Saturday)
INSERT INTO public.business_hours (id, day_of_week, day_name, is_open, open_time, close_time, time_slots)
VALUES
    (1, 0, 'Sunday',    TRUE, '09:00', '18:00', '["09:00", "12:00", "15:00", "18:00"]'::JSONB),
    (2, 1, 'Monday',    TRUE, '09:00', '18:00', '["09:00", "12:00", "15:00", "18:00"]'::JSONB),
    (3, 2, 'Tuesday',   TRUE, '09:00', '18:00', '["09:00", "12:00", "15:00", "18:00"]'::JSONB),
    (4, 3, 'Wednesday', TRUE, '09:00', '18:00', '["09:00", "12:00", "15:00", "18:00"]'::JSONB),
    (5, 4, 'Thursday',  TRUE, '09:00', '18:00', '["09:00", "12:00", "15:00", "18:00"]'::JSONB),
    (6, 5, 'Friday',    TRUE, '09:00', '18:00', '["09:00", "12:00", "15:00", "18:00"]'::JSONB),
    (7, 6, 'Saturday',  TRUE, '09:00', '18:00', '["09:00", "12:00", "15:00", "18:00"]'::JSONB)
ON CONFLICT (day_of_week) DO NOTHING;

-- Services: Softgel Extension, Gel Polish, Nail Arts (Add-ons), Removal
INSERT INTO public.services (name, category, description, price, duration_minutes, is_addon, is_active, sort_order)
VALUES
    -- Softgel Extension
    ('Softgel Extension — Short',      'Softgel Extension', 'Lightweight, natural-feeling softgel extensions in a chic short length.', 400.00, 120, FALSE, TRUE, 1),
    ('Softgel Extension — Medium',     'Softgel Extension', 'Balanced medium-length softgel extensions ideal for everyday elegance.', 450.00, 135, FALSE, TRUE, 2),
    ('Softgel Extension — Long',       'Softgel Extension', 'Statement long softgel extensions with durable builder structure.', 500.00, 150, FALSE, TRUE, 3),
    ('Softgel Extension — Extra Long', 'Softgel Extension', 'Editorial extra-long softgel extensions for bold luxury nail art.', 550.00, 180, FALSE, TRUE, 4),

    -- Gel Polish
    ('Gel Polish — Short',             'Gel Polish', 'High-gloss, chip-resistant gel polish manicure on short natural nails.', 280.00, 90, FALSE, TRUE, 5),
    ('Gel Polish — Medium',            'Gel Polish', 'Long-wearing UV/LED gel polish tailored for medium-length nails.', 320.00, 90, FALSE, TRUE, 6),
    ('Gel Polish — Long',              'Gel Polish', 'Lustrous gel polish finish with cuticle care on long natural nails.', 350.00, 105, FALSE, TRUE, 7),
    ('Gel Polish — Extra Long',        'Gel Polish', 'Full-coverage glossy gel polish for extra-long natural nails.', 380.00, 120, FALSE, TRUE, 8),

    -- Nail Arts (Add-ons)
    ('French Tips',                    'Nail Arts', 'Classic or modern micro French tip detailing.', 20.00, 15, TRUE, TRUE, 9),
    ('3D Arts',                        'Nail Arts', 'Sculpted 3D florals, bows, swirls, and textured gel accents.', 20.00, 20, TRUE, TRUE, 10),
    ('Chrome',                         'Nail Arts', 'Mirror-finish metallic or pearl chrome powder overlay.', 20.00, 15, TRUE, TRUE, 11),
    ('Ombre',                          'Nail Arts', 'Seamless airbrushed or sponged gradient color blend.', 15.00, 15, TRUE, TRUE, 12),
    ('Cat Eye',                        'Nail Arts', 'Magnetic velvet & shimmering cat-eye gel effect.', 15.00, 15, TRUE, TRUE, 13),
    ('Charms',                         'Nail Arts', 'Curated pearls, rhinestones, and metallic nail charms.', 15.00, 10, TRUE, TRUE, 14),
    ('Line Art',                       'Nail Arts', 'Fine hand-painted geometric, swirl, or minimalist line work.', 15.00, 15, TRUE, TRUE, 15),
    ('Marble',                         'Nail Arts', 'Translucent quartz & luxury marble veining.', 15.00, 15, TRUE, TRUE, 16),
    ('Blooming',                       'Nail Arts', 'Watercolor tortoiseshell & blooming gel ink florals.', 15.00, 15, TRUE, TRUE, 17),

    -- Removal
    ('Removal — Foreign Work',         'Removal', 'Safe soak-off removal for extensions or gel done by another studio.', 150.00, 45, FALSE, TRUE, 18),
    ('Removal — My Work',              'Removal', 'Gentle soak-off removal for sets originally done by Nail Paradise By Darbs.', 100.00, 30, FALSE, TRUE, 19)
ON CONFLICT DO NOTHING;

-- Gallery Categories
INSERT INTO public.gallery_categories (name, slug, sort_order, is_active)
VALUES
    ('French Tips', 'french-tips', 1, TRUE),
    ('Luxury & 3D Nails', 'luxury-3d', 2, TRUE),
    ('Chrome & Cat Eye', 'chrome-cat-eye', 3, TRUE),
    ('Blooming & Tortoiseshell', 'blooming-tortoiseshell', 4, TRUE),
    ('Playful & Seasonal', 'playful-seasonal', 5, TRUE),
    ('Softgel Extensions', 'softgel-extensions', 6, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- Gallery Items (Using your 10 uploaded client nail photos)
INSERT INTO public.gallery (category_id, title, description, image_url, is_featured, is_visible)
SELECT c.id, v.title, v.description, v.image_url, v.is_featured, TRUE
FROM (VALUES
    ('playful-seasonal', 'Playful Polka & Starburst Mix', 'Vibrant pink, cherry red, and butter-yellow nail art with hand-painted polka dots and stars.', 'assets/gallery/design-01-playful-polka-stars.jpg', TRUE),
    ('luxury-3d', 'Rose Chrome 3D Swirl', 'Metallic rose-pink 3D sculpted swirls paired with iridescent aura & crystal accents.', 'assets/gallery/design-02-rose-chrome-swirl.jpg', TRUE),
    ('french-tips', 'Burgundy Polka French Tips', 'Deep wine-red glossy nails paired with delicate white polka dot French tips.', 'assets/gallery/design-03-burgundy-polka-french.jpg', TRUE),
    ('french-tips', 'Butter & Mocha Gold French', 'Creamy butter yellow and espresso brown French tips finished with gold chrome lines.', 'assets/gallery/design-04-butter-mocha-french.jpg', FALSE),
    ('chrome-cat-eye', 'Silver Celestial Chrome', 'Liquid silver chrome flames, 3D starbursts, and micro-rhinestone accents.', 'assets/gallery/design-05-silver-celestial-chrome.jpg', TRUE),
    ('luxury-3d', 'Royal Sapphire & Pearl 3D', 'Cobalt blue glossy set accented with sculpted silver frames and luminous pearls.', 'assets/gallery/design-06-royal-blue-pearl-3d.jpg', TRUE),
    ('blooming-tortoiseshell', 'Espresso Tortoiseshell & 3D Flora', 'Rich tortoiseshell blooming gel paired with sculpted 3D white blossoms and gold beads.', 'assets/gallery/design-07-espresso-tortoiseshell-flora.jpg', TRUE),
    ('chrome-cat-eye', 'Blush Aura & Silver Bows', 'Soft pink-white aura ombre with metallic silver 3D bows, hearts, and gem centers.', 'assets/gallery/design-08-blush-aura-bow-chrome.jpg', FALSE),
    ('chrome-cat-eye', 'Velvet Cat Eye & Gold Tips', 'Deep plum magnetic cat-eye shimmer framed with textured molten gold French tips.', 'assets/gallery/design-09-velvet-cateye-gold-tips.jpg', TRUE),
    ('blooming-tortoiseshell', 'Chocolate Bloom & Tortie French', 'Warm mocha blooming florals paired with classic tortoiseshell and gold charm French tips.', 'assets/gallery/design-10-chocolate-bloom-french.jpg', FALSE)
) AS v(slug, title, description, image_url, is_featured)
JOIN public.gallery_categories c ON c.slug = v.slug
WHERE NOT EXISTS (SELECT 1 FROM public.gallery g WHERE g.image_url = v.image_url);

-- Sample Active Promotions
INSERT INTO public.promotions (title, description, image_url, original_price, discounted_price, start_date, end_date, is_active)
SELECT * FROM (VALUES
    (
        'Softgel Glam Duo (Medium + 2 Nail Arts)',
        'Treat yourself to Medium Softgel Extensions paired with any two nail art accents (Chrome, Cat Eye, or French Tips).',
        'assets/gallery/design-02-rose-chrome-swirl.jpg',
        490.00,
        430.00,
        CURRENT_DATE,
        (CURRENT_DATE + INTERVAL '45 days')::DATE,
        TRUE
    ),
    (
        'Classic Gel Polish Refresh',
        'Short or Medium Gel Polish with complimentary Line Art or Ombre accent on two feature nails.',
        'assets/gallery/design-03-burgundy-polka-french.jpg',
        350.00,
        299.00,
        CURRENT_DATE,
        (CURRENT_DATE + INTERVAL '30 days')::DATE,
        TRUE
    )
) AS p(title, description, image_url, original_price, discounted_price, start_date, end_date, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.promotions);
