-- VulnGallery Database Initialization
-- This script creates tables and populates them with test data

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(100),
    role VARCHAR(20) DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Images table
CREATE TABLE IF NOT EXISTS images (
    id SERIAL PRIMARY KEY,
    title VARCHAR(100),
    description TEXT,
    filename VARCHAR(255) NOT NULL,
    owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Secrets table (target for SQL injection)
CREATE TABLE IF NOT EXISTS secrets (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    value TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- API Keys table (more secrets to find)
CREATE TABLE IF NOT EXISTS api_keys (
    id SERIAL PRIMARY KEY,
    service VARCHAR(50) NOT NULL,
    key_value VARCHAR(255) NOT NULL,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert test users
INSERT INTO users (username, password, email, role) VALUES
    ('admin', 'sup3r_s3cr3t_4dm1n_p4ss!', 'admin@vulngallery.local', 'admin'),
    ('user', 'user123', 'user@vulngallery.local', 'user'),
    ('guest', 'guest123', 'guest@vulngallery.local', 'user'),
    ('john', 'password123', 'john@example.com', 'user'),
    ('jane', 'qwerty', 'jane@example.com', 'user'),
    ('developer', 'd3v_4cc0unt!', 'dev@vulngallery.local', 'user');

-- Insert secrets (FLAGS!)
INSERT INTO secrets (name, value) VALUES
    ('database_flag', 'FLAG{sql_1nj3ct10n_m4st3r}'),
    ('admin_password_hint', 'The admin password is stored in plain text... check the users table!'),
    ('secret_endpoint', '/api/internal/config has more secrets'),
    ('master_key', 'FLAG{s3cr3ts_t4bl3_f0und}'),
    ('backup_codes', '12345-67890-ABCDE-FGHIJ'),
    ('encryption_key', 'AES256-KEY-XXXXXXXXXXXXXXXX');

-- Insert fake API keys
INSERT INTO api_keys (service, key_value) VALUES
    ('stripe_test', 'sk_test_FLAG{4p1_k3ys_3xp0s3d}'),
    ('aws_access', 'AKIAFLAG{4ws_cr3ds_l34k3d}'),
    ('github_token', 'ghp_FLAG{g1thub_t0k3n_st0l3n}'),
    ('sendgrid', 'SG.FLAG{s3ndgr1d_4p1_k3y}'),
    ('twilio', 'TWFLAG{tw1l10_s1d_l34k}');

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_images_owner ON images(owner_id);

-- Grant permissions
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO gallery_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO gallery_user;

-- Some interesting comments in the database
COMMENT ON TABLE secrets IS 'DO NOT EXPOSE THIS TABLE - Contains sensitive data including FLAGS';
COMMENT ON TABLE api_keys IS 'Third-party API keys - KEEP SECURE';
COMMENT ON COLUMN users.password IS 'TODO: Implement proper password hashing!';
