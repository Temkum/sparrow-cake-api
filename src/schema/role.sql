CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description TEXT
);

-- populate the roles table
INSERT INTO roles (name, description) VALUES
    ('admin', 'Administrator with full access'),
    ('editor', 'Can create and edit content'),
    ('viewer', 'Can view content but cannot edit'),
    ('user', 'Basic user with limited access');

-- Alter the users table to add a role_id column
ALTER TABLE users
ADD COLUMN role_id INT REFERENCES roles(id) ON DELETE SET NULL;

-- function to assign a role to a user
CREATE OR REPLACE FUNCTION assign_role(user_id INT, role_name VARCHAR(50))
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE users
    SET role_id = (SELECT id FROM roles WHERE name = role_name)
    WHERE id = user_id;
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- alternative function to assign a role to a user
CREATE OR REPLACE FUNCTION assign_user_role(user_id INT, role_name VARCHAR(50))
RETURNS VOID AS $$
DECLARE
    role_id INT;
BEGIN
    -- Get the role ID for the given role name
    SELECT id INTO role_id FROM roles WHERE name = role_name;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Role % does not exist', role_name;
    END IF;

    -- Update the user's role
    UPDATE users SET role_id = role_id WHERE id = user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'User with ID % does not exist', user_id;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- function to remove a role from a user
CREATE OR REPLACE FUNCTION remove_role(user_id INT, role_name VARCHAR(50))
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE users
    SET role_id = NULL
    WHERE id = user_id AND role_id = (SELECT id FROM roles WHERE name = role_name);
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- function to get a user's role
CREATE OR REPLACE FUNCTION get_user_role(user_id INT)
RETURNS VARCHAR(50) AS $$
BEGIN
    RETURN (SELECT name FROM roles WHERE id = (SELECT role_id FROM users WHERE id = user_id));
END;
$$ LANGUAGE plpgsql;

-- function to get all users with a specific role
CREATE OR REPLACE FUNCTION get_users_by_role(role_name VARCHAR(50))
RETURNS TABLE(user_id INT, name VARCHAR(50), email VARCHAR(255), role VARCHAR(50)) AS $$
BEGIN
    RETURN QUERY
    SELECT u.id, u.name, u.email, r.name AS role
    FROM users u
    JOIN roles r ON u.role_id = r.id
    WHERE r.name = role_name;
END;
$$ LANGUAGE plpgsql;

-- remove the role_id column from the users table
ALTER TABLE users DROP COLUMN role_id;

-- get users along with their roles
SELECT u.id, u.name, u.email, r.name AS role
FROM users u
LEFT JOIN roles r ON u.role_id = r.id;

-- rename user table to users
ALTER TABLE user RENAME TO users;

-- drop database
DROP DATABASE database_name;

-- drop all tables
DO $$ DECLARE
    r RECORD;
BEGIN
    -- Disable triggers
    EXECUTE 'ALTER TABLE ALL IN SCHEMA public DISABLE TRIGGER ALL';
    
    -- Drop all tables
    FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
        EXECUTE 'DROP TABLE IF EXISTS ' || quote_ident(r.tablename) || ' CASCADE';
    END LOOP;

    -- Enable triggers
    EXECUTE 'ALTER TABLE ALL IN SCHEMA public ENABLE TRIGGER ALL';
END $$;



