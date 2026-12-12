-- ============================================================================
-- NAIL PARADISE BY DARBS — LARAGON / PHPMYADMIN (MYSQL / MARIADB) SCHEMA
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `nail_paradise_by_darbs`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `nail_paradise_by_darbs`;

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `profiles` (
    `id` CHAR(36) NOT NULL,
    `full_name` VARCHAR(150) NOT NULL DEFAULT 'Administrator',
    `email` VARCHAR(190) NOT NULL,
    `password_hash` VARCHAR(255) NULL,
    `role` ENUM('admin', 'staff', 'customer') NOT NULL DEFAULT 'customer',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_profiles_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `services` (
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `category` VARCHAR(80) NOT NULL,
    `description` TEXT NULL,
    `price` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `duration_minutes` INT NOT NULL DEFAULT 120,
    `image_url` VARCHAR(500) NULL,
    `is_addon` TINYINT(1) NOT NULL DEFAULT 0,
    `is_active` TINYINT(1) NOT NULL DEFAULT 1,
    `sort_order` INT NOT NULL DEFAULT 0,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_services_category_active` (`category`, `is_active`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `gallery_categories` (
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `slug` VARCHAR(100) NOT NULL,
    `sort_order` INT NOT NULL DEFAULT 0,
    `is_active` TINYINT(1) NOT NULL DEFAULT 1,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_gallery_categories_name` (`name`),
    UNIQUE KEY `uk_gallery_categories_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `gallery` (
    `id` CHAR(36) NOT NULL,
    `category_id` CHAR(36) NULL,
    `title` VARCHAR(150) NOT NULL,
    `description` TEXT NULL,
    `image_url` VARCHAR(500) NOT NULL,
    `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
    `is_visible` TINYINT(1) NOT NULL DEFAULT 1,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_gallery_visible_featured` (`is_visible`, `is_featured`, `category_id`),
    CONSTRAINT `fk_gallery_category` FOREIGN KEY (`category_id`) REFERENCES `gallery_categories` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `promotions` (
    `id` CHAR(36) NOT NULL,
    `title` VARCHAR(150) NOT NULL,
    `description` TEXT NULL,
    `image_url` VARCHAR(500) NULL,
    `original_price` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `discounted_price` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `start_date` DATE NOT NULL,
    `end_date` DATE NOT NULL,
    `is_active` TINYINT(1) NOT NULL DEFAULT 1,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_promotions_active_dates` (`is_active`, `start_date`, `end_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `business_settings` (
    `id` TINYINT NOT NULL DEFAULT 1,
    `business_name` VARCHAR(150) NOT NULL DEFAULT 'Nail Paradise By Darbs',
    `tagline` VARCHAR(255) NOT NULL DEFAULT 'Making Nails a Creative Art Design — Where Every Tip is a Unique Masterpiece',
    `description` TEXT NOT NULL,
    `phone` VARCHAR(40) NOT NULL DEFAULT '09109666382',
    `email` VARCHAR(190) NOT NULL DEFAULT 'darbieparaiso15@gmail.com',
    `address` VARCHAR(255) NOT NULL,
    `facebook_url` VARCHAR(255) NULL,
    `instagram_url` VARCHAR(255) NULL,
    `logo_url` VARCHAR(500) NULL,
    `max_daily_bookings` INT NOT NULL DEFAULT 5,
    `max_late_minutes` INT NOT NULL DEFAULT 15,
    `late_fee` DECIMAL(10, 2) NOT NULL DEFAULT 50.00,
    `home_service_fee` DECIMAL(10, 2) NOT NULL DEFAULT 100.00,
    `booking_rules` TEXT NOT NULL,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `business_hours` (
    `id` TINYINT NOT NULL,
    `day_of_week` TINYINT NOT NULL,
    `day_name` VARCHAR(20) NOT NULL,
    `is_open` TINYINT(1) NOT NULL DEFAULT 1,
    `open_time` TIME NOT NULL DEFAULT '09:00:00',
    `close_time` TIME NOT NULL DEFAULT '18:00:00',
    `time_slots` JSON NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_business_hours_dow` (`day_of_week`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `unavailable_dates` (
    `id` CHAR(36) NOT NULL,
    `unavailable_date` DATE NOT NULL,
    `reason` VARCHAR(255) NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_unavailable_date` (`unavailable_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `bookings` (
    `id` CHAR(36) NOT NULL,
    `booking_reference` VARCHAR(40) NOT NULL,
    `customer_name` VARCHAR(150) NOT NULL,
    `contact_number` VARCHAR(40) NOT NULL,
    `email` VARCHAR(190) NULL,
    `social_contact` VARCHAR(190) NULL,
    `service_id` CHAR(36) NOT NULL,
    `addon_ids` JSON NULL,
    `addon_summary` TEXT NULL,
    `gallery_design_id` CHAR(36) NULL,
    `inspiration_image_url` VARCHAR(500) NULL,
    `appointment_date` DATE NOT NULL,
    `appointment_time` TIME NOT NULL,
    `service_type` ENUM('studio', 'home_service') NOT NULL DEFAULT 'studio',
    `home_address` VARCHAR(255) NULL,
    `base_price` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `addons_price` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `home_service_fee` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `total_price` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `notes` TEXT NULL,
    `admin_notes` TEXT NULL,
    `status` ENUM('pending', 'confirmed', 'completed', 'cancelled', 'rejected') NOT NULL DEFAULT 'pending',
    -- Generated column to enforce unique active slot in MySQL/MariaDB
    `active_slot_guard` VARCHAR(40) GENERATED ALWAYS AS (
        CASE WHEN `status` IN ('pending', 'confirmed')
             THEN CONCAT(`appointment_date`, '_', `appointment_time`)
             ELSE NULL
        END
    ) STORED,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_bookings_reference` (`booking_reference`),
    UNIQUE KEY `uk_bookings_active_slot` (`active_slot_guard`),
    KEY `idx_bookings_date_status` (`appointment_date`, `status`),
    CONSTRAINT `fk_bookings_service` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE RESTRICT,
    CONSTRAINT `fk_bookings_gallery` FOREIGN KEY (`gallery_design_id`) REFERENCES `gallery` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `booking_status_history` (
    `id` CHAR(36) NOT NULL,
    `booking_id` CHAR(36) NOT NULL,
    `old_status` VARCHAR(30) NULL,
    `new_status` VARCHAR(30) NOT NULL,
    `changed_by` CHAR(36) NULL,
    `note` TEXT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_booking_history_booking` (`booking_id`, `created_at`),
    CONSTRAINT `fk_history_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. SEED DATA
-- ----------------------------------------------------------------------------

INSERT IGNORE INTO `business_settings` (
    `id`, `business_name`, `tagline`, `description`, `phone`, `email`, `address`,
    `facebook_url`, `instagram_url`, `logo_url`, `max_daily_bookings`,
    `max_late_minutes`, `late_fee`, `home_service_fee`, `booking_rules`
) VALUES (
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
    5,
    15,
    50.00,
    100.00,
    'Maximum of 5 clients per day across scheduled slots (9:00 AM, 12:00 PM, 3:00 PM, 6:00 PM). 15-minute grace period applies; exceeding 15 minutes incurs an additional ₱50.00 late fee. Home service is available for an additional ₱100.00.'
);

INSERT IGNORE INTO `business_hours` (`id`, `day_of_week`, `day_name`, `is_open`, `open_time`, `close_time`, `time_slots`) VALUES
(1, 0, 'Sunday',    1, '09:00:00', '18:00:00', '["09:00", "12:00", "15:00", "18:00"]'),
(2, 1, 'Monday',    1, '09:00:00', '18:00:00', '["09:00", "12:00", "15:00", "18:00"]'),
(3, 2, 'Tuesday',   1, '09:00:00', '18:00:00', '["09:00", "12:00", "15:00", "18:00"]'),
(4, 3, 'Wednesday', 1, '09:00:00', '18:00:00', '["09:00", "12:00", "15:00", "18:00"]'),
(5, 4, 'Thursday',  1, '09:00:00', '18:00:00', '["09:00", "12:00", "15:00", "18:00"]'),
(6, 5, 'Friday',    1, '09:00:00', '18:00:00', '["09:00", "12:00", "15:00", "18:00"]'),
(7, 6, 'Saturday',  1, '09:00:00', '18:00:00', '["09:00", "12:00", "15:00", "18:00"]');

INSERT IGNORE INTO `services` (`id`, `name`, `category`, `description`, `price`, `duration_minutes`, `is_addon`, `is_active`, `sort_order`) VALUES
(UUID(), 'Softgel Extension — Short',      'Softgel Extension', 'Lightweight, natural-feeling softgel extensions in a chic short length.', 400.00, 120, 0, 1, 1),
(UUID(), 'Softgel Extension — Medium',     'Softgel Extension', 'Balanced medium-length softgel extensions ideal for everyday elegance.', 450.00, 135, 0, 1, 2),
(UUID(), 'Softgel Extension — Long',       'Softgel Extension', 'Statement long softgel extensions with durable builder structure.', 500.00, 150, 0, 1, 3),
(UUID(), 'Softgel Extension — Extra Long', 'Softgel Extension', 'Editorial extra-long softgel extensions for bold luxury nail art.', 550.00, 180, 0, 1, 4),
(UUID(), 'Gel Polish — Short',             'Gel Polish', 'High-gloss, chip-resistant gel polish manicure on short natural nails.', 280.00, 90, 0, 1, 5),
(UUID(), 'Gel Polish — Medium',            'Gel Polish', 'Long-wearing UV/LED gel polish tailored for medium-length nails.', 320.00, 90, 0, 1, 6),
(UUID(), 'Gel Polish — Long',              'Gel Polish', 'Lustrous gel polish finish with cuticle care on long natural nails.', 350.00, 105, 0, 1, 7),
(UUID(), 'Gel Polish — Extra Long',        'Gel Polish', 'Full-coverage glossy gel polish for extra-long natural nails.', 380.00, 120, 0, 1, 8),
(UUID(), 'French Tips',                    'Nail Arts', 'Classic or modern micro French tip detailing.', 20.00, 15, 1, 1, 9),
(UUID(), '3D Arts',                        'Nail Arts', 'Sculpted 3D florals, bows, swirls, and textured gel accents.', 20.00, 20, 1, 1, 10),
(UUID(), 'Chrome',                         'Nail Arts', 'Mirror-finish metallic or pearl chrome powder overlay.', 20.00, 15, 1, 1, 11),
(UUID(), 'Ombre',                          'Nail Arts', 'Seamless airbrushed or sponged gradient color blend.', 15.00, 15, 1, 1, 12),
(UUID(), 'Cat Eye',                        'Nail Arts', 'Magnetic velvet & shimmering cat-eye gel effect.', 15.00, 15, 1, 1, 13),
(UUID(), 'Charms',                         'Nail Arts', 'Curated pearls, rhinestones, and metallic nail charms.', 15.00, 10, 1, 1, 14),
(UUID(), 'Line Art',                       'Nail Arts', 'Fine hand-painted geometric, swirl, or minimalist line work.', 15.00, 15, 1, 1, 15),
(UUID(), 'Marble',                         'Nail Arts', 'Translucent quartz & luxury marble veining.', 15.00, 15, 1, 1, 16),
(UUID(), 'Blooming',                       'Nail Arts', 'Watercolor tortoiseshell & blooming gel ink florals.', 15.00, 15, 1, 1, 17),
(UUID(), 'Removal — Foreign Work',         'Removal', 'Safe soak-off removal for extensions or gel done by another studio.', 150.00, 45, 0, 1, 18),
(UUID(), 'Removal — My Work',              'Removal', 'Gentle soak-off removal for sets originally done by Nail Paradise By Darbs.', 100.00, 30, 0, 1, 19);

INSERT IGNORE INTO `gallery_categories` (`id`, `name`, `slug`, `sort_order`, `is_active`) VALUES
('11111111-1111-1111-1111-111111111101', 'French Tips', 'french-tips', 1, 1),
('11111111-1111-1111-1111-111111111102', 'Luxury & 3D Nails', 'luxury-3d', 2, 1),
('11111111-1111-1111-1111-111111111103', 'Chrome & Cat Eye', 'chrome-cat-eye', 3, 1),
('11111111-1111-1111-1111-111111111104', 'Blooming & Tortoiseshell', 'blooming-tortoiseshell', 4, 1),
('11111111-1111-1111-1111-111111111105', 'Playful & Seasonal', 'playful-seasonal', 5, 1),
('11111111-1111-1111-1111-111111111106', 'Softgel Extensions', 'softgel-extensions', 6, 1);

INSERT IGNORE INTO `gallery` (`id`, `category_id`, `title`, `description`, `image_url`, `is_featured`, `is_visible`) VALUES
(UUID(), '11111111-1111-1111-1111-111111111105', 'Playful Polka & Starburst Mix', 'Vibrant pink, cherry red, and butter-yellow nail art with hand-painted polka dots and stars.', 'assets/gallery/design-01-playful-polka-stars.jpg', 1, 1),
(UUID(), '11111111-1111-1111-1111-111111111102', 'Rose Chrome 3D Swirl', 'Metallic rose-pink 3D sculpted swirls paired with iridescent aura & crystal accents.', 'assets/gallery/design-02-rose-chrome-swirl.jpg', 1, 1),
(UUID(), '11111111-1111-1111-1111-111111111101', 'Burgundy Polka French Tips', 'Deep wine-red glossy nails paired with delicate white polka dot French tips.', 'assets/gallery/design-03-burgundy-polka-french.jpg', 1, 1),
(UUID(), '11111111-1111-1111-1111-111111111101', 'Butter & Mocha Gold French', 'Creamy butter yellow and espresso brown French tips finished with gold chrome lines.', 'assets/gallery/design-04-butter-mocha-french.jpg', 0, 1),
(UUID(), '11111111-1111-1111-1111-111111111103', 'Silver Celestial Chrome', 'Liquid silver chrome flames, 3D starbursts, and micro-rhinestone accents.', 'assets/gallery/design-05-silver-celestial-chrome.jpg', 1, 1),
(UUID(), '11111111-1111-1111-1111-111111111102', 'Royal Sapphire & Pearl 3D', 'Cobalt blue glossy set accented with sculpted silver frames and luminous pearls.', 'assets/gallery/design-06-royal-blue-pearl-3d.jpg', 1, 1),
(UUID(), '11111111-1111-1111-1111-111111111104', 'Espresso Tortoiseshell & 3D Flora', 'Rich tortoiseshell blooming gel paired with sculpted 3D white blossoms and gold beads.', 'assets/gallery/design-07-espresso-tortoiseshell-flora.jpg', 1, 1),
(UUID(), '11111111-1111-1111-1111-111111111103', 'Blush Aura & Silver Bows', 'Soft pink-white aura ombre with metallic silver 3D bows, hearts, and gem centers.', 'assets/gallery/design-08-blush-aura-bow-chrome.jpg', 0, 1),
(UUID(), '11111111-1111-1111-1111-111111111103', 'Velvet Cat Eye & Gold Tips', 'Deep plum magnetic cat-eye shimmer framed with textured molten gold French tips.', 'assets/gallery/design-09-velvet-cateye-gold-tips.jpg', 1, 1),
(UUID(), '11111111-1111-1111-1111-111111111104', 'Chocolate Bloom & Tortie French', 'Warm mocha blooming florals paired with classic tortoiseshell and gold charm French tips.', 'assets/gallery/design-10-chocolate-bloom-french.jpg', 0, 1);

INSERT IGNORE INTO `promotions` (`id`, `title`, `description`, `image_url`, `original_price`, `discounted_price`, `start_date`, `end_date`, `is_active`) VALUES
(UUID(), 'Softgel Glam Duo (Medium + 2 Nail Arts)', 'Treat yourself to Medium Softgel Extensions paired with any two nail art accents (Chrome, Cat Eye, or French Tips).', 'assets/gallery/design-02-rose-chrome-swirl.jpg', 490.00, 430.00, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 45 DAY), 1),
(UUID(), 'Classic Gel Polish Refresh', 'Short or Medium Gel Polish with complimentary Line Art or Ombre accent on two feature nails.', 'assets/gallery/design-03-burgundy-polka-french.jpg', 350.00, 299.00, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 30 DAY), 1);
