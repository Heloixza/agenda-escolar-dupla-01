// Carrega as variáveis de ambiente do arquivo .env
require('dotenv').config();

// Importa as dependências utilizadas pelo servidor
const express = require('express');
const path = require('path');
const bcrypt = require('bcrypt');
const session = require('express-session');
const db = require('./db');

// Cria a aplicação Express e define a porta do servidor
const app = express();
const PORT = 3000;


// =========================================
// CONFIGURAÇÕES E MIDDLEWARES
// =========================================

// Permite receber dados enviados por formulários HTML
app.use(express.urlencoded({ extended: false }));

// Configura o gerenciamento de sessões dos usuários
app.use(session({
    // Usa a chave do .env ou uma chave temporária padrão
    secret: process.env.SESSION_SECRET || 'agenda-escolar-chave-temporaria',

    // Evita salvar novamente a sessão se ela não foi modificada
    resave: false,

    // Não cria uma sessão até que algum dado seja armazenado nela
    saveUninitialized: false
}));


// =========================================
// PROTEÇÃO DA PÁGINA PRINCIPAL
// =========================================

// Impede o acesso direto à página da agenda sem estar logado
app.get('/inicio.html', (req, res, next) => {
    if (!req.session.alunoId) {
        return res.redirect('/');
    }

    // Permite continuar se o usuário estiver autenticado
    next();
});

// Disponibiliza os arquivos estáticos da pasta public
app.use(express.static(path.join(__dirname, 'public')));


// =========================================
// FUNÇÃO DE VERIFICAÇÃO DE LOGIN
// =========================================

// Middleware reutilizável para proteger rotas
function exigirLogin(req, res, next) {
    if (!req.session.alunoId) {
        return res.redirect('/');
    }

    // Continua a execução da rota se houver usuário logado
    next();
}


// =========================================
// TESTE DE CONEXÃO COM O BANCO DE DADOS
// =========================================

// Rota usada para verificar se o banco está acessível
app.get('/teste-banco', async (req, res) => {
    try {
        // Executa uma consulta simples no banco
        const [resultado] = await db.query('SELECT 1 AS conectado');

        // Retorna o resultado da consulta
        res.json(resultado[0]);
    } catch (erro) {
        // Registra o erro no console e retorna uma resposta de erro
        console.error(erro);
        res.status(500).json({
            erro: 'Falha na conexão com o banco'
        });
    }
});


// =========================================
// CADASTRO DE USUÁRIO
// =========================================

app.post('/cadastro', async (req, res) => {
    // Obtém os dados enviados pelo formulário
    const { nome, email, senha } = req.body;

    // Verifica se todos os campos obrigatórios foram preenchidos
    if (!nome || !email || !senha) {
        return res.status(400).send('Preencha todos os campos.');
    }

    try {
        // Criptografa a senha antes de armazená-la
        const senhaCriptografada = await bcrypt.hash(senha, 10);

        // Insere o novo usuário no banco de dados
        await db.query(
            'INSERT INTO alunos (nome, email, senha) VALUES (?, ?, ?)',
            [nome, email, senhaCriptografada]
        );

        // Informa que o cadastro foi realizado e oferece o link para login
        res.send(`
            <h2>Cadastro realizado com sucesso!</h2>
            <a href="/index.html">Ir para o login</a>
        `);
    } catch (erro) {
        // Trata o erro de e-mail duplicado
        if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).send(
                'Este e-mail já está cadastrado. <a href="/cadastro.html">Voltar</a>'
            );
        }

        // Trata outros erros de cadastro
        console.error(erro);
        res.status(500).send('Não foi possível realizar o cadastro.');
    }
});


// =========================================
// LOGIN DE USUÁRIO
// =========================================

app.post('/login', async (req, res) => {
    // Obtém o e-mail e a senha enviados pelo formulário
    const { email, senha } = req.body;

    try {
        // Busca o usuário pelo e-mail informado
        const [alunos] = await db.query(
            'SELECT id, nome, senha FROM alunos WHERE email = ?',
            [email]
        );

        // Se nenhum usuário for encontrado, informa credenciais incorretas
        if (alunos.length === 0) {
            return res.status(401).send(
                'E-mail ou senha incorretos. <a href="/">Tentar novamente</a>'
            );
        }

        // Obtém os dados do usuário encontrado
        const aluno = alunos[0];

        // Compara a senha informada com a senha criptografada no banco
        const senhaCorreta = await bcrypt.compare(senha, aluno.senha);

        // Impede o login se a senha não corresponder
        if (!senhaCorreta) {
            return res.status(401).send(
                'E-mail ou senha incorretos. <a href="/">Tentar novamente</a>'
            );
        }

        // Armazena os dados do usuário na sessão
        req.session.alunoId = aluno.id;
        req.session.alunoNome = aluno.nome;

        // Redireciona o usuário para a agenda
        res.redirect('/inicio.html');
    } catch (erro) {
        // Trata erros ocorridos durante o login
        console.error(erro);
        res.status(500).send('Erro ao realizar login.');
    }
});


// =========================================
// CADASTRO DE TAREFA
// =========================================

