-- This migration script alters the foreign key constraint on the 'products' table to set the ON DELETE behavior to SET NULL.

-- First find the constraint name
DO $$
DECLARE
  constraint_name text;
BEGIN
  SELECT tc.constraint_name INTO constraint_name
  FROM information_schema.table_constraints AS tc 
  JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
  JOIN information_schema.constraint_column_usage AS ccu 
    ON ccu.constraint_name = tc.constraint_name
  WHERE tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_name='products' 
    AND ccu.table_name='categories'
  LIMIT 1;

  IF constraint_name IS NOT NULL THEN
    EXECUTE 'ALTER TABLE products DROP CONSTRAINT "' || constraint_name || '"';
    EXECUTE 'ALTER TABLE products ADD CONSTRAINT "' || constraint_name || 
            '" FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL';
  END IF;
END $$;

-- Rename columns in the products table
ALTER TABLE products
    RENAME COLUMN "isactive" TO "is_active",
    RENAME COLUMN "costperunit" TO "cost_per_unit",
    RENAME COLUMN "imageurls" TO "images";

