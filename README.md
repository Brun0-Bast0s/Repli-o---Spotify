# 🎵 Spotify Clone

Projeto Web da disciplina — **Replicação de Aplicações Existentes**.
Aplicação web que reproduz as principais características visuais, funcionalidades e regras de negócio do **Spotify**, com front-end, API REST própria, banco de dados relacional e autenticação.

## 👥 Integrantes

| Integrante | Responsabilidades |
|---|---|
| **Bruno Bastos** | Arquitetura e modelagem do banco de dados; conexão com o MySQL; autenticação com JWT e criptografia de senha; middlewares de proteção de rotas e controle de acesso (usuário/admin); API de playlists e favoritos; upload de arquivos `.mp3` e capas (multer); tratamento central de erros; integração geral entre front-end, back-end e banco. |
| **Samuel** | API do catálogo (CRUD de artistas e músicas, busca por título/artista); painel de administrador; player de áudio (play/pause, anterior/próxima, progresso e volume); roteamento das telas (SPA) e consumo da API com `fetch`; telas de playlists, curtidas e busca. |
| **Pedro Fritch** | Layout e identidade visual no estilo do Spotify (HTML e CSS); responsividade para celular; telas de login, cadastro e perfil; dados iniciais de teste; testes manuais das funcionalidades; documentação (README). |

---

## 📖 Descrição da aplicação original

O **Spotify** é uma plataforma de streaming de música. O usuário cria uma conta, explora um catálogo de músicas e artistas, busca faixas, ouve músicas em um player fixo na parte inferior da tela, organiza suas músicas em playlists e marca suas favoritas. Os artistas e músicas do catálogo são gerenciados pela própria plataforma.

## 🎯 Escopo do projeto

Seguindo a orientação de definir um escopo viável, o grupo priorizou o núcleo da experiência do Spotify:

- Conta de usuário e perfil
- Catálogo de músicas e artistas com busca
- Player de áudio
- Playlists pessoais
- Músicas curtidas
- Painel de administração do catálogo

Ficaram fora do escopo: recomendações personalizadas, podcasts, seguir artistas, compartilhamento social e planos pagos.

---

## 📋 Planejamento

### Requisitos funcionais

| Código | Requisito |
|---|---|
| RF01 | O sistema deve permitir o cadastro de usuários com nome, e-mail e senha. |
| RF02 | O sistema deve permitir login e logout. |
| RF03 | O usuário deve poder visualizar e editar seu perfil (nome, foto e senha) e excluir sua conta. |
| RF04 | O sistema deve listar músicas e artistas do catálogo. |
| RF05 | O usuário deve poder buscar músicas por título ou nome do artista. |
| RF06 | O usuário deve poder tocar músicas em um player com play/pause, anterior, próxima, barra de progresso e volume. |
| RF07 | O usuário deve poder criar, renomear e excluir playlists. |
| RF08 | O usuário deve poder adicionar e remover músicas de suas playlists. |
| RF09 | O usuário deve poder curtir e descurtir músicas e ver a lista de curtidas. |
| RF10 | O administrador deve poder cadastrar, editar e excluir artistas. |
| RF11 | O administrador deve poder cadastrar (com upload de arquivo `.mp3` e capa), editar e excluir músicas. |

### Requisitos não funcionais

| Código | Requisito |
|---|---|
| RNF01 | Interface responsiva, adaptada a computador e celular. |
| RNF02 | Senhas armazenadas criptografadas (bcrypt), nunca em texto puro. |
| RNF03 | Autenticação por token JWT com expiração de 7 dias. |
| RNF04 | Rotas da API protegidas; acesso negado retorna status HTTP adequado (401/403). |
| RNF05 | Dados validados no servidor, com mensagens de erro claras em JSON. |
| RNF06 | Consultas ao banco com parâmetros (`?`), evitando SQL Injection. |
| RNF07 | Textos exibidos na tela são escapados, evitando XSS. |
| RNF08 | Código organizado em camadas (rotas, middlewares, banco) e documentado. |

