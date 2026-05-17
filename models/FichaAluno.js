const mongoose = require('mongoose');

const FichaAlunoSchema = new mongoose.Schema({
  aluno: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Utilizador',
    required: true,
    unique: true
  },
  curso: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Curso',
    required: true
  },
  data_nascimento: {
    type: Date,
    required: [true, 'A data de nascimento é obrigatória']
  },
  telefone: {
    type: String,
    trim: true,
    maxlength: 20
  },
  morada: {
    type: String,
    trim: true,
    maxlength: 255
  },
  codigo_postal: {
    type: String,
    trim: true,
    maxlength: 10
  },
  nif: {
    type: String,
    trim: true,
    maxlength: 9,
    match: [/^\d{9}$/, 'O NIF deve conter 9 dígitos']
  },
  foto_path: {
    type: String
  },
  estado: {
    type: String,
    required: true,
    enum: ['rascunho', 'submetida', 'aprovada', 'rejeitada'],
    default: 'rascunho'
  },
  submetida_em: {
    type: Date
  },
  validado_por: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Utilizador'
  },
  validada_em: {
    type: Date
  },
  observacoes: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('FichaAluno', FichaAlunoSchema);
