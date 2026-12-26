-- KrishiSetu Relational Schema (SQLite / PostgreSQL compatible)

CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    email TEXT,
    role TEXT CHECK(role IN ('farmer', 'buyer', 'fpo', 'admin')) NOT NULL,
    preferred_language TEXT DEFAULT 'en' CHECK(preferred_language IN ('en', 'mr', 'hi')),
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS farmers (
    user_id TEXT PRIMARY KEY,
    district TEXT NOT NULL,
    taluka TEXT,
    village TEXT,
    land_size_acres REAL,
    irrigation_type TEXT,
    crops_grown TEXT,
    latitude REAL,
    longitude REAL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS buyers (
    user_id TEXT PRIMARY KEY,
    company_name TEXT NOT NULL,
    gstin TEXT,
    apmc_license_no TEXT,
    verification_status TEXT DEFAULT 'UNVERIFIED' CHECK(verification_status IN ('UNVERIFIED', 'PENDING_VERIFICATION', 'VERIFIED', 'VERIFICATION_EXPIRED', 'SUSPENDED')),
    verification_date TEXT,
    verified_by TEXT,
    trust_score REAL,
    trust_factors TEXT,
    district TEXT NOT NULL,
    latitude REAL,
    longitude REAL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS fpos (
    user_id TEXT PRIMARY KEY,
    fpo_name TEXT NOT NULL,
    registration_number TEXT,
    district TEXT NOT NULL,
    member_count INTEGER DEFAULT 0,
    active_lots_count INTEGER DEFAULT 0,
    latitude REAL,
    longitude REAL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS crops (
    id TEXT PRIMARY KEY,
    name_en TEXT NOT NULL,
    name_mr TEXT NOT NULL,
    name_hi TEXT NOT NULL,
    category TEXT NOT NULL,
    standard_unit TEXT DEFAULT 'quintal'
);

CREATE TABLE IF NOT EXISTS crop_varieties (
    id TEXT PRIMARY KEY,
    crop_id TEXT NOT NULL,
    variety_name TEXT NOT NULL,
    typical_grade TEXT DEFAULT 'FAQ',
    FOREIGN KEY(crop_id) REFERENCES crops(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS apmc_markets (
    id TEXT PRIMARY KEY,
    market_name TEXT NOT NULL,
    district TEXT NOT NULL,
    state TEXT DEFAULT 'Maharashtra' NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    msamb_code TEXT,
    enam_integrated INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS market_prices (
    id TEXT PRIMARY KEY,
    market_id TEXT NOT NULL,
    market_name TEXT NOT NULL,
    district TEXT NOT NULL,
    state TEXT NOT NULL,
    commodity TEXT NOT NULL,
    variety TEXT NOT NULL,
    grade TEXT NOT NULL,
    arrival_date TEXT NOT NULL,
    min_price REAL NOT NULL,
    max_price REAL NOT NULL,
    modal_price REAL NOT NULL,
    arrivals_tonnes REAL,
    source_name TEXT NOT NULL,
    source_url TEXT NOT NULL,
    source_record_id TEXT,
    retrieved_at TEXT NOT NULL,
    freshness_status TEXT DEFAULT 'LIVE' CHECK(freshness_status IN ('LIVE', 'STALE', 'UNAVAILABLE')),
    is_demo INTEGER DEFAULT 0,
    FOREIGN KEY(market_id) REFERENCES apmc_markets(id)
);

CREATE TABLE IF NOT EXISTS lots (
    id TEXT PRIMARY KEY,
    lot_number TEXT NOT NULL UNIQUE,
    farmer_id TEXT NOT NULL,
    commodity TEXT NOT NULL,
    variety TEXT NOT NULL,
    quantity_quintals REAL NOT NULL,
    grade TEXT NOT NULL,
    moisture_pct REAL,
    quality_notes TEXT,
    storage_available INTEGER DEFAULT 0,
    harvest_date TEXT,
    available_from TEXT NOT NULL,
    asking_price_per_quintal REAL NOT NULL,
    location_district TEXT NOT NULL,
    location_lat REAL,
    location_lon REAL,
    status TEXT DEFAULT 'AVAILABLE' CHECK(status IN ('AVAILABLE', 'MATCHED', 'IN_TRANSACTION', 'SOLD', 'CANCELLED', 'AGGREGATED')),
    is_aggregated INTEGER DEFAULT 0,
    is_demo INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY(farmer_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS fpo_lot_members (
    id TEXT PRIMARY KEY,
    aggregated_lot_id TEXT NOT NULL,
    farmer_lot_id TEXT NOT NULL,
    farmer_name TEXT NOT NULL,
    farmer_phone TEXT NOT NULL,
    allocated_quantity_quintals REAL NOT NULL,
    payout_share_pct REAL NOT NULL,
    FOREIGN KEY(aggregated_lot_id) REFERENCES lots(id) ON DELETE CASCADE,
    FOREIGN KEY(farmer_lot_id) REFERENCES lots(id)
);

CREATE TABLE IF NOT EXISTS buyer_requirements (
    id TEXT PRIMARY KEY,
    requirement_code TEXT NOT NULL UNIQUE,
    buyer_id TEXT NOT NULL,
    commodity TEXT NOT NULL,
    variety TEXT NOT NULL,
    min_quantity REAL NOT NULL,
    max_quantity REAL NOT NULL,
    grade_required TEXT NOT NULL,
    max_price_per_quintal REAL NOT NULL,
    delivery_district TEXT NOT NULL,
    delivery_lat REAL,
    delivery_lon REAL,
    delivery_deadline TEXT NOT NULL,
    payment_terms TEXT NOT NULL,
    logistics_by TEXT DEFAULT 'BUYER' CHECK(logistics_by IN ('BUYER', 'SELLER')),
    status TEXT DEFAULT 'OPEN' CHECK(status IN ('OPEN', 'FULFILLED', 'EXPIRED')),
    is_demo INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY(buyer_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS offers (
    id TEXT PRIMARY KEY,
    offer_code TEXT NOT NULL UNIQUE,
    lot_id TEXT NOT NULL,
    requirement_id TEXT,
    buyer_id TEXT NOT NULL,
    seller_id TEXT NOT NULL,
    offered_price_per_quintal REAL NOT NULL,
    quantity_quintals REAL NOT NULL,
    delivery_terms TEXT NOT NULL,
    payment_terms TEXT NOT NULL,
    status TEXT DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'COUNTERED', 'EXPIRED')),
    last_counter_by TEXT NOT NULL,
    is_demo INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(lot_id) REFERENCES lots(id),
    FOREIGN KEY(buyer_id) REFERENCES users(id),
    FOREIGN KEY(seller_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS offer_history (
    id TEXT PRIMARY KEY,
    offer_id TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    actor_name TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    proposed_price REAL NOT NULL,
    proposed_quantity REAL NOT NULL,
    notes TEXT,
    action TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY(offer_id) REFERENCES offers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    transaction_code TEXT NOT NULL UNIQUE,
    offer_id TEXT NOT NULL,
    lot_id TEXT NOT NULL,
    buyer_id TEXT NOT NULL,
    seller_id TEXT NOT NULL,
    agreed_price_per_quintal REAL NOT NULL,
    quantity_quintals REAL NOT NULL,
    gross_amount REAL NOT NULL,
    transport_cost REAL DEFAULT 0,
    other_costs REAL DEFAULT 0,
    net_realisation REAL NOT NULL,
    status TEXT DEFAULT 'OFFERED' CHECK(status IN (
        'OFFERED', 'COUNTERED', 'ACCEPTED', 'LOGISTICS_PENDING', 
        'DISPATCHED', 'DELIVERED', 'PAYMENT_PENDING', 'PAID', 
        'DISPUTED', 'CANCELLED', 'COMPLETED'
    )),
    payment_status TEXT DEFAULT 'PENDING' CHECK(payment_status IN ('PENDING', 'INITIATED', 'PAID', 'FAILED', 'DISPUTED')),
    payment_reference TEXT,
    payment_date TEXT,
    dispatch_date TEXT,
    delivery_date TEXT,
    is_demo INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(offer_id) REFERENCES offers(id),
    FOREIGN KEY(lot_id) REFERENCES lots(id),
    FOREIGN KEY(buyer_id) REFERENCES users(id),
    FOREIGN KEY(seller_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS transaction_events (
    id TEXT PRIMARY KEY,
    transaction_id TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    actor_name TEXT NOT NULL,
    event_type TEXT NOT NULL,
    previous_status TEXT,
    new_status TEXT NOT NULL,
    metadata TEXT,
    timestamp TEXT NOT NULL,
    FOREIGN KEY(transaction_id) REFERENCES transactions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS logistics_quotes (
    id TEXT PRIMARY KEY,
    transaction_id TEXT,
    lot_id TEXT,
    origin_district TEXT NOT NULL,
    origin_lat REAL NOT NULL,
    origin_lon REAL NOT NULL,
    destination_district TEXT NOT NULL,
    destination_lat REAL NOT NULL,
    destination_lon REAL NOT NULL,
    distance_km REAL NOT NULL,
    travel_time_hours REAL NOT NULL,
    quote_amount REAL NOT NULL,
    quote_source TEXT NOT NULL, -- 'OSRM_ESTIMATE', 'USER_QUOTE', 'TRANSPORTER_CONFIRMED'
    vehicle_type TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grievances (
    id TEXT PRIMARY KEY,
    grievance_code TEXT NOT NULL UNIQUE,
    transaction_id TEXT NOT NULL,
    raised_by_id TEXT NOT NULL,
    raised_by_role TEXT NOT NULL,
    dispute_type TEXT CHECK(dispute_type IN (
        'PAYMENT_DISPUTE', 'QUALITY_DISPUTE', 'QUANTITY_DISPUTE', 
        'DELAYED_DELIVERY', 'TRANSPORT_ISSUE', 'SELLER_ISSUE', 'BUYER_ISSUE', 'OTHER'
    )) NOT NULL,
    description TEXT NOT NULL,
    evidence_notes TEXT,
    status TEXT DEFAULT 'SUBMITTED' CHECK(status IN ('SUBMITTED', 'UNDER_REVIEW', 'ACTION_REQUIRED', 'RESOLVED', 'REJECTED')),
    resolution_notes TEXT,
    resolved_by TEXT,
    resolved_at TEXT,
    is_demo INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY(transaction_id) REFERENCES transactions(id),
    FOREIGN KEY(raised_by_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS data_source_logs (
    id TEXT PRIMARY KEY,
    source_name TEXT NOT NULL,
    endpoint_url TEXT NOT NULL,
    fetch_status TEXT NOT NULL, -- 'SUCCESS', 'FAILED', 'RATE_LIMITED', 'NO_DATA'
    records_ingested INTEGER DEFAULT 0,
    error_message TEXT,
    response_time_ms INTEGER NOT NULL,
    fetch_timestamp TEXT NOT NULL
);