// Cadastra uma tarefa vinculada ao aluno autenticado
app.post('/tarefas', exigirLogin, async (req, res) => {
    // Obtém os dados enviados pelo formulário
    const { titulo, tipo, data_entrega, descricao } = req.body;

    // Converte a opção do lembrete para um valor booleano
    const lembrete = req.body.lembrete === '1';

    // Valida os campos obrigatórios e o tipo da tarefa
    if (
        !titulo ||
        !['Prova', 'Trabalho', 'Outra'].includes(tipo) ||
        !data_entrega
    ) {
        return res.status(400).send(
            'Preencha corretamente os campos obrigatórios.'
        );
    }

    try {
        // Insere a tarefa associada ao aluno que está logado
        await db.query(
            `INSERT INTO tarefas
                (aluno_id, titulo, tipo, data_entrega, descricao, lembrete)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.session.alunoId,
                titulo,
                tipo,
                data_entrega,
                descricao || '',
                lembrete
            ]
        );

        // Retorna à página da agenda após salvar
        res.redirect('/inicio.html');
    } catch (erro) {
        // Trata erros ao salvar a tarefa
        console.error(erro);
        res.status(500).send('Não foi possível salvar a tarefa.');
    }
});


// =========================================
// CONSULTA DE TAREFAS
// =========================================

// Retorna as tarefas do aluno logado, ordenadas pela data de entrega.
// Também consulta o e-mail do aluno para a prévia do lembrete.
app.get('/api/tarefas', exigirLogin, async (req, res) => {
    try {
        // Busca as tarefas e o e-mail do aluno relacionado
        const [tarefas] = await db.query(
            `SELECT
                tarefas.id,
                tarefas.titulo,
                tarefas.tipo,
                tarefas.data_entrega,
                tarefas.descricao,
                tarefas.lembrete,
                alunos.email
             FROM tarefas
             INNER JOIN alunos
                ON tarefas.aluno_id = alunos.id
             WHERE tarefas.aluno_id = ?
             ORDER BY tarefas.data_entrega ASC`,
            [req.session.alunoId]
        );

        // Envia as tarefas encontradas em formato JSON
        res.json(tarefas);
    } catch (erro) {
        // Trata erros durante a consulta
        console.error(erro);
        res.status(500).json({
            erro: 'Não foi possível carregar as tarefas.'
        });
    }
});


// =========================================
// ENCERRAR SESSÃO
// =========================================

// Desconecta o usuário e retorna à página inicial
app.get('/sair', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/');
    });
});


// =========================================
// EDIÇÃO DE TAREFA
// =========================================

// Atualiza uma tarefa pertencente ao aluno autenticado
app.post('/tarefas/:id/editar', exigirLogin, async (req, res) => {
    // Obtém os novos dados enviados pelo formulário
    const { titulo, tipo, data_entrega, descricao } = req.body;

    // Obtém o identificador da tarefa presente na URL
    const id = req.params.id;

    // Valida os campos obrigatórios e o tipo da tarefa
    if (
        !titulo ||
        !['Prova', 'Trabalho', 'Outra'].includes(tipo) ||
        !data_entrega
    ) {
        return res.status(400).send(
            'Preencha corretamente os campos obrigatórios.'
        );
    }

    try {
        // Atualiza somente a tarefa que pertence ao aluno logado
        const [resultado] = await db.query(
            `UPDATE tarefas
             SET titulo = ?, tipo = ?, data_entrega = ?, descricao = ?
             WHERE id = ? AND aluno_id = ?`,
            [
                titulo,
                tipo,
                data_entrega,
                descricao || '',
                id,
                req.session.alunoId
            ]
        );

        // Informa se a tarefa não foi encontrada ou não pertence ao aluno
        if (resultado.affectedRows === 0) {
            return res.status(404).send('Tarefa não encontrada.');
        }

        // Retorna à agenda após editar
        res.redirect('/inicio.html');
    } catch (erro) {
        // Trata erros durante a edição
        console.error(erro);
        res.status(500).send('Não foi possível editar a tarefa.');
    }
});


// =========================================
// EXCLUSÃO DE TAREFA
// =========================================

// Exclui uma tarefa pertencente ao aluno autenticado
app.post('/tarefas/:id/excluir', exigirLogin, async (req, res) => {
    try {
        // Exclui somente a tarefa que pertence ao aluno logado
        const [resultado] = await db.query(
            'DELETE FROM tarefas WHERE id = ? AND aluno_id = ?',
            [req.params.id, req.session.alunoId]
        );

        // Informa se a tarefa não foi encontrada ou não pertence ao aluno
        if (resultado.affectedRows === 0) {
            return res.status(404).send('Tarefa não encontrada.');
        }

        // Retorna à agenda após excluir
        res.redirect('/inicio.html');
    } catch (erro) {
        // Trata erros durante a exclusão
        console.error(erro);
        res.status(500).send('Não foi possível excluir a tarefa.');
    }
});


// =========================================
// INICIALIZAÇÃO DO SERVIDOR
// =========================================

// Inicia o servidor e informa o endereço no console
app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});
