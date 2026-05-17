const mongoose = require('mongoose');

const PautaSchema = new mongoose.Schema({
  uc: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'UC',
    required: true
  },
  criado_por: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Utilizador',
    required: true
  },
  ano_letivo: {
    type: String,
    required: true,
    match: [/^\d{4}\/\d{4}$/, 'O ano letivo deve ter o formato AAAA/AAAA']
  },
  epoca: {
    type: String,
    required: true,
    enum: ['normal', 'recurso', 'especial'],
    default: 'normal'
  },
  criada_em: {
    type: Date,
    default: Date.now
  }
});

// A unique pauta for a combination of UC, year, and season
PautaSchema.index({ uc: 1, ano_letivo: 1, epoca: 1 }, { unique: true });

module.exports = mongoose.model('Pauta', PautaSchema);
