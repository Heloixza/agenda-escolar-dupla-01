// Carrega as variáveis de ambiente definidas no arquivo .env
require('dotenv').config();

// Importa o módulo do MySQL com suporte a Promises
const mysql = require('mysql2/promise');

// Cria um pool de conexões com o banco de dados
const conexao = mysql.createPool({
    // Endereço do servidor MySQL
    host: process.env.DB_HOST,

    // Usuário do banco de dados
    user: process.env.DB_USER,

    // Senha do banco de dados
    password: process.env.DB_PASSWORD,

    // Nome do banco de dados utilizado pela aplicação
    database: process.env.DB_NAME
});

// Exporta o pool para que outros arquivos possam acessar o banco
module.exports = conexao;
