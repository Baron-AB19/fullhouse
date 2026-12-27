-- =====================================================================
-- FULL HOUSE CINEMA ECOSYSTEM — Normalized Relational DBMS Schema (3NF)
-- Compatible with MySQL 8.0+ (InnoDB)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS full_house_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE full_house_db;

-- ---------------------------------------------------------------------
-- 1. CITIES
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cities (
  city_id       INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(80) NOT NULL UNIQUE,
  region        ENUM('india', 'global') NOT NULL DEFAULT 'india',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. THEATRES (Unique parking structure & counter metadata per venue)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS theatres (
  theatre_id              VARCHAR(64) PRIMARY KEY,
  city_id                 INT NOT NULL,
  name                    VARCHAR(140) NOT NULL,
  short_name              VARCHAR(80) NOT NULL,
  address                 VARCHAR(255) NOT NULL,
  distance_km             DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  formats                 VARCHAR(120) NOT NULL,
  price_range             VARCHAR(60) NOT NULL,
  screens_count           INT NOT NULL DEFAULT 4 CHECK (screens_count > 0),
  food_counter_label      VARCHAR(100) NOT NULL,
  parking_structure_label VARCHAR(120) NOT NULL,
  parking_car_total       INT NOT NULL DEFAULT 120 CHECK (parking_car_total >= 0),
  parking_bike_total      INT NOT NULL DEFAULT 160 CHECK (parking_bike_total >= 0),
  parking_ev_total        INT NOT NULL DEFAULT 12 CHECK (parking_ev_total >= 0),
  is_active               BOOLEAN NOT NULL DEFAULT TRUE,
  created_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_theatre_city FOREIGN KEY (city_id) REFERENCES cities(city_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. USERS (Audience + Isolated Per-Theatre Staff & Super Admin)
--    Passwords should be stored as salted bcrypt/SHA-256 hashes in prod
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  user_id             INT AUTO_INCREMENT PRIMARY KEY,
  full_name           VARCHAR(100) NOT NULL,
  email               VARCHAR(160) NOT NULL UNIQUE,
  password_hash       VARCHAR(255) NOT NULL,
  role                ENUM('MOVIEGOER', 'THEATRE_ADMIN', 'FOOD_STAFF', 'PARKING_STAFF', 'SUPER_ADMIN')
                        NOT NULL DEFAULT 'MOVIEGOER',
  assigned_theatre_id VARCHAR(64) NULL,
  staff_badge_code    VARCHAR(32) NULL UNIQUE,
  loyalty_points      INT NOT NULL DEFAULT 0 CHECK (loyalty_points >= 0),
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_user_theatre FOREIGN KEY (assigned_theatre_id) REFERENCES theatres(theatre_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. MOVIES
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS movies (
  movie_id      VARCHAR(64) PRIMARY KEY,
  title         VARCHAR(140) NOT NULL,
  industry      ENUM('hollywood', 'kollywood', 'bollywood') NOT NULL,
  genre         VARCHAR(80) NOT NULL,
  duration      VARCHAR(30) NOT NULL,
  format        VARCHAR(80) NOT NULL,
  rating        DECIMAL(3,1) NOT NULL DEFAULT 0.0 CHECK (rating BETWEEN 0 AND 10),
  status        ENUM('now_showing', 'upcoming') NOT NULL DEFAULT 'now_showing',
  age_rating    VARCHAR(16) NOT NULL DEFAULT 'UA',
  tagline       VARCHAR(255) NULL,
  poster_url    VARCHAR(255) NULL,
  is_removed    BOOLEAN NOT NULL DEFAULT FALSE,
  release_date  DATE NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. AUDITORIUM SCREENS (Big / Medium / Small / Tiny)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS screens (
  screen_id       INT AUTO_INCREMENT PRIMARY KEY,
  theatre_id      VARCHAR(64) NOT NULL,
  screen_code     VARCHAR(24) NOT NULL,
  screen_size     ENUM('big', 'medium', 'small', 'tiny') NOT NULL DEFAULT 'medium',
  seat_capacity   INT NOT NULL CHECK (seat_capacity > 0),
  UNIQUE KEY uq_theatre_screen (theatre_id, screen_code),
  CONSTRAINT fk_screen_theatre FOREIGN KEY (theatre_id) REFERENCES theatres(theatre_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. SHOWTIMES (Theatre + Screen + Movie scheduling with tier pricing)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS showtimes (
  showtime_id      INT AUTO_INCREMENT PRIMARY KEY,
  theatre_id       VARCHAR(64) NOT NULL,
  screen_id        INT NOT NULL,
  movie_id         VARCHAR(64) NOT NULL,
  show_date        DATE NOT NULL,
  show_time        VARCHAR(20) NOT NULL,
  format           VARCHAR(60) NOT NULL,
  recliner_price   DECIMAL(8,2) NOT NULL CHECK (recliner_price >= 0),
  sweetspot_price  DECIMAL(8,2) NOT NULL CHECK (sweetspot_price >= 0),
  classic_price    DECIMAL(8,2) NOT NULL CHECK (classic_price >= 0),
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  INDEX idx_showtime_lookup (theatre_id, show_date, movie_id),
  CONSTRAINT fk_show_theatre FOREIGN KEY (theatre_id) REFERENCES theatres(theatre_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_show_screen FOREIGN KEY (screen_id) REFERENCES screens(screen_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_show_movie FOREIGN KEY (movie_id) REFERENCES movies(movie_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7. PARKING BAYS (Per-theatre unique deck structure + EV + Overflow)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS parking_bays (
  bay_pk         INT AUTO_INCREMENT PRIMARY KEY,
  theatre_id     VARCHAR(64) NOT NULL,
  bay_code       VARCHAR(24) NOT NULL,
  vehicle_level  ENUM('4w', '2w') NOT NULL,
  deck_name      VARCHAR(40) NOT NULL,
  is_ev          BOOLEAN NOT NULL DEFAULT FALSE,
  is_overflow    BOOLEAN NOT NULL DEFAULT FALSE,
  status         ENUM('free', 'qr', 'occ') NOT NULL DEFAULT 'free',
  UNIQUE KEY uq_theatre_bay (theatre_id, bay_code),
  INDEX idx_bay_status (theatre_id, vehicle_level, status),
  CONSTRAINT fk_bay_theatre FOREIGN KEY (theatre_id) REFERENCES theatres(theatre_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 8. PARKING GATE LOGS (Masked tokens only — zero audience PII)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS parking_gate_logs (
  log_id         INT AUTO_INCREMENT PRIMARY KEY,
  theatre_id     VARCHAR(64) NOT NULL,
  masked_token   VARCHAR(40) NOT NULL,
  vehicle_type   ENUM('4W', '2W') NOT NULL,
  detail         VARCHAR(180) NOT NULL,
  direction      ENUM('IN', 'OUT') NOT NULL DEFAULT 'IN',
  logged_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_gatelog_theatre FOREIGN KEY (theatre_id) REFERENCES theatres(theatre_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 9. BOOKINGS (Per-user history — new users strictly start at 0)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bookings (
  booking_id       VARCHAR(32) PRIMARY KEY,
  user_id          INT NOT NULL,
  showtime_id      INT NOT NULL,
  theatre_id       VARCHAR(64) NOT NULL,
  movie_id         VARCHAR(64) NOT NULL,
  seat_subtotal    DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  food_total       DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  parking_type     ENUM('4w', '2w', 'none') NOT NULL DEFAULT 'none',
  parking_bay_code VARCHAR(32) NULL,
  parking_total    DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  convenience_fee  DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  total_paid       DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  points_earned    INT NOT NULL DEFAULT 0,
  status           ENUM('upcoming', 'completed', 'cancelled') NOT NULL DEFAULT 'upcoming',
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_booking_user (user_id, created_at DESC),
  CONSTRAINT fk_booking_user FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_booking_showtime FOREIGN KEY (showtime_id) REFERENCES showtimes(showtime_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_booking_theatre FOREIGN KEY (theatre_id) REFERENCES theatres(theatre_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_booking_movie FOREIGN KEY (movie_id) REFERENCES movies(movie_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Normalized seat allocations preventing double-booking per showtime
CREATE TABLE IF NOT EXISTS booking_seats (
  allocation_id  INT AUTO_INCREMENT PRIMARY KEY,
  booking_id     VARCHAR(32) NOT NULL,
  showtime_id    INT NOT NULL,
  seat_code      VARCHAR(12) NOT NULL,
  seat_tier      ENUM('royal', 'prime', 'executive', 'classic') NOT NULL,
  price          DECIMAL(8,2) NOT NULL,
  UNIQUE KEY uq_showtime_seat (showtime_id, seat_code),
  CONSTRAINT fk_seat_booking FOREIGN KEY (booking_id) REFERENCES bookings(booking_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_seat_showtime FOREIGN KEY (showtime_id) REFERENCES showtimes(showtime_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 10. CONCESSION MENU & ANONYMOUS FOOD ORDERS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS menu_items (
  item_id        VARCHAR(40) PRIMARY KEY,
  name           VARCHAR(120) NOT NULL,
  category       ENUM('combos', 'popcorn', 'snacks', 'beverages', 'desserts') NOT NULL,
  description    VARCHAR(255) NULL,
  price          DECIMAL(8,2) NOT NULL CHECK (price >= 0),
  portions_left  INT NOT NULL DEFAULT 50 CHECK (portions_left >= 0),
  is_veg         BOOLEAN NOT NULL DEFAULT TRUE,
  status         ENUM('in_stock', 'low_stock', 'sold_out') NOT NULL DEFAULT 'in_stock'
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS food_orders (
  order_id       VARCHAR(40) PRIMARY KEY,
  pickup_token   VARCHAR(40) NOT NULL UNIQUE,
  theatre_id     VARCHAR(64) NOT NULL,
  booking_id     VARCHAR(32) NULL,
  audi_label     VARCHAR(40) NOT NULL,
  seat_label     VARCHAR(60) NOT NULL,
  pickup_mode    ENUM('counter', 'interval', 'seat') NOT NULL DEFAULT 'counter',
  pickup_time    VARCHAR(40) NOT NULL,
  total_amount   DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  status         ENUM('preparing', 'ready', 'handed_over') NOT NULL DEFAULT 'preparing',
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_food_theatre FOREIGN KEY (theatre_id) REFERENCES theatres(theatre_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_food_booking FOREIGN KEY (booking_id) REFERENCES bookings(booking_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS food_order_items (
  line_id        INT AUTO_INCREMENT PRIMARY KEY,
  order_id       VARCHAR(40) NOT NULL,
  item_id        VARCHAR(40) NOT NULL,
  qty            INT NOT NULL CHECK (qty > 0),
  unit_price     DECIMAL(8,2) NOT NULL,
  note           VARCHAR(80) NULL,
  CONSTRAINT fk_line_order FOREIGN KEY (order_id) REFERENCES food_orders(order_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_line_item FOREIGN KEY (item_id) REFERENCES menu_items(item_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 11. REVIEWS & RATINGS (Movie & Theatre feedback, anonymous option)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reviews (
  review_id        INT AUTO_INCREMENT PRIMARY KEY,
  user_id          INT NULL,
  target_type      ENUM('movie', 'theatre') NOT NULL,
  target_id        VARCHAR(64) NOT NULL,
  city_name        VARCHAR(80) NOT NULL,
  author_display   VARCHAR(80) NOT NULL DEFAULT 'Anonymous Moviegoer',
  is_anonymous     BOOLEAN NOT NULL DEFAULT TRUE,
  rating           TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title            VARCHAR(140) NOT NULL,
  comment_body     TEXT NOT NULL,
  is_spoiler       BOOLEAN NOT NULL DEFAULT FALSE,
  helpful_count    INT NOT NULL DEFAULT 0 CHECK (helpful_count >= 0),
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_review_target (target_type, target_id),
  CONSTRAINT fk_review_user FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 12. LOYALTY VOUCHERS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS loyalty_vouchers (
  voucher_id    INT AUTO_INCREMENT PRIMARY KEY,
  user_id       INT NOT NULL,
  title         VARCHAR(120) NOT NULL,
  points_cost   INT NOT NULL CHECK (points_cost > 0),
  voucher_code  VARCHAR(24) NOT NULL UNIQUE,
  redeemed_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_voucher_user FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 13. DBMS VIEWS (Aggregated Reporting)
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_theatre_parking_summary AS
SELECT
  t.theatre_id,
  t.short_name,
  c.name AS city_name,
  t.parking_structure_label,
  COUNT(b.bay_pk) AS total_bays,
  SUM(CASE WHEN b.vehicle_level = '4w' THEN 1 ELSE 0 END) AS car_total,
  SUM(CASE WHEN b.vehicle_level = '4w' AND b.status = 'free' THEN 1 ELSE 0 END) AS car_free,
  SUM(CASE WHEN b.vehicle_level = '2w' THEN 1 ELSE 0 END) AS bike_total,
  SUM(CASE WHEN b.vehicle_level = '2w' AND b.status = 'free' THEN 1 ELSE 0 END) AS bike_free,
  SUM(CASE WHEN b.is_ev = TRUE THEN 1 ELSE 0 END) AS ev_total
FROM theatres t
JOIN cities c ON t.city_id = c.city_id
LEFT JOIN parking_bays b ON t.theatre_id = b.theatre_id
GROUP BY t.theatre_id, t.short_name, c.name, t.parking_structure_label;

CREATE OR REPLACE VIEW v_movie_rating_summary AS
SELECT
  m.movie_id,
  m.title,
  m.industry,
  COUNT(r.review_id) AS review_count,
  ROUND(AVG(r.rating), 2) AS avg_user_rating
FROM movies m
LEFT JOIN reviews r ON r.target_type = 'movie' AND r.target_id = m.movie_id
WHERE m.is_removed = FALSE
GROUP BY m.movie_id, m.title, m.industry;

-- ---------------------------------------------------------------------
-- 14. TRIGGER: Auto-credit loyalty points when a booking is inserted
-- ---------------------------------------------------------------------
DELIMITER $$
CREATE TRIGGER trg_booking_loyalty_points
AFTER INSERT ON bookings
FOR EACH ROW
BEGIN
  IF NEW.status = 'upcoming' AND NEW.points_earned > 0 THEN
    UPDATE users
    SET loyalty_points = loyalty_points + NEW.points_earned
    WHERE user_id = NEW.user_id;
  END IF;
END$$

-- ---------------------------------------------------------------------
-- 15. STORED PROCEDURE: Revenue & Occupancy Summary per Theatre
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_theatre_revenue_report(IN p_theatre_id VARCHAR(64))
BEGIN
  SELECT
    t.short_name AS theatre_name,
    COUNT(DISTINCT b.booking_id) AS total_bookings,
    COALESCE(SUM(b.seat_subtotal), 0) AS ticket_revenue,
    COALESCE(SUM(b.food_total), 0) AS food_revenue,
    COALESCE(SUM(b.parking_total), 0) AS parking_revenue,
    COALESCE(SUM(b.total_paid), 0) AS gross_revenue
  FROM theatres t
  LEFT JOIN bookings b ON t.theatre_id = b.theatre_id AND b.status <> 'cancelled'
  WHERE t.theatre_id = p_theatre_id
  GROUP BY t.theatre_id, t.short_name;
END$$
DELIMITER ;
