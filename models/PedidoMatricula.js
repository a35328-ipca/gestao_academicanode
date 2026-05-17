const mongoose = require('mongoose');

const PedidoMatriculaSchema = new mongoose.Schema({
  aluno: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Utilizador',
    required: true
  },
  curso: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Curso',
    required: true
  },
  estado: {
    type: String,
    required: true,
    enum: ['pendente', 'aprovado', 'rejeitado'],
    default: 'pendente'
  },
  criado_em: {
    type: Date,
    default: Date.now
  },
  decidido_por: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Utilizador'
  },
  decidido_em: {
    type: Date
  },
  observacoes: {
    type: String,
    trim: true
  }
});

module.exports = mongoose.model('PedidoMatricula', PedidoMatriculaSchema);
