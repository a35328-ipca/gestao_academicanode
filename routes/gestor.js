const express = require('express');
const router = express.Router();
const { requireRole } = require('../middleware/auth');

const Curso = require('../models/Curso');
const UC = require('../models/UC');
const PlanoEstudos = require('../models/PlanoEstudos');
const FichaAluno = require('../models/FichaAluno');

// GET Cursos & Plano de Estudos
router.get('/cursos', requireRole('gestor'), async (req, res) => {
  const msg = req.query.msg || '';
  const erro = req.query.erro || '';
  const cursoSelId = req.query.curso_id;
  
  try {
    const cursos = await Curso.find().sort('-ativo nome');
    const ucs = await UC.find({ ativo: true }).sort('nome');
    
    let plano = [];
    let cursoSel = null;
    
    if (cursoSelId) {
      cursoSel = await Curso.findById(cursoSelId);
      if (cursoSel) {
        plano = await PlanoEstudos.find({ curso: cursoSelId })
          .populate('uc')
          .sort('ano semestre');
      }
    }
    
    res.render('gestor/cursos', {
      cursos,
      ucs,
      cursoSel,
      plano,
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

// POST Cursos Actions
router.post('/cursos', requireRole('gestor'), async (req, res) => {
  const { action } = req.body;
  
  try {
    if (action === 'criar') {
      const { nome, descricao } = req.body;
      if (!nome) {
        return res.redirect('/gestor/cursos?erro=' + encodeURIComponent('Nome obrigatório.'));
      }
      await Curso.create({ nome: nome.trim(), descricao: (descricao || '').trim() });
      res.redirect('/gestor/cursos?msg=' + encodeURIComponent('Curso criado com sucesso.'));
    } 
    
    else if (action === 'editar') {
      const { id, nome, descricao } = req.body;
      if (!id || !nome) {
        return res.redirect('/gestor/cursos?erro=' + encodeURIComponent('Nome obrigatório.'));
      }
      await Curso.findByIdAndUpdate(id, { nome: nome.trim(), descricao: (descricao || '').trim() });
      res.redirect('/gestor/cursos?msg=' + encodeURIComponent('Curso actualizado.'));
    } 
    
    else if (action === 'desativar') {
      const { id } = req.body;
      await Curso.findByIdAndUpdate(id, { ativo: false });
      res.redirect('/gestor/cursos?msg=' + encodeURIComponent('Curso desativado.'));
    } 
    
    else if (action === 'ativar') {
      const { id } = req.body;
      await Curso.findByIdAndUpdate(id, { ativo: true });
      res.redirect('/gestor/cursos?msg=' + encodeURIComponent('Curso reativado.'));
    } 
    
    else if (action === 'assoc_uc') {
      const { curso_id, uc_id, ano, semestre } = req.body;
      
      if (!curso_id || !uc_id || !ano || !semestre) {
        return res.redirect('/gestor/cursos?erro=' + encodeURIComponent('Preencha todos os campos da associação.'));
      }
      
      try {
        await PlanoEstudos.create({
          curso: curso_id,
          uc: uc_id,
          ano: parseInt(ano),
          semestre: parseInt(semestre)
        });
        res.redirect(`/gestor/cursos?curso_id=${curso_id}&msg=` + encodeURIComponent('UC associada ao plano de estudos.'));
      } catch (dupErr) {
        res.redirect(`/gestor/cursos?curso_id=${curso_id}&erro=` + encodeURIComponent('Esta UC já existe neste curso/semestre.'));
      }
    } 
    
    else if (action === 'remover_uc') {
      const { pe_id, curso_id } = req.body;
      await PlanoEstudos.findByIdAndDelete(pe_id);
      res.redirect(`/gestor/cursos?curso_id=${curso_id}&msg=` + encodeURIComponent('UC removida do plano.'));
    } 
    
    else {
      res.redirect('/gestor/cursos');
    }
  } catch (err) {
    console.error(err);
    res.redirect('/gestor/cursos?erro=' + encodeURIComponent('Ocorreu um erro ao processar.'));
  }
});

// GET UCs
router.get('/ucs', requireRole('gestor'), async (req, res) => {
  const msg = req.query.msg || '';
  const erro = req.query.erro || '';
  
  try {
    const ucs = await UC.find().sort('-ativo nome');
    res.render('gestor/ucs', {
      ucs,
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

// POST UCs Actions
router.post('/ucs', requireRole('gestor'), async (req, res) => {
  const { action } = req.body;
  
  try {
    if (action === 'criar') {
      const { nome, codigo, creditos } = req.body;
      if (!nome || !codigo) {
        return res.redirect('/gestor/ucs?erro=' + encodeURIComponent('Nome e código são obrigatórios.'));
      }
      
      const parsedCreditos = parseInt(creditos || 6);
      if (parsedCreditos < 1 || parsedCreditos > 30) {
        return res.redirect('/gestor/ucs?erro=' + encodeURIComponent('Créditos inválidos (1-30).'));
      }
      
      try {
        await UC.create({
          nome: nome.trim(),
          codigo: codigo.trim().toUpperCase(),
          creditos: parsedCreditos
        });
        res.redirect('/gestor/ucs?msg=' + encodeURIComponent('UC criada com sucesso.'));
      } catch (dupErr) {
        res.redirect('/gestor/ucs?erro=' + encodeURIComponent('Código de UC já existe.'));
      }
    } 
    
    else if (action === 'editar') {
      const { id, nome, codigo, creditos } = req.body;
      if (!id || !nome || !codigo) {
        return res.redirect('/gestor/ucs?erro=' + encodeURIComponent('Preencha todos os campos obrigatórios.'));
      }
      
      const parsedCreditos = parseInt(creditos || 6);
      if (parsedCreditos < 1 || parsedCreditos > 30) {
        return res.redirect('/gestor/ucs?erro=' + encodeURIComponent('Créditos inválidos (1-30).'));
      }
      
      await UC.findByIdAndUpdate(id, {
        nome: nome.trim(),
        codigo: codigo.trim().toUpperCase(),
        creditos: parsedCreditos
      });
      res.redirect('/gestor/ucs?msg=' + encodeURIComponent('UC actualizada.'));
    } 
    
    else if (action === 'desativar') {
      const { id } = req.body;
      await UC.findByIdAndUpdate(id, { ativo: false });
      res.redirect('/gestor/ucs?msg=' + encodeURIComponent('UC desativada.'));
    } 
    
    else if (action === 'ativar') {
      const { id } = req.body;
      await UC.findByIdAndUpdate(id, { ativo: true });
      res.redirect('/gestor/ucs?msg=' + encodeURIComponent('UC reativada.'));
    } 
    
    else {
      res.redirect('/gestor/ucs');
    }
  } catch (err) {
    console.error(err);
    res.redirect('/gestor/ucs?erro=' + encodeURIComponent('Erro ao processar a operação.'));
  }
});

// GET Fichas (Validation of Student Profiles)
router.get('/fichas', requireRole('gestor'), async (req, res) => {
  const msg = req.query.msg || '';
  
  try {
    const submetidas = await FichaAluno.find({ estado: 'submetida' })
      .populate('aluno')
      .populate('curso')
      .sort('submetida_em');
      
    const historico = await FichaAluno.find({ estado: { $in: ['aprovada', 'rejeitada'] } })
      .populate('aluno')
      .populate('curso')
      .populate('validado_por')
      .sort('-validada_em')
      .limit(30);
      
    res.render('gestor/fichas', {
      submetidas,
      historico,
      msg,
      perfil: req.session.perfil,
      nome: req.session.nome
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Erro no servidor.');
  }
});

// POST Validar Ficha
router.post('/fichas', requireRole('gestor'), async (req, res) => {
  const { ficha_id, acao, observacoes } = req.body;
  const gestorId = req.session.user_id;
  
  try {
    if (!ficha_id || !['aprovada', 'rejeitada'].includes(acao)) {
      return res.redirect('/gestor/fichas');
    }
    
    await FichaAluno.findOneAndUpdate(
      { _id: ficha_id, estado: 'submetida' },
      {
        estado: acao,
        validado_por: gestorId,
        validada_em: new Date(),
        observacoes: (observacoes || '').trim() || undefined
      }
    );
    
    const msgText = `Ficha ${acao === 'aprovada' ? 'aprovada' : 'rejeitada'} com sucesso.`;
    res.redirect(`/gestor/fichas?msg=${encodeURIComponent(msgText)}`);
  } catch (err) {
    console.error(err);
    res.redirect('/gestor/fichas');
  }
});

module.exports = router;