### Regras de negócio

1. O e-mail do usuário é único; não é possível cadastrar dois usuários com o mesmo e-mail.
2. A senha deve ter no mínimo 6 caracteres e o nome no mínimo 2.
3. Somente usuários autenticados acessam o catálogo, as playlists e as curtidas.
4. Somente administradores (`tipo = 'admin'`) criam, editam ou excluem artistas e músicas.
5. Cada usuário só visualiza e altera as **suas** playlists.
6. Uma música não pode ser adicionada duas vezes à mesma playlist.
7. Ao excluir um artista, suas músicas também são excluídas (e os arquivos enviados são apagados do servidor).
8. Ao excluir uma conta, suas playlists e curtidas também são excluídas.
9. Upload de música aceita apenas arquivos `.mp3` (máx. 30 MB); a capa aceita JPG, PNG, WEBP ou GIF.
10. A duração da música é preenchida automaticamente a partir do arquivo `.mp3` escolhido.

### Arquitetura

Aplicação em camadas, com o front-end servido pelo próprio servidor Express:

```
Navegador (HTML + CSS + JS, SPA)
        │  fetch  (JSON / multipart, header Authorization: Bearer <token>)
        ▼
Servidor Express (Node.js)
   ├── routes/        → auth, catalogo, playlists, favoritos
   ├── middlewares/   → auth (JWT) e admin
   ├── utils.js       → validações e tratamento de erros
   └── db.js          → pool de conexões MySQL
        │  mysql2
        ▼
Banco de dados MySQL (spotify_clone)
```

---

## ✅ Funcionalidades implementadas

- Cadastro, login (JWT) e logout
- Gerenciamento de perfil (nome, foto, senha) e exclusão de conta
- Catálogo de músicas e artistas com busca
- Player de áudio com play/pause, anterior/próxima, progresso e volume
- Playlists: criar, renomear, excluir, adicionar e remover músicas
- Músicas curtidas (favoritos)
- Painel de administrador: CRUD de artistas e músicas, com upload de `.mp3` e capas
- Controle de acesso e proteção de rotas (usuário comum × administrador)
- Validação de dados e tratamento de erros
- Layout responsivo (menu inferior no celular)

## 🛠️ Tecnologias utilizadas

- **Front-end:** HTML5, CSS3, JavaScript
- **Back-end:** Node.js, Express
- **Banco de dados:** MySQL (`mysql2`)
- **Autenticação e segurança:** JWT (`jsonwebtoken`), `bcryptjs`, `cors`
- **Upload de arquivos:** `multer`
- **Configuração:** `dotenv`
- **Formato de dados:** JSON
- **Versionamento:** Git e GitHub

## 📁 Estrutura do projeto

```
spotify-clone/
├── src/
│   ├── app.js              # servidor Express
│   ├── db.js               # conexão com o MySQL
│   ├── utils.js            # validações e erros
│   ├── middlewares/auth.js # JWT e controle de admin
│   └── routes/             # auth, catalogo, playlists, favoritos
├── public/
│   ├── index.html
│   ├── css/style.css
│   ├── js/app.js
│   └── uploads/            # mp3 e capas enviados
├── database.sql            # script do banco
├── .env.example
└── package.json
```

---

## 🚀 Instalação e execução

