CREATE TABLE IF NOT EXISTS organizer_profiles (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    seller_type VARCHAR(20) NOT NULL CHECK (seller_type IN ('INDIVIDUAL', 'BUSINESS')),
    organization_name VARCHAR(160) NOT NULL,
    logo_url TEXT,
    short_bio TEXT,
    location VARCHAR(160) NOT NULL,
    country VARCHAR(100) NOT NULL DEFAULT 'Kenya',
    mpesa_payout_type VARCHAR(20) DEFAULT 'PHONE',
    mpesa_payout_number VARCHAR(40),
    agreement_signed BOOLEAN NOT NULL DEFAULT FALSE,
    agreement_signed_name VARCHAR(160),
    agreement_signed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
