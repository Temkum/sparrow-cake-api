DROP TABLE IF EXISTS users;

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(10) NOT NULL,
    reviews TEXT[] NULL,
    is_active BOOLEAN DEFAULT TRUE,
    createdAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_name ON users (name);
CREATE INDEX idx_email ON users (email);
CREATE INDEX idx_role ON users (role);
CREATE INDEX idx_createdAt ON users (createdAt);
CREATE INDEX idx_updatedAt ON users (updatedAt);

-- update the existing data in the table
UPDATE users
SET role = 'user';

-- change column from role_id to role
ALTER TABLE users
    RENAME COLUMN role_id TO role;

ALTER TABLE users
ADD COLUMN reset_token VARCHAR(255),
ADD COLUMN reset_token_expires TIMESTAMP WITH TIME ZONE;

