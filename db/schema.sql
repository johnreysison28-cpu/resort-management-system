-- ============================================================
--  Bakasyunan Resort Management System - MySQL / MariaDB schema
--  Run:  mysql -u root -p < db/schema.sql
--  (or import this file in phpMyAdmin / XAMPP)
--
--  Conventions
--   * Every table keeps the app's own string IDs (RM-101, GST-001 ...).
--   * `pos`   keeps the original array order used by the front-end.
--   * `extra` (JSON) stores any field the front-end adds that has no
--     dedicated column yet, so nothing is ever lost on save.
--   * Display-only timestamps the app writes as text ("2026-12-04 18:30")
--     are VARCHAR so they round-trip exactly; clean calendar dates are DATE.
-- ============================================================

CREATE DATABASE IF NOT EXISTS resort_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE resort_db;

-- ---------- Resort settings (single row) ----------
CREATE TABLE IF NOT EXISTS settings (
  id              TINYINT UNSIGNED NOT NULL DEFAULT 1,
  resort_name     VARCHAR(150),
  resort_address  VARCHAR(255),
  resort_phone    VARCHAR(50),
  resort_email    VARCHAR(150),
  resort_logo     VARCHAR(255),
  bed_rate        DECIMAL(12,2),
  mattress_rate   DECIMAL(12,2),
  tax_rate        DECIMAL(6,2),
  service_charge  DECIMAL(6,2),
  notifications   JSON,
  extra           JSON,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payment_methods (
  id        VARCHAR(40) NOT NULL,
  name      VARCHAR(100),
  enabled   TINYINT(1),
  details   VARCHAR(255),
  extra     JSON,
  pos       INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Staff accounts ----------
CREATE TABLE IF NOT EXISTS users (
  id             VARCHAR(40) NOT NULL,
  first_name     VARCHAR(80),
  last_name      VARCHAR(80),
  email          VARCHAR(150),
  phone          VARCHAR(50),
  role           VARCHAR(30),
  status         VARCHAR(30),
  last_login     VARCHAR(32),
  password_hash  VARCHAR(255) NULL,          -- scrypt hash, never sent to the browser
  extra          JSON,
  pos            INT NOT NULL DEFAULT 0,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Rooms & guests ----------
CREATE TABLE IF NOT EXISTS rooms (
  id                   VARCHAR(40) NOT NULL,
  number               VARCHAR(20),
  category             VARCHAR(20),          -- ac / non-ac
  type                 VARCHAR(30),          -- single, double, family, company ...
  rate                 DECIMAL(12,2),
  max_occupancy        INT,
  description          TEXT,
  availability         TINYINT(1),
  status               VARCHAR(30),          -- available, occupied, reserved, cleaning, maintenance
  image                MEDIUMTEXT,
  extra_bed_available  TINYINT(1),
  extra                JSON,
  pos                  INT NOT NULL DEFAULT 0,
  updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_rooms_status (status),
  KEY idx_rooms_number (number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS guests (
  id           VARCHAR(40) NOT NULL,
  first_name   VARCHAR(80),
  last_name    VARCHAR(80),
  email        VARCHAR(150),
  phone        VARCHAR(50),
  id_type      VARCHAR(50),
  id_number    VARCHAR(80),
  total_stays  INT,
  last_stay    DATE NULL,
  notes        TEXT,
  extra        JSON,
  pos          INT NOT NULL DEFAULT 0,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_guests_email (email),
  KEY idx_guests_name (last_name, first_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Reservations & check-ins ----------
CREATE TABLE IF NOT EXISTS reservations (
  ref             VARCHAR(40) NOT NULL,
  guest_id        VARCHAR(40) NULL,
  guest_name      VARCHAR(160),
  email           VARCHAR(150),
  phone           VARCHAR(50),
  room_id         VARCHAR(40) NULL,
  room_number     VARCHAR(20),
  check_in        DATE NULL,
  check_out       DATE NULL,
  guest_count     INT,
  extra_beds      INT,
  bed_charges     DECIMAL(12,2),
  total_cost      DECIMAL(12,2),
  down_payment    DECIMAL(12,2),
  balance         DECIMAL(12,2),
  discount        DECIMAL(12,2),
  status          VARCHAR(30),               -- pending, confirmed, checked-in, checked-out, cancelled
  created_at      DATE NULL,
  extra           JSON,
  pos             INT NOT NULL DEFAULT 0,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (ref),
  KEY idx_res_dates (check_in, check_out),
  KEY idx_res_room (room_id),
  KEY idx_res_status (status),
  CONSTRAINT fk_res_guest FOREIGN KEY (guest_id) REFERENCES guests (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_res_room  FOREIGN KEY (room_id)  REFERENCES rooms (id)  ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS checkins (
  id                     VARCHAR(40) NOT NULL,
  ref                    VARCHAR(40),        -- reservation ref (empty for walk-ins)
  guest_id               VARCHAR(40) NULL,
  guest_name             VARCHAR(160),
  room_id                VARCHAR(40) NULL,
  room_number            VARCHAR(20),
  check_in_time          VARCHAR(32),
  actual_guests          INT,
  extra_beds             INT,
  bed_charges            DECIMAL(12,2),
  accommodation_balance  DECIMAL(12,2),
  status                 VARCHAR(30),
  extra                  JSON,
  pos                    INT NOT NULL DEFAULT 0,
  updated_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_chk_ref (ref),
  KEY idx_chk_status (status),
  CONSTRAINT fk_chk_guest FOREIGN KEY (guest_id) REFERENCES guests (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_chk_room  FOREIGN KEY (room_id)  REFERENCES rooms (id)  ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Room folios (one open folio per room) ----------
CREATE TABLE IF NOT EXISTS room_accounts (
  room_id              VARCHAR(40) NOT NULL,
  guest_id             VARCHAR(40),
  guest_name           VARCHAR(160),
  ref                  VARCHAR(40),
  check_in             DATE NULL,
  discounts            DECIMAL(12,2),
  outstanding_balance  DECIMAL(12,2),
  extra                JSON,
  pos                  INT NOT NULL DEFAULT 0,
  updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (room_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS room_charges (
  row_id       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  room_id      VARCHAR(40) NOT NULL,
  id           VARCHAR(40),
  charge_date  VARCHAR(32),
  description  VARCHAR(255),
  amount       DECIMAL(12,2),
  type         VARCHAR(30),                  -- accommodation, restaurant, bar, souvenir ...
  extra        JSON,
  pos          INT NOT NULL DEFAULT 0,
  PRIMARY KEY (row_id),
  KEY idx_charge_room (room_id),
  CONSTRAINT fk_charge_account FOREIGN KEY (room_id) REFERENCES room_accounts (room_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS room_payments (
  row_id       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  room_id      VARCHAR(40) NOT NULL,
  id           VARCHAR(40),
  paid_on      VARCHAR(32),
  description  VARCHAR(255),
  amount       DECIMAL(12,2),
  method       VARCHAR(40),
  extra        JSON,
  pos          INT NOT NULL DEFAULT 0,
  PRIMARY KEY (row_id),
  KEY idx_rpay_room (room_id),
  CONSTRAINT fk_rpay_account FOREIGN KEY (room_id) REFERENCES room_accounts (room_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Payments ledger ----------
CREATE TABLE IF NOT EXISTS payments (
  id          VARCHAR(40) NOT NULL,
  paid_at     VARCHAR(32),
  ref         VARCHAR(40),
  guest_name  VARCHAR(160),
  type        VARCHAR(30),                   -- downpayment, balance, ...
  method      VARCHAR(40),
  amount      DECIMAL(12,2),
  status      VARCHAR(30),
  reference   VARCHAR(100),
  extra       JSON,
  pos         INT NOT NULL DEFAULT 0,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pay_ref (ref),
  KEY idx_pay_method (method)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Restaurant / bar / souvenir catalogues ----------
CREATE TABLE IF NOT EXISTS food_items (
  id        VARCHAR(40) NOT NULL,
  name      VARCHAR(150),
  category  VARCHAR(80),
  price     DECIMAL(12,2),
  status    VARCHAR(30),
  image     MEDIUMTEXT,
  extra     JSON,
  pos       INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS beverages (
  id         VARCHAR(40) NOT NULL,
  name       VARCHAR(150),
  category   VARCHAR(80),
  price      DECIMAL(12,2),
  stock      INT,
  min_stock  INT,
  status     VARCHAR(30),
  image      MEDIUMTEXT,
  extra      JSON,
  pos        INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS souvenirs (
  id         VARCHAR(40) NOT NULL,
  name       VARCHAR(150),
  category   VARCHAR(80),
  price      DECIMAL(12,2),
  stock      INT,
  min_stock  INT,
  status     VARCHAR(30),
  image      MEDIUMTEXT,
  extra      JSON,
  pos        INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Orders (restaurant, bar and souvenir share one table) ----------
CREATE TABLE IF NOT EXISTS orders (
  id            VARCHAR(40) NOT NULL,
  department    VARCHAR(20) NOT NULL,        -- restaurant | bar | souvenir
  order_time    VARCHAR(32),
  guest_name    VARCHAR(160),
  room_number   VARCHAR(20),
  total         DECIMAL(12,2),
  payment_type  VARCHAR(30),                 -- room | cash | ...
  status        VARCHAR(30),
  extra         JSON,
  pos           INT NOT NULL DEFAULT 0,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_orders_dept (department),
  KEY idx_orders_room (room_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
  row_id    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id  VARCHAR(40) NOT NULL,
  name      VARCHAR(150),
  qty       INT,
  price     DECIMAL(12,2),
  extra     JSON,
  pos       INT NOT NULL DEFAULT 0,
  PRIMARY KEY (row_id),
  KEY idx_items_order (order_id),
  CONSTRAINT fk_items_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Inventory, housekeeping, notifications, audit log ----------
CREATE TABLE IF NOT EXISTS inventory (
  id          VARCHAR(40) NOT NULL,
  name        VARCHAR(150),
  department  VARCHAR(40),
  category    VARCHAR(80),
  stock       INT,
  min_stock   INT,
  unit_cost   DECIMAL(12,2),
  status      VARCHAR(30),
  extra       JSON,
  pos         INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_inv_dept (department)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS housekeeping (
  id           VARCHAR(40) NOT NULL,
  room_number  VARCHAR(20),
  status       VARCHAR(30),
  assigned_to  VARCHAR(120),
  start_time   VARCHAR(32),
  end_time     VARCHAR(32),
  inspection   VARCHAR(30),
  notes        TEXT,
  extra        JSON,
  pos          INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_hk_room (room_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
  id           VARCHAR(40) NOT NULL,
  title        VARCHAR(200),
  message      TEXT,
  notif_time   VARCHAR(40),
  unread       TINYINT(1),
  type         VARCHAR(30),
  extra        JSON,
  pos          INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activity_logs (
  id         VARCHAR(40) NOT NULL,
  log_time   VARCHAR(32),
  user_name  VARCHAR(120),
  action     VARCHAR(80),
  details    TEXT,
  type       VARCHAR(30),
  extra      JSON,
  pos        INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Housekeeping for the sync layer ----------
CREATE TABLE IF NOT EXISTS app_meta (
  name   VARCHAR(40) NOT NULL,
  value  VARCHAR(255),
  PRIMARY KEY (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
