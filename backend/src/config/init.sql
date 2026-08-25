-- Create slots table
CREATE TABLE IF NOT EXISTS slots (
  id SERIAL PRIMARY KEY,
  slot_number VARCHAR(20) NOT NULL UNIQUE,
  vehicle_type VARCHAR(20) NOT NULL CHECK (vehicle_type IN ('BIKE', 'CAR', 'TRUCK')),
  is_occupied BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create tickets table
CREATE TABLE IF NOT EXISTS tickets (
  id SERIAL PRIMARY KEY,
  ticket_number VARCHAR(50) NOT NULL UNIQUE,
  vehicle_number VARCHAR(50) NOT NULL,
  vehicle_type VARCHAR(20) NOT NULL CHECK (vehicle_type IN ('BIKE', 'CAR', 'TRUCK')),
  slot_id INTEGER REFERENCES slots(id) ON DELETE SET NULL,
  entry_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  exit_time TIMESTAMP,
  amount_charged DECIMAL(10, 2),
  status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'COMPLETED')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_slots_vehicle_type ON slots(vehicle_type);
CREATE INDEX IF NOT EXISTS idx_slots_occupied ON slots(is_occupied);
CREATE INDEX IF NOT EXISTS idx_tickets_vehicle_number ON tickets(vehicle_number);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_slot_id ON tickets(slot_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers to auto-update updated_at
DROP TRIGGER IF EXISTS update_slots_updated_at ON slots;
CREATE TRIGGER update_slots_updated_at BEFORE UPDATE ON slots
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_tickets_updated_at ON tickets;
CREATE TRIGGER update_tickets_updated_at BEFORE UPDATE ON tickets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Seed initial slots (5 Bikes, 5 Cars, 2 Trucks) - Only if no slots exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM slots) THEN
        -- Insert bike slots
        INSERT INTO slots (slot_number, vehicle_type, is_occupied) VALUES
        ('B-001', 'BIKE', FALSE),
        ('B-002', 'BIKE', FALSE),
        ('B-003', 'BIKE', FALSE),
        ('B-004', 'BIKE', FALSE),
        ('B-005', 'BIKE', FALSE);

        -- Insert car slots
        INSERT INTO slots (slot_number, vehicle_type, is_occupied) VALUES
        ('C-001', 'CAR', FALSE),
        ('C-002', 'CAR', FALSE),
        ('C-003', 'CAR', FALSE),
        ('C-004', 'CAR', FALSE),
        ('C-005', 'CAR', FALSE);

        -- Insert truck slots
        INSERT INTO slots (slot_number, vehicle_type, is_occupied) VALUES
        ('T-001', 'TRUCK', FALSE),
        ('T-002', 'TRUCK', FALSE);
        
        RAISE NOTICE 'Initial slots seeded successfully';
    ELSE
        RAISE NOTICE 'Slots already exist, skipping seed';
    END IF;
END $$;
