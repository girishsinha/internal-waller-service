BEGIN;

-- =========================
-- EXTENSIONS
-- =========================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =========================
-- ENUM TYPES
-- =========================
CREATE TYPE transaction_type_enum AS ENUM ('TOPUP', 'BONUS', 'SPEND');
CREATE TYPE transaction_status_enum AS ENUM ('SUCCESS', 'FAILED');
CREATE TYPE entry_type_enum AS ENUM ('DEBIT', 'CREDIT');
CREATE TYPE owner_type_enum AS ENUM ('USER', 'SYSTEM');

-- =========================
-- 1. ASSET TYPES
-- =========================
CREATE TABLE asset_types (
    id SERIAL PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

INSERT INTO asset_types (code, name)
VALUES
    ('GOLD', 'Gold Coins'),
    ('LOYALTY', 'Loyalty Points');

-- =========================
-- 2. USERS
-- =========================
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

INSERT INTO users (name)
VALUES
    ('UserA'),
    ('UserB');

-- =========================
-- 3. WALLETS
-- =========================
CREATE TABLE wallets (
    id SERIAL PRIMARY KEY,
    owner_type owner_type_enum NOT NULL,
    owner_id INTEGER NULL,
    system_name TEXT NULL,
    asset_type_id INTEGER NOT NULL REFERENCES asset_types(id),
    balance BIGINT NOT NULL DEFAULT 0 CHECK (balance >= 0),
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    CONSTRAINT chk_wallet_owner CHECK (
        (
            owner_type = 'USER'
            AND owner_id IS NOT NULL
            AND system_name IS NULL
        )
        OR (
            owner_type = 'SYSTEM'
            AND owner_id IS NULL
            AND system_name IS NOT NULL
        )
    ),
    CONSTRAINT uq_wallet UNIQUE (owner_type, owner_id, system_name, asset_type_id)
);

-- =========================
-- 4. SYSTEM WALLETS
-- =========================
INSERT INTO wallets (owner_type, system_name, asset_type_id, balance)
SELECT 'SYSTEM', 'GOLD_TREASURY', id, 1000000
FROM asset_types WHERE code = 'GOLD';

INSERT INTO wallets (owner_type, system_name, asset_type_id, balance)
SELECT 'SYSTEM', 'LOYALTY_POOL', id, 500000
FROM asset_types WHERE code = 'LOYALTY';

-- =========================
-- 5. USER WALLETS
-- =========================
-- UserA
INSERT INTO wallets (owner_type, owner_id, asset_type_id, balance)
SELECT 'USER', u.id, a.id, 100
FROM users u, asset_types a
WHERE u.name = 'UserA' AND a.code = 'GOLD';

INSERT INTO wallets (owner_type, owner_id, asset_type_id, balance)
SELECT 'USER', u.id, a.id, 50
FROM users u, asset_types a
WHERE u.name = 'UserA' AND a.code = 'LOYALTY';

-- UserB
INSERT INTO wallets (owner_type, owner_id, asset_type_id, balance)
SELECT 'USER', u.id, a.id, 200
FROM users u, asset_types a
WHERE u.name = 'UserB' AND a.code = 'GOLD';

INSERT INTO wallets (owner_type, owner_id, asset_type_id, balance)
SELECT 'USER', u.id, a.id, 75
FROM users u, asset_types a
WHERE u.name = 'UserB' AND a.code = 'LOYALTY';

-- =========================
-- 6. TRANSACTIONS
-- =========================
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type transaction_type_enum NOT NULL,
    idempotency_key TEXT NOT NULL UNIQUE,
    status transaction_status_enum NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

-- =========================
-- 7. LEDGER ENTRIES (DOUBLE ENTRY)
-- =========================
CREATE TABLE ledger_entries (
    id SERIAL PRIMARY KEY,
    transaction_id UUID NOT NULL REFERENCES transactions(id),
    wallet_id INTEGER NOT NULL REFERENCES wallets(id),
    entry_type entry_type_enum NOT NULL,
    amount BIGINT NOT NULL CHECK (amount > 0),
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

COMMIT;
