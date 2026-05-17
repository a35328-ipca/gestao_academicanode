const mongoose = require('mongoose');

const UCSchema = new mongoose.Schema({
  nome: {
    type: String,
    required: [true, 'O nome da UC é obrigatório'],
    trim: true,
    maxlength: 200
  },
  codigo: {
    type: String,
    required: [true, 'O código da UC é obrigatório'],
    unique: true,
    trim: true,
    uppercase: true,
    maxlength: 20
  },
  creditos: {
    type: Number,
    required: true,
    default: 6,
    min: [1, 'Os créditos devem ser no mínimo 1'],
    max: [30, 'Os créditos não podem exceder 30']
  },
  ativo: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('UC', UCSchema);
