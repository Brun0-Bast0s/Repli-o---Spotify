CREATE DATABASE IF NOT EXISTS spotify_clone;
USE spotify_clone;
UPDATE usuarios SET tipo = 'admin' WHERE email = 'bruno2010@gmail.com';
CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(255) DEFAULT 'https://via.placeholder.com/150',
    tipo ENUM('user','admin') NOT NULL DEFAULT 'user',            -- ADICIONADO: controle de acesso
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS artistas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    foto_url VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS musicas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(100) NOT NULL,
    duracao VARCHAR(10) NOT NULL,
    capa_url VARCHAR(255) NOT NULL,
    arquivo_url VARCHAR(255) NOT NULL,
    artista_id INT,
    FOREIGN KEY (artista_id) REFERENCES artistas(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS playlists (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    usuario_id INT,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS playlist_musicas (
    playlist_id INT,
    musica_id INT,
    PRIMARY KEY (playlist_id, musica_id),
    FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE,
    FOREIGN KEY (musica_id) REFERENCES musicas(id) ON DELETE CASCADE
);

-- ADICIONADO: músicas favoritas (curtidas)
CREATE TABLE IF NOT EXISTS favoritos (
    usuario_id INT,
    musica_id INT,
    PRIMARY KEY (usuario_id, musica_id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (musica_id) REFERENCES musicas(id) ON DELETE CASCADE
);

-- Dados iniciais para teste
INSERT INTO artistas (nome, foto_url) VALUES
('Synthwave Boy', 'https://picsum.photos/seed/art1/200'),
('Lo-Fi Beats', 'https://picsum.photos/seed/art2/200');

INSERT INTO musicas (titulo, duracao, capa_url, arquivo_url, artista_id) VALUES
('Midnight Drive', '06:12', 'https://picsum.photos/seed/mus1/300', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', 1),
('Coding Chill', '07:05', 'https://picsum.photos/seed/mus2/300', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', 2),
('Neon Horizon', '05:44', 'https://picsum.photos/seed/mus3/300', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', 1);

-- Para virar admin depois de cadastrar sua conta pelo site:
-- UPDATE usuarios SET tipo = 'admin' WHERE email = 'seu@email.com';
