-- =====================================================================
-- FULL HOUSE CINEMA ECOSYSTEM — Sample Seed Data
-- Run after schema.sql
-- Note: Demo password hash below represents SHA-256('cinema2026')
-- =====================================================================

USE full_house_db;

-- Cities
INSERT IGNORE INTO cities (name, region) VALUES
  ('Bengaluru', 'india'),
  ('Chennai', 'india'),
  ('Mumbai', 'india'),
  ('Hyderabad', 'india'),
  ('Delhi NCR', 'india');

-- Theatres (unique parking structure & capacities per venue)
INSERT IGNORE INTO theatres
  (theatre_id, city_id, name, short_name, address, distance_km, formats, price_range, screens_count,
   food_counter_label, parking_structure_label, parking_car_total, parking_bike_total, parking_ev_total)
VALUES
  ('blr-pvr-orion',
   (SELECT city_id FROM cities WHERE name = 'Bengaluru'),
   'PVR Director''s Cut · Orion Mall', 'PVR Orion', 'Dr Rajkumar Rd, Rajajinagar', 3.4,
   'IMAX Laser · Dolby Atmos · 4DX', '₹280 – ₹1,450', 11,
   'Gourmet Counter B', '3-Deck Underground MLCP', 240, 260, 24),
  ('che-pvr-sathyam',
   (SELECT city_id FROM cities WHERE name = 'Chennai'),
   'Sathyam Cinemas · Royapettah', 'Sathyam Cinemas', 'Thiruvika Rd, Royapettah', 2.1,
   'Dolby Atmos · RDX 4K · Luxe', '₹190 – ₹680', 6,
   'Sathyam Popcorn Bar', 'Split-Deck Basement + Annex', 180, 320, 14),
  ('mum-ino-palazzo',
   (SELECT city_id FROM cities WHERE name = 'Mumbai'),
   'INOX Insignia · Palazzo Luxe', 'Palazzo Luxe', 'Lower Parel, Mumbai', 4.6,
   'IMAX Laser · Insignia Gold', '₹350 – ₹1,850', 9,
   'Artisan Lounge Kitchen', 'Multi-Level Podium Garage', 210, 190, 20);

-- Isolated Internal Staff & Super Admin Accounts
-- SHA-256 hex of 'cinema2026' = 9a5b63b7a0c7f3b5f4f644864f98ef7f0790b9a9c287bc43a1f1c52c92b7e812 (demo placeholder)
INSERT IGNORE INTO users
  (full_name, email, password_hash, role, assigned_theatre_id, staff_badge_code, loyalty_points)
VALUES
  ('Super Admin', 'admin@fullhouse.cinema', SHA2('cinema2026', 256), 'SUPER_ADMIN', NULL, 'FH-SA-001', 0),
  ('PVR Orion Owner', 'admin.pvr-orion@fullhouse.cinema', SHA2('cinema2026', 256), 'THEATRE_ADMIN', 'blr-pvr-orion', 'FH-ADM-ORION', 0),
  ('PVR Orion Food Staff', 'food.pvr-orion@fullhouse.cinema', SHA2('cinema2026', 256), 'FOOD_STAFF', 'blr-pvr-orion', 'FH-FNB-ORION', 0),
  ('PVR Orion Parking Staff', 'parking.pvr-orion@fullhouse.cinema', SHA2('cinema2026', 256), 'PARKING_STAFF', 'blr-pvr-orion', 'FH-PRK-ORION', 0),
  ('Sathyam Owner', 'admin.pvr-sathyam@fullhouse.cinema', SHA2('cinema2026', 256), 'THEATRE_ADMIN', 'che-pvr-sathyam', 'FH-ADM-SATH', 0),
  ('Sathyam Food Staff', 'food.pvr-sathyam@fullhouse.cinema', SHA2('cinema2026', 256), 'FOOD_STAFF', 'che-pvr-sathyam', 'FH-FNB-SATH', 0),
  ('Sathyam Parking Staff', 'parking.pvr-sathyam@fullhouse.cinema', SHA2('cinema2026', 256), 'PARKING_STAFF', 'che-pvr-sathyam', 'FH-PRK-SATH', 0);

-- Movies
INSERT IGNORE INTO movies
  (movie_id, title, industry, genre, duration, format, rating, status, age_rating, tagline)
VALUES
  ('eclipse-horizon', 'Eclipse Horizon', 'hollywood', 'Sci-Fi · Thriller', '2h 34m', 'IMAX Laser 2D', 9.2, 'now_showing', 'UA 13+', 'Beyond the event horizon lies our last signal.'),
  ('vazhiye-veeran', 'Kaveri Chronicles', 'kollywood', 'Historical · Action', '2h 48m', 'Dolby Atmos 4K', 8.9, 'now_showing', 'UA 16+', 'Rise of the river dynasty.'),
  ('darbar-e-ishq', 'Royal Mirage', 'bollywood', 'Drama · Romance', '2h 26m', 'Dolby Vision', 8.4, 'now_showing', 'UA 13+', 'Love endures beyond royal decrees.'),
  ('midnight-sovereign', 'Midnight Sovereign', 'hollywood', 'Mystery · Noir', '2h 18m', 'IMAX 2D', 0.0, 'upcoming', 'UA 16+', 'Every crown casts a shadow.');

