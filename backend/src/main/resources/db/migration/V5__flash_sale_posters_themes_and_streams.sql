-- Add Flash Sale priority, event posters, theme color, and live stream metadata
ALTER TABLE events
    ADD COLUMN IF NOT EXISTS is_flash_sale BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS flash_sale_label VARCHAR(80),
    ADD COLUMN IF NOT EXISTS poster_url TEXT,
    ADD COLUMN IF NOT EXISTS stream_url TEXT,
    ADD COLUMN IF NOT EXISTS stream_platform VARCHAR(40),
    ADD COLUMN IF NOT EXISTS has_live_stream BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS theme_color VARCHAR(30) DEFAULT '#1041F0';
