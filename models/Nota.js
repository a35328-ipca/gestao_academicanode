const mongoose = require('mongoose');

const NotaSchema = new mongoose.Schema({
  pauta: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pauta',
    required: true
  },
  aluno: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Utilizador',
    required: true
  },
  nota_final: {
    type: Number,
    min: [0, 'A nota mínima é 0'],
    max: [20, 'A nota máxima é 20'],
    default: null
  },
  registada_em: {
    type: Date,
    default: Date.now
  }
});

// A unique grade per student per sheet
NotaSchema.index({ pauta: 1, aluno: 1 }, { unique: true });

module.exports = mongoose.model('Nota', NotaSchema);
