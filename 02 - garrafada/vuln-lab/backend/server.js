const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const _ = require('lodash');

const app = express();

// VULNERABILIDADE: CORS muito permissivo
app.use(cors({
  origin: true,
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Conexao com banco
let db;
async function initDB() {
  db = await mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true
  });
  console.log('Conectado ao banco de dados');
}

// ============================================
// VULNERABILIDADE 1: XSS Stored
// Os comentarios sao salvos sem sanitizacao
// ============================================
app.post('/api/comments', async (req, res) => {
  const { username, comment } = req.body;

  // VULN: Nenhuma sanitizacao - salva direto no banco
  try {
    await db.execute(
      'INSERT INTO comments (username, comment) VALUES (?, ?)',
      [username, comment]
    );
    res.json({ success: true, message: 'Comentario adicionado!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/comments', async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT * FROM comments ORDER BY created_at DESC');
    // VULN: Retorna dados sem sanitizacao
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// VULNERABILIDADE 2: Prototype Pollution
// Usando merge inseguro com lodash
// ============================================
app.post('/api/settings', (req, res) => {
  let userSettings = {};

  // VULN: Merge profundo permite prototype pollution
  // Payload: {"__proto__": {"isAdmin": true}}
  _.merge(userSettings, req.body);

  res.json({
    success: true,
    settings: userSettings,
    // Isso mostrara se o prototype foi poluido
    isAdmin: ({}).isAdmin || false
  });
});

// ============================================
// VULNERABILIDADE 3: SQL Injection
// Para demonstrar junto com XSS
// ============================================
app.get('/api/search', async (req, res) => {
  const { q } = req.query;

  try {
    // VULN: Concatenacao direta na query
    const [rows] = await db.execute(
      `SELECT * FROM products WHERE name LIKE '%${q}%'`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// VULNERABILIDADE 4: Broken Authentication
// JWT sem validacao adequada
// ============================================
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;

  try {
    // VULN: Query vulneravel a SQL Injection no login
    const [rows] = await db.execute(
      `SELECT * FROM users WHERE username = '${username}' AND password = '${password}'`
    );

    if (rows.length > 0) {
      // VULN: Secret fraco e previsivel
      const token = jwt.sign(
        { userId: rows[0].id, username: rows[0].username, role: rows[0].role },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      // VULN: Cookie sem flags de seguranca
      res.cookie('token', token, {
        httpOnly: false,  // VULN: Acessivel via JS
        secure: false,    // VULN: Transmitido sem HTTPS
        sameSite: 'none'  // VULN: Permite CSRF
      });

      res.json({ success: true, token, user: rows[0] });
    } else {
      res.status(401).json({ error: 'Credenciais invalidas' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// VULNERABILIDADE 5: IDOR (Insecure Direct Object Reference)
// Acesso a dados de outros usuarios
// ============================================
app.get('/api/users/:id', async (req, res) => {
  try {
    // VULN: Nao verifica se o usuario tem permissao
    const [rows] = await db.execute(
      'SELECT * FROM users WHERE id = ?',
      [req.params.id]
    );

    if (rows.length > 0) {
      // VULN: Expoe dados sensiveis incluindo senha
      res.json(rows[0]);
    } else {
      res.status(404).json({ error: 'Usuario nao encontrado' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// VULNERABILIDADE 6: Open Redirect
// Redirecionamento sem validacao
// ============================================
app.get('/api/redirect', (req, res) => {
  const { url } = req.query;
  // VULN: Redireciona para qualquer URL
  res.redirect(url);
});

// ============================================
// VULNERABILIDADE 7: Server-Side Request Forgery (SSRF)
// Fetch de URL arbitraria
// ============================================
app.get('/api/fetch-url', async (req, res) => {
  const { url } = req.query;

  try {
    // VULN: Busca qualquer URL, incluindo internas
    const response = await fetch(url);
    const data = await response.text();
    res.send(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// VULNERABILIDADE 8: Insecure postMessage handler
// Endpoint que simula comunicacao via postMessage
// ============================================
app.get('/api/config', (req, res) => {
  // VULN: Expoe configuracao sensivel
  res.json({
    apiKey: 'sk_live_12345_secret_key',
    adminEmail: 'admin@vulnlab.local',
    debugMode: true,
    internalEndpoints: [
      'http://internal-api:3000/admin',
      'http://database:3306'
    ]
  });
});

// ============================================
// FLAG endpoints para CTF
// ============================================
const FLAGS = {
  xss: 'FLAG{xss_st0r3d_1s_d4ng3r0us}',
  sqli: 'FLAG{sql_1nj3ct10n_m4st3r}',
  prototype: 'FLAG{pr0t0typ3_p0llut10n_pwn3d}',
  idor: 'FLAG{1d0r_4cc3ss_c0ntr0l_f41l}',
  auth: 'FLAG{br0k3n_4uth_byp4ss3d}'
};

app.get('/api/flag/:challenge', (req, res) => {
  const { challenge } = req.params;

  // Verifica condicoes para liberar flag
  if (challenge === 'prototype' && ({}).isAdmin === true) {
    return res.json({ flag: FLAGS.prototype });
  }

  // Outras flags precisam de condicoes especificas
  res.status(403).json({ error: 'Condicoes nao atendidas para esta flag' });
});

// Admin endpoint (protegido de forma vulneravel)
app.get('/api/admin/flags', (req, res) => {
  // VULN: Verifica apenas se isAdmin existe no prototype
  if (({}).isAdmin) {
    return res.json({ flags: FLAGS });
  }
  res.status(403).json({ error: 'Acesso negado' });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Iniciar servidor
const PORT = 3000;
initDB().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Backend rodando na porta ${PORT}`);
  });
}).catch(err => {
  console.error('Erro ao conectar ao banco:', err);
  process.exit(1);
});