**Pré-requisitos:** [Node.js](https://nodejs.org) e MySQL instalados.

1. Clone o repositório e entre na pasta do projeto:
   ```bash
   git clone <url-do-repositorio>
   cd spotify-clone
   ```
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Crie o banco de dados executando o script `database.sql` no MySQL (Workbench ou terminal):
   ```bash
   mysql -u root -p < database.sql
   ```
4. Copie `.env.example` para `.env` e preencha:
   ```env
   PORT=3000
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=sua_senha_do_mysql
   DB_NAME=spotify_clone
   JWT_SECRET=uma_frase_longa_e_secreta
   ```
5. Inicie o servidor:
   ```bash
   npm start
   ```
6. Acesse **http://localhost:3000**

### Tornando um usuário administrador

Crie uma conta pelo site e execute no MySQL (trocando pelo seu e-mail):

```sql
UPDATE usuarios SET tipo = 'admin' WHERE email = 'seu@email.com';
```

Depois, saia da conta e entre novamente para o menu **Admin** aparecer.

---

## 🔌 Documentação da API

Base: `http://localhost:3000/api`
Autenticação: header `Authorization: Bearer <token>`.
🔒 = exige login · 👑 = exige administrador

### Autenticação e perfil

| Método | Rota | Descrição | Corpo (JSON) |
|---|---|---|---|
| POST | `/auth/register` | Cria uma conta | `nome`, `email`, `senha` |
| POST | `/auth/login` | Login; retorna `token` e `user` | `email`, `senha` |
| GET | `/auth/me` 🔒 | Dados do usuário logado | — |
| PUT | `/auth/me` 🔒 | Edita perfil | `nome`, `avatar_url`, `senha` (opcional) |
| DELETE | `/auth/me` 🔒 | Exclui a própria conta | — |

### Artistas

| Método | Rota | Descrição | Corpo |
|---|---|---|---|
| GET | `/artistas` 🔒 | Lista artistas | — |
| GET | `/artistas/:id` 🔒 | Artista e suas músicas | — |
| POST | `/artistas` 👑 | Cria artista | `nome`, `foto_url` |
| PUT | `/artistas/:id` 👑 | Edita artista | `nome`, `foto_url` |
| DELETE | `/artistas/:id` 👑 | Exclui artista | — |

### Músicas

| Método | Rota | Descrição | Corpo |
|---|---|---|---|
| GET | `/musicas?q=termo` 🔒 | Lista ou busca músicas | — |
| GET | `/musicas/:id` 🔒 | Detalhe da música | — |
| POST | `/musicas` 👑 | Cria música | `multipart/form-data`: `titulo`, `duracao`, `artista_id`, `audio` (.mp3), `capa` (imagem) ou `capa_url` |
| PUT | `/musicas/:id` 👑 | Edita música | JSON ou `multipart/form-data` (arquivos opcionais) |
| DELETE | `/musicas/:id` 👑 | Exclui música e seus arquivos | — |

### Playlists

| Método | Rota | Descrição | Corpo (JSON) |
|---|---|---|---|
| GET | `/playlists` 🔒 | Playlists do usuário | — |
| POST | `/playlists` 🔒 | Cria playlist | `nome` |
| GET | `/playlists/:id` 🔒 | Playlist e suas músicas | — |
| PUT | `/playlists/:id` 🔒 | Renomeia playlist | `nome` |
| DELETE | `/playlists/:id` 🔒 | Exclui playlist | — |
| POST | `/playlists/:id/musicas` 🔒 | Adiciona música | `musica_id` |
| DELETE | `/playlists/:id/musicas/:musicaId` 🔒 | Remove música | — |

### Favoritos

| Método | Rota | Descrição |
|---|---|---|
| GET | `/favoritos` 🔒 | Músicas curtidas |
| POST | `/favoritos/:musicaId` 🔒 | Curte a música |
| DELETE | `/favoritos/:musicaId` 🔒 | Remove a curtida |

### Códigos de resposta

Erros retornam JSON no formato `{ "erro": "mensagem" }`.

| Status | Significado |
|---|---|
| 200 / 201 | Sucesso / criado |
| 400 | Dados inválidos |
| 401 | Não autenticado ou token expirado |
| 403 | Sem permissão (não é administrador) |
| 404 | Recurso não encontrado |
| 409 | Conflito (e-mail já cadastrado, música repetida na playlist) |
| 500 | Erro interno do servidor |

---

## 🗄️ Modelagem do banco de dados

### Diagrama entidade-relacionamento

```mermaid
erDiagram
    usuarios ||--o{ playlists : possui
    usuarios ||--o{ favoritos : curte
    artistas ||--o{ musicas : "lança"
    musicas ||--o{ playlist_musicas : "faz parte de"
    playlists ||--o{ playlist_musicas : contem
    musicas ||--o{ favoritos : "é curtida em"

    usuarios {
        int id PK
        varchar nome
        varchar email UK
        varchar senha_hash
        varchar avatar_url
        enum tipo "user ou admin"
        timestamp criado_em
    }
    artistas {
        int id PK
        varchar nome
        varchar foto_url
    }
    musicas {
        int id PK
        varchar titulo
        varchar duracao
        varchar capa_url
        varchar arquivo_url
        int artista_id FK
    }
    playlists {
        int id PK
        varchar nome
        int usuario_id FK
    }
    playlist_musicas {
        int playlist_id PK, FK
        int musica_id PK, FK
    }
    favoritos {
        int usuario_id PK, FK
        int musica_id PK, FK
    }
```

### Relacionamentos

- Um **artista** possui várias **músicas** (1:N).
- Um **usuário** possui várias **playlists** (1:N).
- **Playlists** e **músicas** se relacionam de muitos para muitos por `playlist_musicas` (N:N).
- **Usuários** e **músicas** se relacionam de muitos para muitos por `favoritos` (N:N).
- Exclusões em cascata (`ON DELETE CASCADE`) mantêm o banco consistente.

### Script do banco

O script completo está no arquivo [`database.sql`](database.sql), que cria o banco `spotify_clone`, as seis tabelas e alguns dados iniciais de teste.

<details>
<summary>Ver script</summary>

```sql
CREATE DATABASE IF NOT EXISTS spotify_clone;
USE spotify_clone;

CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(255) DEFAULT 'https://via.placeholder.com/150',
    tipo ENUM('user','admin') NOT NULL DEFAULT 'user',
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

CREATE TABLE IF NOT EXISTS favoritos (
    usuario_id INT,
    musica_id INT,
    PRIMARY KEY (usuario_id, musica_id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (musica_id) REFERENCES musicas(id) ON DELETE CASCADE
);
```

</details>

---

## 🧗 Desafios encontrados

- **Autenticação e permissões:** garantir que cada usuário acesse só as próprias playlists e que apenas administradores alterem o catálogo, usando JWT e middlewares.
- **Upload de arquivos:** trocar URLs de músicas por upload de `.mp3` (com `multer`), validando tipo e tamanho e apagando os arquivos quando a música ou o artista é excluído.
- **Integração front e back:** servir o front-end pelo próprio Express para evitar problemas de CORS e tratar token expirado redirecionando para o login.
- **Player de áudio:** manter fila de reprodução, destaque da música atual e sincronia da barra de progresso com o `<audio>`.
- **Layout responsivo:** adaptar a barra lateral e o player do Spotify para telas de celular.
- **Trabalho em equipe:** dividir as tarefas, organizar branches e commits no GitHub e manter o código padronizado.

## 🤝 Contribuição de cada integrante

- **Bruno Bastos:** núcleo do back-end — banco de dados, autenticação, segurança e controle de acesso, playlists, favoritos e upload de arquivos.
- **Samuel:** funcionalidades do catálogo e do front — API de músicas e artistas, painel admin, player e integração das telas com a API.
- **Pedro Fritch:** interface e qualidade — layout, responsividade, telas de login e perfil, dados de teste, testes manuais e documentação.

## 📚 Considerações finais

Projeto desenvolvido com finalidade exclusivamente educacional. Nenhum código de aplicações existentes foi copiado, e nenhum dado pessoal real é utilizado. As músicas usadas nos testes são arquivos livres de direitos autorais ou de exemplo.
