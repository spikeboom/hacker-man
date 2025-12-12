const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const db = require('../utils/db');

// Lista de imagens
router.get('/', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT i.*, u.username as owner_name
      FROM images i
      LEFT JOIN users u ON i.owner_id = u.id
      ORDER BY i.created_at DESC
    `);

    res.render('gallery', {
      images: result.rows,
      user: req.session.user,
      message: req.query.message
    });
  } catch (err) {
    res.render('gallery', {
      images: [],
      user: req.session.user,
      error: err.message
    });
  }
});

// VULN: Path Traversal - Download de arquivo
router.get('/download', (req, res) => {
  const { file } = req.query;

  if (!file) {
    return res.status(400).json({ error: 'File parameter required' });
  }

  // VULNERÁVEL: Não sanitiza o caminho - permite ../../
  const filePath = path.join(__dirname, '../../public/uploads', file);

  console.log('[DEBUG] Attempting to read:', filePath);

  // Sem validação de path traversal
  if (fs.existsSync(filePath)) {
    res.download(filePath);
  } else {
    res.status(404).json({ error: 'File not found', attempted: filePath });
  }
});

// VULN: Path Traversal - Visualização de arquivo
router.get('/view', (req, res) => {
  const { file } = req.query;

  if (!file) {
    return res.status(400).json({ error: 'File parameter required' });
  }

  // VULNERÁVEL: Permite ler qualquer arquivo do sistema
  const filePath = path.join(__dirname, '../../public/uploads', file);

  try {
    const content = fs.readFileSync(filePath, 'utf8');
    res.type('text/plain').send(content);
  } catch (err) {
    res.status(404).json({
      error: 'Cannot read file',
      details: err.message,
      path: filePath
    });
  }
});

// VULN: Directory listing
router.get('/list', (req, res) => {
  const { dir } = req.query;

  // VULNERÁVEL: Lista qualquer diretório
  const dirPath = dir
    ? path.join(__dirname, '../../public/uploads', dir)
    : path.join(__dirname, '../../public/uploads');

  try {
    const files = fs.readdirSync(dirPath);
    res.json({
      directory: dirPath,
      files: files
    });
  } catch (err) {
    res.status(500).json({
      error: err.message,
      attempted: dirPath
    });
  }
});

// Detalhes de uma imagem
router.get('/:id', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT i.*, u.username as owner_name
      FROM images i
      LEFT JOIN users u ON i.owner_id = u.id
      WHERE i.id = $1
    `, [req.params.id]);

    if (result.rows.length === 0) {
      return res.status(404).render('error', {
        message: 'Image not found',
        user: req.session.user
      });
    }

    res.render('image-detail', {
      image: result.rows[0],
      user: req.session.user
    });
  } catch (err) {
    res.status(500).render('error', {
      message: err.message,
      user: req.session.user
    });
  }
});

module.exports = router;
