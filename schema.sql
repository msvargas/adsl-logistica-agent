-- Drop old Spanish tables if they exist
DROP TABLE IF EXISTS programacion;
DROP TABLE IF EXISTS vehiculos;
DROP TABLE IF EXISTS estado_sesion;

-- Table for available vehicles (owned fleet and fixed third parties)
DROP TABLE IF EXISTS vehicles;
CREATE TABLE vehicles (
    license_plate TEXT PRIMARY KEY,
    model_line TEXT NOT NULL,
    capacity_kg INTEGER NOT NULL,
    type TEXT NOT NULL DEFAULT 'OWNED',
    status TEXT NOT NULL DEFAULT 'AVAILABLE'
);

-- Table for scheduling records
DROP TABLE IF EXISTS schedules;
CREATE TABLE schedules (
    id TEXT PRIMARY KEY,
    service_order TEXT,
    client_id TEXT NOT NULL,
    origin TEXT NOT NULL,
    destination TEXT NOT NULL,
    weight_kg REAL NOT NULL,
    vehicle_license_plate TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'SCHEDULED',
    photo_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_license_plate) REFERENCES vehicles(license_plate)
);

-- Table to handle the bot's conversational state
DROP TABLE IF EXISTS session_state;
CREATE TABLE session_state (
    phone_number TEXT PRIMARY KEY,
    state TEXT NOT NULL,
    context_json TEXT, -- To store partial data (origin, destination, etc.) before confirming
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Seed Data (Test Vehicles)
INSERT INTO vehicles (license_plate, model_line, capacity_kg, type, status) VALUES 
('XYZ123', 'NLR', 3000, 'OWNED', 'AVAILABLE'),
('ABC987', 'NH', 5000, 'OWNED', 'AVAILABLE'),
('DEF456', 'FRR', 10000, 'THIRD_PARTY', 'AVAILABLE');