-- Screens
INSERT IGNORE INTO screens (theatre_id, screen_code, screen_size, seat_capacity) VALUES
  ('blr-pvr-orion', 'Audi 1', 'big', 528),
  ('blr-pvr-orion', 'Audi 2', 'medium', 284),
  ('che-pvr-sathyam', 'Main', 'big', 610),
  ('che-pvr-sathyam', 'Serene', 'small', 142),
  ('mum-ino-palazzo', 'Audi 1', 'big', 420);

-- Sample Showtimes (Dynamic pricing per screen)
INSERT IGNORE INTO showtimes
  (theatre_id, screen_id, movie_id, show_date, show_time, format, recliner_price, sweetspot_price, classic_price)
VALUES
  ('blr-pvr-orion', (SELECT screen_id FROM screens WHERE theatre_id='blr-pvr-orion' AND screen_code='Audi 1'), 'eclipse-horizon', CURDATE(), '7:30 PM', 'IMAX Laser 2D', 720, 450, 290),
  ('blr-pvr-orion', (SELECT screen_id FROM screens WHERE theatre_id='blr-pvr-orion' AND screen_code='Audi 2'), 'darbar-e-ishq', CURDATE(), '9:00 PM', 'Dolby Vision', 590, 380, 240),
  ('che-pvr-sathyam', (SELECT screen_id FROM screens WHERE theatre_id='che-pvr-sathyam' AND screen_code='Main'), 'vazhiye-veeran', CURDATE(), '6:45 PM', 'Dolby Atmos 4K', 480, 240, 190);

-- Sample Parking Bays
INSERT IGNORE INTO parking_bays (theatre_id, bay_code, vehicle_level, deck_name, is_ev, status) VALUES
  ('blr-pvr-orion', 'P-001', '4w', 'B1', TRUE, 'free'),
  ('blr-pvr-orion', 'P-002', '4w', 'B1', FALSE, 'free'),
  ('blr-pvr-orion', 'P-003', '4w', 'B1', FALSE, 'occ'),
  ('blr-pvr-orion', 'T-001', '2w', 'B2', FALSE, 'free'),
  ('blr-pvr-orion', 'T-002', '2w', 'B2', FALSE, 'free'),
  ('che-pvr-sathyam', 'P-001', '4w', 'Deck A', TRUE, 'free'),
  ('che-pvr-sathyam', 'P-002', '4w', 'Deck A', FALSE, 'free'),
  ('che-pvr-sathyam', 'T-001', '2w', 'Annex', FALSE, 'free');

-- Concession Menu
INSERT IGNORE INTO menu_items (item_id, name, category, description, price, portions_left, is_veg, status) VALUES
  ('truffle-pop', 'Truffle Butter Popcorn (L)', 'popcorn', 'Warm gourmet kernels with truffle butter.', 420, 80, TRUE, 'in_stock'),
  ('salted-combo', 'Classic Salted Combo', 'combos', 'Large salted popcorn + 2 chilled beverages.', 380, 120, TRUE, 'in_stock'),
  ('cold-brew', 'Cold Brew Espresso', 'beverages', 'Single-origin cold brew over clear ice.', 180, 60, TRUE, 'in_stock'),
  ('loaded-nachos', 'Loaded Cheese Nachos', 'snacks', 'Crispy tortilla chips with jalapeno queso.', 310, 45, TRUE, 'in_stock'),
  ('choco-lava', 'Belgian Choco Lava Cup', 'desserts', 'Warm molten chocolate sponge cup.', 220, 12, TRUE, 'low_stock');

-- Sample Community Reviews (Anonymous by default)
INSERT IGNORE INTO reviews (user_id, target_type, target_id, city_name, author_display, is_anonymous, rating, title, comment_body, helpful_count) VALUES
  (NULL, 'movie', 'eclipse-horizon', 'Bengaluru', 'Anonymous Moviegoer', TRUE, 5, 'Stunning IMAX visuals & score', 'Every single frame deserves the big laser screen. Best theatrical sound mix this year.', 18),
  (NULL, 'theatre', 'che-pvr-sathyam', 'Chennai', 'Anonymous Moviegoer', TRUE, 5, 'Still unmatched popcorn & acoustics', 'Quick QR entry, well-organized bike annex parking, and crystal clear Dolby Atmos.', 24);
