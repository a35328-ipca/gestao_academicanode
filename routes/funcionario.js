const express = require('express');
const router = express.Router();
const { requireRole } = require('../middleware/auth');

const Utilizador = require('../models/Utilizador');
const PedidoMatricula = require('../models/PedidoMatricula');
const UC = require('../models/UC');
const Pauta = require('../models/Pauta');
const Nota = require('../models/Nota');
const PlanoEstudos = require('../models/PlanoEstudos');

// GET Pedidos de Matrícula
router.get('/pedidos', requireRole('funcionario'), async (req, res) => {
  const msg = req.query.msg || '';
  
  try {
    const pendentes = await PedidoMatricula.find({ estado: 'pendente' })
      .populate('aluno')
      .populate('curso')
      .sort('criado_em');
      
    const historico = await PedidoMatricula.find({ estado: { $ne: 'pendente' } })
      .populate('aluno')
      .populate('curso')
      .populate('decidido_por')
      .sort('-decidido_em')
      .limit(30);
      
    res.render('funcionario/pedidos', {
      pendentes,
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

// POST Decidir Pedido de Matrícula (Aprovar / Rejeitar)
router.post('/pedidos', requireRole('funcionario'), async (req, res) => {
  const { pedido_id, acao, observacoes } = req.body;
  const funcionarioId = req.session.user_id;
  
  try {
    if (!pedido_id || !['aprovado', 'rejeitado'].includes(acao)) {
      return res.redirect('/funcionario/pedidos');
    }
    
    await PedidoMatricula.findOneAndUpdate(
      { _id: pedido_id, estado: 'pendente' },
      {
        estado: acao,
        decidido_por: funcionarioId,
        decidido_em: new Date(),
        observacoes: (observacoes || '').trim() || undefined
      }
    );
    
    const msgText = `Pedido ${acao === 'aprovado' ? 'aprovado' : 'rejeitado'} com sucesso.`;
    res.redirect(`/funcionario/pedidos?msg=${encodeURIComponent(msgText)}`);
  } catch (err) {
    console.error(err);
    res.redirect('/funcionario/pedidos');
  }
});

// GET Pautas & Notas
router.get('/pautas', requireRole('funcionario'), async (req, res) => {
  const msg = req.query.msg || '';
  const erro = req.query.erro || '';
  const pautaSelId = req.query.pauta_id;
  
  try {
    const ucs = await UC.find({ ativo: true }).sort('nome');
    const pautas = await Pauta.find()
      .populate('uc')
      .populate('criado_por')
      .sort('-criada_em');
      
    let pautaSel = null;
    let notas = [];
    
    if (pautaSelId) {
      pautaSel = await Pauta.findById(pautaSelId).populate('uc');
      if (pautaSel) {
        notas = await Nota.find({ pauta: pautaSelId })
          .populate('aluno')
          .sort('aluno.nome');
      }
    }
    
    res.render('funcionario/pautas', {
      ucs,
      pautas,
      pautaSel,
      notas,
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

// POST Pautas Actions (Criar Pauta / Lançar Nota)
router.post('/pautas', requireRole('funcionario'), async (req, res) => {
  const { action } = req.body;
  const funcionarioId = req.session.user_id;
  
  if (action === 'criar_pauta') {
    const { uc_id, ano_letivo, epoca } = req.body;
    
    try {
      if (!uc_id || !ano_letivo || !['normal', 'recurso', 'especial'].includes(epoca)) {
        return res.redirect('/funcionario/pautas?erro=' + encodeURIComponent('Preencha todos os campos da pauta.'));
      }
      
      if (!/^\d{4}\/\d{4}$/.test(ano_letivo)) {
        return res.redirect('/funcionario/pautas?erro=' + encodeURIComponent('Ano letivo inválido (ex: 2024/2025).'));
      }
      
      // Check if pauta already exists
      const pautaExist = await Pauta.findOne({ uc: uc_id, ano_letivo, epoca });
      if (pautaExist) {
        return res.redirect('/funcionario/pautas?erro=' + encodeURIComponent('Já existe uma pauta para esta UC / ano / época.'));
      }
      
      // Create Pauta
      const pauta = await Pauta.create({
        uc: uc_id,
        criado_por: funcionarioId,
        ano_letivo,
        epoca
      });
      
      // Find courses containing this UC
      const planoEstudos = await PlanoEstudos.find({ uc: uc_id });
      const cursoIds = planoEstudos.map(p => p.curso);
      
      // Find students enrolled in those courses (matricula aprovada)
      const matriculas = await PedidoMatricula.find({
        curso: { $in: cursoIds },
        estado: 'aprovado'
      });
      
      const alunoIds = [...new Set(matriculas.map(m => m.aluno.toString()))];
      
      // Create empty Note records for each eligible student
      for (const alunoId of alunoIds) {
        await Nota.create({
          pauta: pauta._id,
          aluno: alunoId,
          nota_final: null
        });
      }
      
      res.redirect('/funcionario/pautas?msg=' + encodeURIComponent('Pauta criada com sucesso!'));
    } catch (err) {
      console.error(err);
      res.redirect('/funcionario/pautas?erro=' + encodeURIComponent('Erro ao criar pauta ou já existe.'));
    }
  } else if (action === 'lancar_nota') {
    const { nota_id, nota_final } = req.body;
    
    try {
      if (!nota_id) {
        return res.redirect('/funcionario/pautas');
      }
      
      const parsedNota = nota_final === '' ? null : parseFloat(nota_final);
      
      if (parsedNota !== null && (parsedNota < 0 || parsedNota > 20)) {
        return res.redirect('/funcionario/pautas?erro=' + encodeURIComponent('Nota deve estar entre 0 e 20.'));
      }
      
      const notaObj = await Nota.findByIdAndUpdate(nota_id, {
        nota_final: parsedNota,
        registada_em: new Date()
      });
      
      res.redirect(`/funcionario/pautas?pauta_id=${notaObj.pauta}&msg=` + encodeURIComponent('Nota guardada.'));
    } catch (err) {
      console.error(err);
      res.redirect('/funcionario/pautas?erro=' + encodeURIComponent('Erro ao lançar nota.'));
    }
  } else {
    res.redirect('/funcionario/pautas');
  }
});

module.exports = router;
