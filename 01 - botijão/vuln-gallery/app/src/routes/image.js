const express = require('express');
const router = express.Router();
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');
const db = require('../utils/db');

// Configuração do multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../public/uploads'));
  },
  filename: (req, file, cb) => {
    // VULN: Usa o nome original do arquivo (pode ter caracteres perigosos)
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({ storage });

// Upload page
router.get('/upload', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/login?error=Please login first');
  }
  res.render('upload', { user: req.session.user });
});

// Upload de imagem
router.post('/upload', upload.single('image'), async (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  try {
    const { title, description } = req.body;

    // Salvar no banco
    await db.query(`
      INSERT INTO images (title, description, filename, owner_id)
      VALUES ($1, $2, $3, $4)
    `, [title, description, req.file.filename, req.session.user.id]);

    res.redirect('/gallery?message=Image uploaded!');
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// VULN: Command Injection via processamento de imagem
router.post('/process', upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const { width, height, format, quality, outputName } = req.body;

  try {
    const inputPath = req.file.path;
    // VULNERÁVEL: outputName vem direto do usuário
    const outputPath = path.join(__dirname, '../../public/uploads', outputName || 'processed.jpg');

    let pipeline = sharp(inputPath);

    if (width || height) {
      pipeline = pipeline.resize(
        width ? parseInt(width) : null,
        height ? parseInt(height) : null
      );
    }

    if (format) {
      pipeline = pipeline.toFormat(format, {
        quality: quality ? parseInt(quality) : 80
      });
    }

    await pipeline.toFile(outputPath);

    res.json({
      success: true,
      output: outputPath,
      message: 'Image processed successfully'
    });
  } catch (err) {
    res.status(500).json({
      error: err.message,
      details: err.stack
    });
  }
});

// VULN: Command Injection via exiftool/imagemagick
router.get('/metadata', (req, res) => {
  const { file } = req.query;

  if (!file) {
    return res.status(400).json({ error: 'File parameter required' });
  }

  // VULNERÁVEL: Execução de comando com input do usuário
  const cmd = `identify -verbose "${path.join(__dirname, '../../public/uploads', file)}"`;

  console.log('[DEBUG] Executing:', cmd);

  exec(cmd, (error, stdout, stderr) => {
    if (error) {
      // Tenta alternativa com file command
      const altCmd = `file "${path.join(__dirname, '../../public/uploads', file)}"`;
      exec(altCmd, (err2, stdout2, stderr2) => {
        res.json({
          command: altCmd,
          output: stdout2 || stderr2 || 'No output',
          error: err2?.message
        });
      });
    } else {
      res.json({
        command: cmd,
        output: stdout,
        stderr: stderr
      });
    }
  });
});

// VULN: Command Injection mais direto
router.post('/convert', (req, res) => {
  const { input, output, options } = req.body;

  if (!input || !output) {
    return res.status(400).json({ error: 'Input and output required' });
  }

  // VULNERÁVEL: Concatenação direta de input do usuário no comando
  const cmd = `convert "${input}" ${options || ''} "${output}"`;

  console.log('[DEBUG] Executing:', cmd);

  exec(cmd, { cwd: path.join(__dirname, '../../public/uploads') }, (error, stdout, stderr) => {
    res.json({
      command: cmd,
      output: stdout,
      stderr: stderr,
      error: error?.message
    });
  });
});

// VULN: Sharp com SVG (potencial XXE)
router.post('/svg-to-png', upload.single('svg'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No SVG file uploaded' });
  }

  try {
    const inputPath = req.file.path;
    const outputPath = inputPath.replace(/\.svg$/i, '.png');

    // Sharp processa SVG - pode ser vulnerável dependendo da versão
    await sharp(inputPath)
      .png()
      .toFile(outputPath);

    res.json({
      success: true,
      input: inputPath,
      output: outputPath
    });
  } catch (err) {
    res.status(500).json({
      error: err.message,
      stack: err.stack
    });
  }
});

// Resize endpoint com parâmetros via query
router.get('/resize', async (req, res) => {
  const { file, w, h, f } = req.query;

  if (!file) {
    return res.status(400).json({ error: 'File parameter required' });
  }

  try {
    // VULN: Path traversal combinado com Sharp
    const inputPath = path.join(__dirname, '../../public/uploads', file);

    let pipeline = sharp(inputPath);

    if (w || h) {
      pipeline = pipeline.resize(
        w ? parseInt(w) : null,
        h ? parseInt(h) : null
      );
    }

    const buffer = await pipeline.toBuffer();

    res.type(f || 'image/jpeg').send(buffer);
  } catch (err) {
    res.status(500).json({
      error: err.message,
      file: file
    });
  }
});

module.exports = router;
