PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS clinic_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  bookings_open INTEGER NOT NULL DEFAULT 0 CHECK (bookings_open IN (0,1)),
  daily_limit INTEGER NOT NULL DEFAULT 8 CHECK (daily_limit BETWEEN 1 AND 100),
  minimum_notice_minutes INTEGER NOT NULL DEFAULT 120,
  booking_window_days INTEGER NOT NULL DEFAULT 30,
  cancellation_deadline_hours INTEGER NOT NULL DEFAULT 6,
  timezone TEXT NOT NULL DEFAULT 'Africa/Lagos',
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO clinic_settings (id) VALUES (1);

CREATE TABLE IF NOT EXISTS appointment_types (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (duration_minutes BETWEEN 10 AND 240),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS weekly_availability (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  weekday INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  CHECK (start_time < end_time)
);

CREATE TABLE IF NOT EXISTS blocked_dates (
  date TEXT PRIMARY KEY,
  reason TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  patient_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  appointment_type_id TEXT NOT NULL REFERENCES appointment_types(id),
  appointment_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled','completed','no_show')),
  manage_token_hash TEXT NOT NULL UNIQUE,
  reminder_24h_sent_at TEXT,
  reminder_2h_sent_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS appointments_date_status_idx ON appointments(appointment_date,status);
CREATE INDEX IF NOT EXISTS appointments_email_date_idx ON appointments(email,appointment_date);

CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  first_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  message TEXT NOT NULL,
  consent_to_contact INTEGER NOT NULL DEFAULT 0,
  consent_to_publish INTEGER NOT NULL DEFAULT 0,
  approved INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS feedback_public_idx ON feedback(approved,consent_to_publish,created_at);
