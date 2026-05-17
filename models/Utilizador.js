const mongoose = require('mongoose');

const UtilizadorSchema = new mongoose.Schema({
  nome: {
    type: String,
    required: [true, 'O nome é obrigatório'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'O email é obrigatório'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Por favor forneça um email válido']
  },
  password_hash: {
    type: String,
    required: [true, 'A palavra-passe é obrigatória']
  },
  perfil: {
    type: String,
    required: true,
    enum: ['aluno', 'funcionario', 'gestor']
  },
  ativo: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Utilizador', UtilizadorSchema);
