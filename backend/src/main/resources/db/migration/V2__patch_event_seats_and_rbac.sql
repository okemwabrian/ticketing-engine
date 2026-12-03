-- 1. Align user roles with RBAC (ATTENDEE, ORGANIZER, ADMIN)
UPDATE users SET role = 'ATTENDEE' WHERE role = 'USER';

ALTER TABLE users
    ALTER COLUMN role SET DEFAULT 'ATTENDEE',
    ADD CONSTRAINT ck_users_role CHECK (role IN ('ATTENDEE', 'ORGANIZER', 'ADMIN'));

-- 2. Link events to the ORGANIZER who created them
ALTER TABLE events
    ADD COLUMN organizer_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT;

CREATE INDEX idx_events_organizer_id ON events(organizer_id);

-- 3. Move seats to per-event inventory with pricing, hold status, and @Version locking
DROP INDEX IF EXISTS idx_seats_venue_id;

ALTER TABLE seats
    DROP CONSTRAINT fk_seats_venue,
    DROP CONSTRAINT uq_seats_venue_row_number,
    DROP COLUMN venue_id,
    ADD COLUMN event_id BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    ADD COLUMN price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
    ADD COLUMN status VARCHAR(30) NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'HELD', 'BOOKED')),
    ADD COLUMN held_until TIMESTAMPTZ,
    ADD COLUMN version BIGINT NOT NULL DEFAULT 0,
    ADD CONSTRAINT uq_seats_event_row_number UNIQUE (event_id, row_label, seat_number);

CREATE INDEX idx_seats_event_status ON seats(event_id, status);

-- 4. Add idempotency key to bookings to prevent duplicate charges on retries
ALTER TABLE bookings
    ADD COLUMN idempotency_key VARCHAR(255) NOT NULL UNIQUE;
