const express = require('express');
const router = express.Router();
const ejs = require('ejs');
const db = require('../utils/db');

// Middleware de "autenticação" admin (vulnerável)
const requireAdmin = (req, res, next) => {
  // VULN: Verifica apenas se existe user na sessão com role admin
  // Pode ser bypassed via SQL injection no login
  if (req.session.user && req.session.user.role === 'admin') {
    return next();
  }

  // VULN: Header bypass
  if (req.headers['x-admin-token'] === process.env.ADMIN_TOKEN) {
    return next();
  }

  res.status(403).render('error', {
    message: 'Admin access required',
    user: req.session.user
  });
};

// Admin dashboard
router.get('/', requireAdmin, async (req, res) => {
  try {
    const users = await db.query('SELECT id, username, email, role, created_at FROM users');
    const images = await db.query('SELECT COUNT(*) as count FROM images');

    res.render('admin/dashboard', {
      user: req.session.user,
      users: users.rows,
      imageCount: images.rows[0].count,
      envInfo: {
        nodeEnv: process.env.NODE_ENV,
        dbHost: process.env.DB_HOST
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// VULN: SSTI - Server-Side Template Injection
router.get('/template', requireAdmin, (req, res) => {
  const { name, greeting } = req.query;

  // Template customizado pelo usuário - VULNERÁVEL
  const template = greeting || 'Hello, <%= name %>!';

  try {
    // VULNERÁVEL: Renderiza template com input do usuário
    const rendered = ejs.render(template, {
      name: name || 'Admin',
      user: req.session.user,
      // Expõe objetos perigosos no contexto
      process: process,
      require: require
    });

    res.send(`
      <html>
        <head><title>Template Preview</title></head>
        <body>
          <h1>Template Result:</h1>
          <div>${rendered}</div>
          <hr>
          <p>Template used: <code>${template}</code></p>
          <form>
            <input name="name" placeholder="name" value="${name || ''}">
            <input name="greeting" placeholder="template" value="${greeting || ''}" style="width:400px">
            <button type="submit">Render</button>
          </form>
          <p><small>Hint: EJS uses &lt;%= %&gt; for output</small></p>
        </body>
      </html>
    `);
  } catch (err) {
    res.status(500).send(`
      <html>
        <body>
          <h1>Template Error:</h1>
          <pre>${err.message}</pre>
          <pre>${err.stack}</pre>
        </body>
      </html>
    `);
  }
});

// VULN: Expõe configurações
router.get('/config', requireAdmin, (req, res) => {
  res.json({
    database: {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      name: process.env.DB_NAME,
      user: process.env.DB_USER,
      // "Acidentalmente" expõe a senha
      password: process.env.DB_PASSWORD
    },
    app: {
      secret: process.env.SECRET_KEY,
      adminToken: process.env.ADMIN_TOKEN
    },
    system: {
      nodeVersion: process.version,
      platform: process.platform,
      cwd: process.cwd(),
      env: process.env // VULN: Expõe TODAS as envs
    }
  });
});

// VULN: Execução de query arbitrária
router.post('/query', requireAdmin, async (req, res) => {
  const { sql } = req.body;

  if (!sql) {
    return res.status(400).json({ error: 'SQL query required' });
  }

  try {
    // VULNERÁVEL: Executa qualquer query
    const result = await db.query(sql);
    res.json({
      query: sql,
      rows: result.rows,
      rowCount: result.rowCount
    });
  } catch (err) {
    res.status(500).json({
      query: sql,
      error: err.message
    });
  }
});

// Lista de secrets (só admin)
router.get('/secrets', requireAdmin, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM secrets');
    res.json({
      message: 'Congratulations! You accessed the secrets!',
      secrets: result.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Gerenciamento de usuários
router.delete('/users/:id', requireAdmin, async (req, res) => {
  try {
    await db.query('DELETE FROM users WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Promover usuário
router.post('/users/:id/promote', requireAdmin, async (req, res) => {
  try {
    await db.query("UPDATE users SET role = 'admin' WHERE id = $1", [req.params.id]);
    res.json({ success: true, message: 'User promoted to admin' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
