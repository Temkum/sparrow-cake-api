-- Add the Cancelled status to the orders_status_enum type
ALTER TYPE orders_status_enum ADD VALUE IF NOT EXISTS 'Cancelled'; 