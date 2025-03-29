CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    imageUrls TEXT[] NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    description TEXT NOT NULL,
    categoryIds INT[] REFERENCES categories(id) ON DELETE SET NULL,
    quantity INT NOT NULL,
    stock INT NOT NULL,
    rating DECIMAL(2, 1) NOT NULL,
    numReviews INT NOT NULL,
    isActive BOOLEAN DEFAULT TRUE,
    createdAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- create indexes for faster data querying
CREATE INDEX idx_title ON products (title);
CREATE INDEX idx_categoryId ON products (category);
CREATE INDEX idx_rating ON products (rating);
CREATE INDEX idx_num_reviews ON products (numReviews);

-- update the existing data in the table
UPDATE products
SET imageUrls = ARRAY(SELECT img_url FROM product_images WHERE product_id = products.id);

-- remove the product_images table
DROP TABLE product_images;

-- remove the product_id column from the products table
ALTER TABLE products DROP COLUMN product_id;

-- rename the title column to name
ALTER TABLE products RENAME COLUMN name TO title;

-- update the data type of the imageUrls column to text[]
ALTER TABLE products ALTER COLUMN imageUrls TYPE text[];

ALTER TABLE products 
    RENAME COLUMN "imageUrl" TO "imageUrls",
    ALTER COLUMN "imageUrls" TYPE text[] USING string_to_array("imageUrls", ',');

ALTER TABLE products 
    ALTER COLUMN "imageUrls" SET NOT NULL;

ALTER TABLE products
    ADD COLUMN "price" DECIMAL(10, 2) NOT NULL,
    ADD COLUMN "description" TEXT NOT NULL,
    ADD COLUMN "category" VARCHAR(50) NOT NULL,
    ADD COLUMN "stock" INT NOT NULL,
    ADD COLUMN "rating" DECIMAL(2, 1) NOT NULL,
    ADD COLUMN "numReviews" INT NOT NULL;

ALTER TABLE products
    ADD COLUMN "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;

-- delete category_id column from products table
ALTER TABLE products 
DROP CONSTRAINT FK_ff0c0301a95e517153df97f6812,
ADD CONSTRAINT FK_ff0c0301a95e517153df97f6812
FOREIGN KEY (category_id) REFERENCES categories(id)
ON DELETE SET NULL;
