-- VulnLab Database Schema
-- Banco de dados para laboratorio de seguranca

USE vulndb;

-- Tabela de usuarios
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,  -- VULN: Senhas em texto plano!
    email VARCHAR(100),
    role VARCHAR(20) DEFAULT 'user',
    api_key VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de produtos
CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price DECIMAL(10,2),
    stock INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de comentarios
CREATE TABLE comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    comment TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de flags (secreta)
CREATE TABLE flags (
    id INT AUTO_INCREMENT PRIMARY KEY,
    challenge VARCHAR(50) NOT NULL,
    flag VARCHAR(100) NOT NULL,
    points INT DEFAULT 100
);

-- Tabela de sessoes
CREATE TABLE sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    token VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Dados iniciais - Usuarios
INSERT INTO users (username, password, email, role, api_key) VALUES
('admin', 'admin123', 'admin@vulnlab.local', 'admin', 'sk_admin_super_secret_key'),
('john', 'password123', 'john@email.com', 'user', 'sk_user_john_key'),
('jane', 'jane2024', 'jane@email.com', 'user', 'sk_user_jane_key'),
('guest', 'guest', 'guest@vulnlab.local', 'guest', NULL),
('flag_keeper', 'FLAG{sql_1nj3ct10n_m4st3r}', 'flags@vulnlab.local', 'system', 'FLAG{1d0r_4cc3ss_c0ntr0l_f41l}');

-- Dados iniciais - Produtos
INSERT INTO products (name, description, price, stock) VALUES
('Laptop Gamer', 'Notebook com RTX 4080 e 32GB RAM', 8999.99, 10),
('Mouse Wireless', 'Mouse ergonomico sem fio', 149.90, 50),
('Teclado Mecanico', 'Switches Cherry MX Blue', 499.90, 25),
('Monitor 27"', 'Monitor 4K IPS 144Hz', 2499.90, 15),
('Headset Gamer', 'Som surround 7.1 virtual', 299.90, 30),
('Webcam HD', 'Camera 1080p com microfone', 199.90, 40),
('SSD 1TB', 'SSD NVMe alta velocidade', 599.90, 20),
('Cadeira Gamer', 'Cadeira ergonomica reclinavel', 1299.90, 8);

-- Dados iniciais - Comentarios (alguns maliciosos para demonstrar XSS persistido)
INSERT INTO comments (username, comment) VALUES
('Maria', 'Otimo site! Recomendo!'),
('Pedro', 'Entrega rapida, produto de qualidade.'),
('Ana', 'Precos competitivos!');

-- Dados iniciais - Flags
INSERT INTO flags (challenge, flag, points) VALUES
('xss_stored', 'FLAG{xss_st0r3d_1s_d4ng3r0us}', 100),
('sql_injection', 'FLAG{sql_1nj3ct10n_m4st3r}', 150),
('prototype_pollution', 'FLAG{pr0t0typ3_p0llut10n_pwn3d}', 200),
('idor', 'FLAG{1d0r_4cc3ss_c0ntr0l_f41l}', 100),
('broken_auth', 'FLAG{br0k3n_4uth_byp4ss3d}', 150),
('csrf', 'FLAG{csrf_f0rg3ry_succ3ss}', 100),
('dom_clobbering', 'FLAG{d0m_cl0bb3r1ng_m4st3r}', 150),
('postmessage', 'FLAG{p0stm3ss4g3_0r1g1n_byp4ss}', 100),
('directory_listing', 'FLAG{d1r3ct0ry_l1st1ng_3xp0s3d}', 50),
('secret_master', 'FLAG{y0u_f0und_4ll_th3_s3cr3ts}', 500);

-- Indice para busca de produtos (usado na SQL injection)
CREATE INDEX idx_products_name ON products(name);
