const mongoose = require('mongoose');

const PlanoEstudosSchema = new mongoose.Schema({
  curso: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Curso',
    required: true
  },
  uc: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'UC',
    required: true
  },
  ano: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  semestre: {
    type: Number,
    required: true,
    enum: [1, 2]
  }
});

// Compound unique index so a UC can't be added to the same course and semester multiple times
PlanoEstudosSchema.index({ curso: 1, uc: 1, semestre: 1 }, { unique: true });

module.exports = mongoose.model('PlanoEstudos', PlanoEstudosSchema);
