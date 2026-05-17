const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const Utilizador = require('../models/Utilizador');

// GET Login Page
router.get('/login', (req, res) => {
  if (req.session.user_id) {
    return res.redirect('/');
  }
  
  const erro = req.query.erro ? 'Email ou palavra-passe incorretos.' : '';
  const timeout = req.query.timeout === '1';
  
  res.render('auth/login', { erro, timeout });
});

// POST Login Action
router.post('/login', async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';
  
  try {
    if (!email || !password) {
      return res.render('auth/login', { erro: 'Preencha todos os campos.', timeout: false });
    }
    
    const user = await Utilizador.findOne({ email, ativo: true });
    
    if (user && await bcrypt.compare(password, user.password_hash)) {
      req.session.user_id = user._id.toString();
      req.session.nome = user.nome;
      req.session.perfil = user.perfil;
      req.session.last_activity = Date.now();
      
      return res.redirect('/');
    }
    
    res.render('auth/login', { erro: 'Email ou palavra-passe incorretos.', timeout: false });
  } catch (err) {
    console.error(err);
    res.render('auth/login', { erro: 'Ocorreu um erro no servidor. Tente novamente.', timeout: false });
  }
});

// GET Register Page
router.get('/register', (req, res) => {
  if (req.session.user_id) {
    return res.redirect('/');
  }
  res.render('auth/register', { erro: '', msg: '' });
});

// POST Register Action
router.post('/register', async (req, res) => {
  const { nome, email, password, perfil } = req.body;
  
  try {
    if (!nome || !email || !password || !perfil) {
      return res.render('auth/register', { erro: 'Preencha todos os campos obrigatórios.', msg: '' });
    }
    
    // Check if email already exists
    const emailLower = email.trim().toLowerCase();
    const dup = await Utilizador.findOne({ email: emailLower });
    if (dup) {
      return res.render('auth/register', { erro: 'Este email já está registado.', msg: '' });
    }
    
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    
    await Utilizador.create({
      nome: nome.trim(),
      email: emailLower,
      password_hash: passwordHash,
      perfil,
      ativo: true
    });
    
    res.render('auth/register', { erro: '', msg: 'Conta criada com sucesso! Já pode iniciar sessão.' });
  } catch (err) {
    console.error(err);
    res.render('auth/register', { erro: 'Erro ao registar utilizador. Tente novamente.', msg: '' });
  }
});

// GET Logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) console.error(err);
    res.redirect('/auth/login');
  });
});

module.exports = router;

