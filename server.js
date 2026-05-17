require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const fs = require('fs');
const connectDB = require('./config/db');
const { checkSession } = require('./middleware/auth');

const app = express();

// Connect to MongoDB
connectDB();

// Ensure upload directory exists
const uploadDir = path.join(__dirname, 'public/uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Set EJS view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Body parser middlewares
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Session middleware configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'ipca_gestao_academica_secret_key_12345',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    maxAge: 30 * 60 * 1000, // 30 minutes
    secure: false // Set to true if using HTTPS
  }
}));

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// Global variables for templates (accessible in all EJS views)
app.use((req, res, next) => {
  res.locals.user_id = req.session.user_id || null;
  res.locals.nome = req.session.nome || null;
  res.locals.perfil = req.session.perfil || null;
  next();
});

// Import router modules
const authRoutes = require('./routes/auth');
const alunoRoutes = require('./routes/aluno');
const funcionarioRoutes = require('./routes/funcionario');
const gestorRoutes = require('./routes/gestor');

// Mount routes
app.use('/auth', authRoutes);
app.use('/aluno', alunoRoutes);
app.use('/funcionario', funcionarioRoutes);
app.use('/gestor', gestorRoutes);

// Root route (Dashboard / Landing Page)
app.get('/', checkSession, (req, res) => {
  res.render('index');
});

// 404 Route handler
app.use((req, res) => {
  if (req.session.user_id) {
    res.status(404).redirect('/');
  } else {
    res.status(404).redirect('/auth/login');
  }
});

// Start express server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor a correr na porta ${PORT}`);
  console.log(`Aceda a http://localhost:${PORT}`);
});
