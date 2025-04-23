ALTER TABLE reviews
DROP CONSTRAINT IF EXISTS "FK_reviews_product_id";

ALTER TABLE reviews
ADD CONSTRAINT "FK_reviews_product_id"
FOREIGN KEY ("product_id") REFERENCES "products"("id")
-- Ensures that deleting a product also removes associated reviews.
ON DELETE CASCADE;
