const express = require('express');
const router = express.Router();
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const db = require('../utils/db');

// API Info
router.get('/', (req, res) => {
  res.json({
    name: 'Vuln Gallery API',
    version: '1.0.0',
    endpoints: [
      'GET /api/images',
      'GET /api/users',
      'GET /api/fetch?url=',
      'POST /api/webhook',
      'GET /api/health'
    ]
  });
});

// Lista de imagens (API)
router.get('/images', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT i.id, i.title, i.filename, u.username as owner
      FROM images i
      LEFT JOIN users u ON i.owner_id = u.id
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// VULN: SSRF - Fetch URL arbitrária
router.get('/fetch', async (req, res) => {
  const { url } = req.query;

  if (!url) {
    return res.status(400).json({
      error: 'URL parameter required',
      hint: 'Try /api/fetch?url=http://example.com'
    });
  }

  try {
    console.log('[DEBUG] Fetching URL:', url);

    // VULNERÁVEL: Não valida o destino da URL
    // Permite acessar serviços internos, metadata endpoints, etc.
    const response = await axios.get(url, {
      timeout: 5000,
      maxRedirects: 5,
      validateStatus: () => true // Aceita qualquer status
    });

    res.json({
      url: url,
      status: response.status,
      headers: response.headers,
      data: response.data
    });
  } catch (err) {
    res.status(500).json({
      url: url,
      error: err.message,
      code: err.code
    });
  }
});

// VULN: SSRF via webhook
router.post('/webhook', async (req, res) => {
  const { callback_url, event, data } = req.body;

  if (!callback_url) {
    return res.status(400).json({ error: 'callback_url required' });
  }

  try {
    // VULNERÁVEL: Faz request para URL fornecida pelo usuário
    const response = await axios.post(callback_url, {
      event: event || 'test',
      data: data || {},
      timestamp: new Date().toISOString(),
      source: 'vuln-gallery'
    }, {
      timeout: 5000,
      validateStatus: () => true
    });

    res.json({
      success: true,
      callback_url: callback_url,
      response_status: response.status,
      response_data: response.data
    });
  } catch (err) {
    res.json({
      success: false,
      callback_url: callback_url,
      error: err.message
    });
  }
});

// VULN: SSRF com file:// protocol
router.get('/preview', async (req, res) => {
  const { url } = req.query;

  if (!url) {
    return res.status(400).json({ error: 'URL required' });
  }

  // VULNERÁVEL: Axios pode suportar file:// em algumas configs
  // Além disso, não valida o protocolo
  try {
    if (url.startsWith('file://')) {
      // Leitura direta de arquivo
      const filePath = url.replace('file://', '');
      const content = fs.readFileSync(filePath, 'utf8');
      return res.json({
        protocol: 'file',
        path: filePath,
        content: content
      });
    }

    const response = await axios.get(url, { timeout: 5000 });
    res.json({
      protocol: 'http',
      url: url,
      content: response.data
    });
  } catch (err) {
    res.status(500).json({
      error: err.message,
      url: url
    });
  }
});

// Health check (expõe info interna)
router.get('/health', async (req, res) => {
  try {
    // Testa conexão com banco
    await db.query('SELECT 1');

    res.json({
      status: 'healthy',
      database: 'connected',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      // VULN: Expõe informações internas
      internal: {
        pid: process.pid,
        cwd: process.cwd(),
        nodeVersion: process.version,
        dbHost: process.env.DB_HOST,
        dbName: process.env.DB_NAME
      }
    });
  } catch (err) {
    res.status(500).json({
      status: 'unhealthy',
      error: err.message
    });
  }
});

// Internal endpoint (deveria ser inacessível externamente)
router.get('/internal/flag', (req, res) => {
  // Verifica se a request vem de dentro da rede Docker
  const clientIP = req.ip || req.connection.remoteAddress;

  res.json({
    message: 'Internal API accessed!',
    flag: 'FLAG{ssrf_t0_1nt3rn4l_4p1}',
    your_ip: clientIP,
    hint: 'This endpoint should only be accessible from internal network'
  });
});

// Simula um serviço interno de configuração
router.get('/internal/config', (req, res) => {
  res.json({
    internal_service: true,
    config: {
      master_password: 'FLAG{1nt3rn4l_c0nf1g_l34k}',
      api_keys: {
        stripe: 'sk_test_fake123',
        aws: 'AKIA_FAKE_KEY_123'
      },
      database_url: `postgres://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}/${process.env.DB_NAME}`
    }
  });
});

module.exports = router;
