ALTER TABLE products 
    RENAME COLUMN "imageUrl" TO "imageUrls",
    ALTER COLUMN "imageUrls" TYPE text[] USING string_to_array("imageUrls", ',');
