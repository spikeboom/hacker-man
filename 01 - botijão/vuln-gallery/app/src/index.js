const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const session = require('express-session');

const authRoutes = require('./routes/auth');
const galleryRoutes = require('./routes/gallery');
const imageRoutes = require('./routes/image');
const adminRoutes = require('./routes/admin');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = 3000;

// View engine - EJS (vulnerável a SSTI)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(session({
  secret: 'weak-session-secret',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false }
}));

// Static files
app.use('/static', express.static(path.join(__dirname, '../public')));
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));

// Routes
app.use('/', authRoutes);
app.use('/gallery', galleryRoutes);
app.use('/image', imageRoutes);
app.use('/admin', adminRoutes);
app.use('/api', apiRoutes);

// Home
app.get('/', (req, res) => {
  res.render('index', {
    user: req.session.user || null,
    message: req.query.message || null
  });
});

// Debug endpoint (vulnerável - expõe informações)
app.get('/debug', (req, res) => {
  if (req.query.show === 'env') {
    // VULN: Expõe variáveis de ambiente
    res.json({
      hint: "Algumas informações de debug...",
      node_env: process.env.NODE_ENV,
      // "Acidentalmente" expõe mais do que deveria
      partial_config: {
        db_host: process.env.DB_HOST,
        db_name: process.env.DB_NAME
      }
    });
  } else {
    res.json({
      status: 'ok',
      hint: 'Try ?show=env for more info'
    });
  }
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  // VULN: Error disclosure
  res.status(500).json({
    error: err.message,
    stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Vulnerable Gallery running on port ${PORT}`);
  console.log('WARNING: This application is intentionally vulnerable!');
});
