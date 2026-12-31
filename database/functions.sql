-- ==============================================================================
-- DATABASE FUNCTIONS
-- Safe to run directly in Supabase SQL Editor
-- ==============================================================================

-- Automatically update updated_at column on row modification
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Compute working hours between check_in and check_out
CREATE OR REPLACE FUNCTION compute_working_hours(p_in TIMESTAMPTZ, p_out TIMESTAMPTZ)
RETURNS NUMERIC AS $$
BEGIN
    IF p_in IS NULL OR p_out IS NULL THEN
        RETURN 0.00;
    END IF;
    RETURN GREATEST(0, ROUND((EXTRACT(EPOCH FROM (p_out - p_in)) / 3600.0)::NUMERIC, 2));
END;
$$ LANGUAGE plpgsql IMMUTABLE;
