const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { requireRole } = require('../middleware/auth');

const Curso = require('../models/Curso');
const FichaAluno = require('../models/FichaAluno');
const PedidoMatricula = require('../models/PedidoMatricula');

// Configure Multer for student photo upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../public/uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const userId = req.session.user_id;
    const filename = `foto_${userId}_${Date.now()}${ext}`;
    cb(null, filename);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Formato inválido. Apenas JPG e PNG são permitidos.'));
    }
  }
});

// GET Ficha
router.get('/ficha', requireRole('aluno'), async (req, res) => {
  const userId = req.session.user_id;
  const msg = req.query.msg || '';
  const erro = req.query.erro || '';
  
  try {
    let ficha = await FichaAluno.findOne({ aluno: userId }).populate('curso');
    
    // Auto-reset from rejected to draft if student views it, matching PHP behavior
    if (ficha && ficha.estado === 'rejeitada') {
      ficha.estado = 'rascunho';
      ficha.validado_por = null;
      ficha.validada_em = null;
      ficha.observacoes = null;
      await ficha.save();
    }
    
    const cursos = await Curso.find({ ativo: true }).sort('nome');
    
    res.render('aluno/ficha', {
      ficha,
      cursos,
      msg,
      erro,
      perfil: req.session.perfil,
      nome: req.session.nome
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Erro no servidor.');
  }
});

// POST Ficha (Save draft / Submit)
router.post('/ficha', requireRole('aluno'), (req, res, next) => {
  // Use Multer upload middleware, catching errors
  upload.single('foto')(req, res, async (err) => {
    const userId = req.session.user_id;
    let erroMsg = '';
    
    if (err) {
      erroMsg = err.message;
    }
    
    const { action, curso_id, data_nascimento, telefone, morada, codigo_postal, nif } = req.body;
    
    try {
      const cursos = await Curso.find({ ativo: true }).sort('nome');
      let ficha = await FichaAluno.findOne({ aluno: userId });
      
      // Basic validations
      if (!curso_id) {
        erroMsg = 'Selecione um curso.';
      } else if (!data_nascimento) {
        erroMsg = 'Data de nascimento obrigatória.';
      } else if (nif && !/^\d{9}$/.test(nif)) {
        erroMsg = 'NIF deve ter exatamente 9 dígitos.';
      }
      
      if (erroMsg) {
        return res.render('aluno/ficha', {
          ficha: ficha || req.body,
          cursos,
          msg: '',
          erro: erroMsg,
          perfil: req.session.perfil,
          nome: req.session.nome
        });
      }
      
      // Photo handling
      let fotoPath = ficha ? ficha.foto_path : null;
      if (req.file) {
        fotoPath = req.file.filename;
      }
      
      const estado = action === 'submeter' ? 'submetida' : 'rascunho';
      const submetida_em = estado === 'submetida' ? new Date() : (ficha ? ficha.submetida_em : null);
      
      const updateData = {
        curso: curso_id,
        data_nascimento: new Date(data_nascimento),
        telefone: (telefone || '').trim(),
        morada: (morada || '').trim(),
        codigo_postal: (codigo_postal || '').trim(),
        nif: (nif || '').trim(),
        foto_path: fotoPath,
        estado
      };
      
      if (submetida_em) {
        updateData.submetida_em = submetida_em;
      }
      
      if (!ficha) {
        updateData.aluno = userId;
        await FichaAluno.create(updateData);
      } else {
        // Can only update if it is in draft (rascunho)
        if (ficha.estado === 'rascunho') {
          await FichaAluno.updateOne({ aluno: userId }, updateData);
        }
      }
      
      const msgText = estado === 'submetida' ? 'Ficha submetida com sucesso!' : 'Ficha guardada como rascunho.';
      res.redirect(`/aluno/ficha?msg=${encodeURIComponent(msgText)}`);
    } catch (dbErr) {
      console.error(dbErr);
      res.redirect('/aluno/ficha?erro=' + encodeURIComponent('Erro ao guardar os dados da ficha.'));
    }
  });
});

// GET Matrícula
router.get('/matricula', requireRole('aluno'), async (req, res) => {
  const userId = req.session.user_id;
  const msg = req.query.msg || '';
  const erro = req.query.erro || '';
  
  try {
    const ficha = await FichaAluno.findOne({ aluno: userId, estado: 'aprovada' });
    const pedidos = await PedidoMatricula.find({ aluno: userId }).populate('curso').sort('-criado_em');
    const cursos = await Curso.find({ ativo: true }).sort('nome');
    
    res.render('aluno/matricula', {
      fichaAprovada: !!ficha,
      pedidos,
      cursos,
      msg,
      erro,
      perfil: req.session.perfil,
      nome: req.session.nome
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Erro no servidor.');
  }
});

// POST Matrícula
router.post('/matricula', requireRole('aluno'), async (req, res) => {
  const userId = req.session.user_id;
  const { curso_id } = req.body;
  
  try {
    const ficha = await FichaAluno.findOne({ aluno: userId, estado: 'aprovada' });
    if (!ficha) {
      return res.redirect('/aluno/matricula?erro=' + encodeURIComponent('A sua ficha de aluno ainda não foi aprovada.'));
    }
    
    if (!curso_id) {
      return res.redirect('/aluno/matricula?erro=' + encodeURIComponent('Selecione um curso.'));
    }
    
    // Check if there is an active pending enrollment request for this course
    const dup = await PedidoMatricula.findOne({ aluno: userId, curso: curso_id, estado: 'pendente' });
    if (dup) {
      return res.redirect('/aluno/matricula?erro=' + encodeURIComponent('Já tem um pedido pendente para este curso.'));
    }
    
    await PedidoMatricula.create({
      aluno: userId,
      curso: curso_id
    });
    
    res.redirect('/aluno/matricula?msg=' + encodeURIComponent('Pedido de matrícula submetido com sucesso!'));
  } catch (err) {
    console.error(err);
    res.redirect('/aluno/matricula?erro=' + encodeURIComponent('Erro ao submeter matrícula.'));
  }
});

// GET Estado
router.get('/estado', requireRole('aluno'), async (req, res) => {
  const userId = req.session.user_id;
  
  try {
    const ficha = await FichaAluno.findOne({ aluno: userId }).populate('curso');
    const pedidos = await PedidoMatricula.find({ aluno: userId }).populate('curso').sort('-criado_em');
    
    res.render('aluno/estado', {
      ficha,
      pedidos,
      perfil: req.session.perfil,
      nome: req.session.nome
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Erro no servidor.');
  }
});

module.exports = router;
