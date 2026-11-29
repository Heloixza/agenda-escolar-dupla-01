CREATE DATABASE agenda_escolar;
USE agenda_escolar;

CREATE TABLE alunos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL
);

CREATE TABLE tarefas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    aluno_id INT NOT NULL,
    titulo VARCHAR(150) NOT NULL,
    tipo ENUM('Prova', 'Trabalho', 'Outra') NOT NULL,
    data_entrega DATE NOT NULL,
    descricao TEXT,
    lembrete BOOLEAN NOT NULL DEFAULT FALSE,
    FOREIGN KEY (aluno_id) REFERENCES alunos(id)
);
