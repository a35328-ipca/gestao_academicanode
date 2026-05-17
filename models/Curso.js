const mongoose = require('mongoose');

const CursoSchema = new mongoose.Schema({
  nome: {
    type: String,
    required: [true, 'O nome do curso é obrigatório'],
    trim: true,
    maxlength: [200, 'O nome do curso não pode exceder 200 caracteres']
  },
  descricao: {
    type: String,
    trim: true
  },
  ativo: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Curso', CursoSchema);
