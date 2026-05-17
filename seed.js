require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const Utilizador = require('./models/Utilizador');
const Curso = require('./models/Curso');
const UC = require('./models/UC');
const PlanoEstudos = require('./models/PlanoEstudos');
const FichaAluno = require('./models/FichaAluno');
const PedidoMatricula = require('./models/PedidoMatricula');
const Pauta = require('./models/Pauta');
const Nota = require('./models/Nota');

const seedDB = async () => {
  try {
    console.log('A ligar à base de dados para semeadura...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/gestao_academica');
    console.log('Ligação estabelecida. A limpar dados antigos...');

    // Limpar tudo
    await Utilizador.deleteMany({});
    await Curso.deleteMany({});
    await UC.deleteMany({});
    await PlanoEstudos.deleteMany({});
    await FichaAluno.deleteMany({});
    await PedidoMatricula.deleteMany({});
    await Pauta.deleteMany({});
    await Nota.deleteMany({});

    console.log('Criando utilizadores padrão...');
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('password123', salt);

    const gestor = await Utilizador.create({
      nome: 'Gestor Geral IPCA',
      email: 'gestor@ipca.pt',
      password_hash: passwordHash,
      perfil: 'gestor',
      ativo: true
    });

    const funcionario = await Utilizador.create({
      nome: 'Secretaria Académica',
      email: 'funcionario@ipca.pt',
      password_hash: passwordHash,
      perfil: 'funcionario',
      ativo: true
    });

    const aluno1 = await Utilizador.create({
      nome: 'Gabi Costa',
      email: 'aluno1@ipca.pt',
      password_hash: passwordHash,
      perfil: 'aluno',
      ativo: true
    });

    const aluno2 = await Utilizador.create({
      nome: 'Ana Silva',
      email: 'aluno2@ipca.pt',
      password_hash: passwordHash,
      perfil: 'aluno',
      ativo: true
    });

    console.log('Utilizadores criados com sucesso!');

    console.log('Criando cursos padrão...');
    const cursoESI = await Curso.create({
      nome: 'Engenharia de Sistemas Informáticos',
      descricao: 'Curso focado em desenvolvimento de software, arquitetura de sistemas, redes e gestão de bases de dados.',
      ativo: true
    });

    const cursoDW = await Curso.create({
      nome: 'Desenvolvimento Web e Multimédia',
      descricao: 'Curso direcionado para criação de interfaces modernas, programação frontend/backend e design interativo.',
      ativo: true
    });

    console.log('Cursos criados!');

    console.log('Criando UCs padrão...');
    const ucPW2 = await UC.create({
      nome: 'Programação Web II',
      codigo: 'PW2',
      creditos: 6,
      ativo: true
    });

    const ucBDNR = await UC.create({
      nome: 'Bases de Dados Não Relacionais',
      codigo: 'BDNR',
      creditos: 6,
      ativo: true
    });

    const ucPOO = await UC.create({
      nome: 'Programação Orientada a Objetos',
      codigo: 'POO',
      creditos: 6,
      ativo: true
    });

    const ucMD = await UC.create({
      nome: 'Matemática Discreta',
      codigo: 'MD',
      creditos: 4,
      ativo: true
    });

    console.log('UCs criadas!');

    console.log('Assocíando UCs aos Cursos (Plano de Estudos)...');
    // Engenharia de Sistemas Informáticos (ESI)
    await PlanoEstudos.create([
      { curso: cursoESI._id, uc: ucPOO._id, ano: 1, semestre: 1 },
      { curso: cursoESI._id, uc: ucMD._id, ano: 1, semestre: 1 },
      { curso: cursoESI._id, uc: ucBDNR._id, ano: 2, semestre: 1 },
      { curso: cursoESI._id, uc: ucPW2._id, ano: 2, semestre: 2 }
    ]);

    // Desenvolvimento Web (DW)
    await PlanoEstudos.create([
      { curso: cursoDW._id, uc: ucPW2._id, ano: 1, semestre: 2 },
      { curso: cursoDW._id, uc: ucBDNR._id, ano: 2, semestre: 1 }
    ]);

    console.log('Plano de estudos configurado com sucesso!');

    console.log('Database seeding completado com sucesso! 🎉');
    process.exit(0);
  } catch (err) {
    console.error('Erro na semeadura do banco de dados:', err);
    process.exit(1);
  }
};

seedDB();
