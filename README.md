

# Agenda Escolar

Sistema de agenda escolar desenvolvido como atividade prática em trio. Permite que alunos criem uma conta, façam login e cadastrem, consultem, editem e excluam suas próprias tarefas. Também oferece lembrete por e-mail simulado, com registro no banco de dados e prévia da mensagem.

## Tecnologias utilizadas

- HTML
- CSS
- JavaScript
- Node.js
- Express
- MySQL
- `mysql2`
- `bcrypt`
- `express-session`
- `dotenv`

## Integrantes

- Gustavo Ferreira Silva
- Ana Heloisa Gonçalves Mendes

## Requisitos

Antes de executar o projeto, instale:

- [Node.js](https://nodejs.org/)
- MySQL
- Git (opcional, para clonar o repositório)

## Como executar

1. Baixe ou clone este repositório.

2. Abra a pasta do projeto no terminal.

3. Instale as dependências:

   ```bash
   npm install
   ```

4. Crie o banco de dados executando o script `banco.sql` no MySQL.

5. Crie um arquivo `.env` na pasta principal, com as configurações do seu banco:

   ```env
   DB_HOST=localhost
   DB_USER=seu_usuario
   DB_PASSWORD=sua_senha
   DB_NAME=nome_do_banco
   SESSION_SECRET=uma_chave_local
   ```

   Substitua os valores pelos dados do seu ambiente. Não compartilhe o arquivo `.env`.

6. Inicie o servidor:

   ```bash
   node server.js
   ```

7. Acesse no navegador:

   [http://localhost:3000](http://localhost:3000)

## Funcionalidades

- Cadastro de usuários e login.
- Cadastro, consulta, edição e exclusão de tarefas.
- Exibição das tarefas em ordem de prazo.
- Opção de lembrete por e-mail simulado.
- Registro do lembrete no MySQL e prévia da mensagem.
- Restrição de acesso para que cada aluno visualize e manipule somente suas próprias tarefas.

## Segurança

- As senhas são armazenadas com hash.
- As rotas de tarefas verificam a sessão do usuário.
- As operações de edição e exclusão são limitadas às tarefas do usuário conectado.
- As credenciais do banco ficam em variáveis de ambiente e não devem ser publicadas.

## Testes realizados

- [x] Cadastro e login de usuário.
- [x] Cadastro, consulta, edição e exclusão de tarefas.
- [x] Verificação da ordem por data de entrega.
- [x] Teste do lembrete simulado.
- [x] Teste com duas contas fictícias para verificar o isolamento das tarefas.

## Observações

O lembrete por e-mail é simulado; o sistema registra os dados e exibe uma prévia da mensagem, sem enviar um e-mail real.
