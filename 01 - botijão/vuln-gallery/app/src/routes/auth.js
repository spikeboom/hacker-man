const express = require('express');
const router = express.Router();
const db = require('../utils/db');

// Login page
router.get('/login', (req, res) => {
  res.render('login', {
    error: req.query.error || null,
    user: req.session.user || null
  });
});

// VULN: SQL Injection - Login bypass e data extraction
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  try {
    // VULNERÁVEL: Concatenação direta de input do usuário
    const query = `
      SELECT id, username, role, email
      FROM users
      WHERE username = '${username}'
      AND password = '${password}'
    `;

    console.log('[DEBUG] Query:', query); // Ajuda no debug

    const result = await db.query(query);

    if (result.rows.length > 0) {
      req.session.user = result.rows[0];
      res.redirect('/gallery?message=Welcome back!');
    } else {
      res.redirect('/login?error=Invalid credentials');
    }
  } catch (err) {
    // VULN: Error disclosure
    res.redirect(`/login?error=${encodeURIComponent(err.message)}`);
  }
});

// Register page
router.get('/register', (req, res) => {
  res.render('register', {
    error: req.query.error || null,
    user: req.session.user || null
  });
});

// VULN: SQL Injection no registro também
router.post('/register', async (req, res) => {
  const { username, password, email } = req.body;

  try {
    // VULNERÁVEL: Concatenação direta
    const query = `
      INSERT INTO users (username, password, email, role)
      VALUES ('${username}', '${password}', '${email}', 'user')
      RETURNING id, username, role, email
    `;

    const result = await db.query(query);
    req.session.user = result.rows[0];
    res.redirect('/gallery?message=Account created!');
  } catch (err) {
    res.redirect(`/register?error=${encodeURIComponent(err.message)}`);
  }
});

// Search users - VULN: SQL Injection com UNION
router.get('/search', async (req, res) => {
  const { q } = req.query;

  if (!q) {
    return res.render('search', { users: [], query: '', user: req.session.user });
  }

  try {
    // VULNERÁVEL: Permite UNION-based SQL injection
    const query = `
      SELECT id, username, email, role
      FROM users
      WHERE username LIKE '%${q}%'
      OR email LIKE '%${q}%'
    `;

    const result = await db.query(query);
    res.render('search', {
      users: result.rows,
      query: q,
      user: req.session.user
    });
  } catch (err) {
    res.render('search', {
      users: [],
      query: q,
      error: err.message,
      user: req.session.user
    });
  }
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/?message=Logged out');
});

module.exports = router;
