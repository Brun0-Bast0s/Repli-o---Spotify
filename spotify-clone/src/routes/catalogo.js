const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { auth, admin } = require('../middlewares/auth');
const { wrap, erro, texto, duracaoValida, urlValida } = require('../utils');

router.use(auth); // todas as rotas do catálogo exigem login

/* ---------- UPLOAD DE ARQUIVOS (mp3 e capa) ---------- */
const PASTA = path.join(__dirname, '..', '..', 'public', 'uploads');
fs.mkdirSync(PASTA, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: PASTA,
    filename: (req, file, cb) => cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 30 * 1024 * 1024 }, // 30 MB
  fileFilter: (req, file, cb) => {
    const audio = file.fieldname === 'audio';
    const ok = audio ? /\.mp3$/i.test(file.originalname) && file.mimetype === 'audio/mpeg' : /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype);
    cb(ok ? null : erro(400, audio ? 'O áudio precisa ser um arquivo .mp3' : 'A capa precisa ser uma imagem JPG, PNG, WEBP ou GIF'), ok);
  },
});
const campos = upload.fields([{ name: 'audio', maxCount: 1 }, { name: 'capa', maxCount: 1 }]);

// apaga do disco um arquivo enviado por upload (ignora URLs externas)
const apagar = (url) => { if (url && url.startsWith('/uploads/')) fs.unlink(path.join(PASTA, path.basename(url)), () => {}); };
// se der erro de validação, remove os arquivos que acabaram de ser enviados
const comLimpeza = (fn) => wrap(async (req, res) => {
  try { await fn(req, res); }
  catch (e) { Object.values(req.files || {}).flat().forEach((f) => fs.unlink(f.path, () => {})); throw e; }
});

const SELECT_MUSICAS = `
  SELECT m.*, a.nome AS artista_nome,
    EXISTS(SELECT 1 FROM favoritos f WHERE f.musica_id = m.id AND f.usuario_id = ?) AS favorita
  FROM musicas m LEFT JOIN artistas a ON a.id = m.artista_id`;

/* ---------- ARTISTAS ---------- */
router.get('/artistas', wrap(async (req, res) => {
  const [rows] = await db.query('SELECT * FROM artistas ORDER BY nome');
  res.json(rows);
}));

router.get('/artistas/:id', wrap(async (req, res) => {
  const [[artista]] = await db.query('SELECT * FROM artistas WHERE id = ?', [req.params.id]);
  if (!artista) throw erro(404, 'Artista não encontrado');
  const [musicas] = await db.query(`${SELECT_MUSICAS} WHERE m.artista_id = ?`, [req.user.id, req.params.id]);
  res.json({ ...artista, musicas });
}));

const validarArtista = ({ nome, foto_url }) => {
  if (!texto(nome, 2, 100)) throw erro(400, 'Informe o nome do artista');
  if (foto_url && !urlValida(foto_url)) throw erro(400, 'URL da foto inválida');
};

router.post('/artistas', admin, wrap(async (req, res) => {
  validarArtista(req.body);
  const [r] = await db.query('INSERT INTO artistas (nome, foto_url) VALUES (?, ?)', [req.body.nome.trim(), req.body.foto_url || null]);
  res.status(201).json({ id: r.insertId });
}));

router.put('/artistas/:id', admin, wrap(async (req, res) => {
  validarArtista(req.body);
  const [r] = await db.query('UPDATE artistas SET nome = ?, foto_url = ? WHERE id = ?', [req.body.nome.trim(), req.body.foto_url || null, req.params.id]);
  if (!r.affectedRows) throw erro(404, 'Artista não encontrado');
  res.json({ mensagem: 'Artista atualizado' });
}));

router.delete('/artistas/:id', admin, wrap(async (req, res) => {
  const [musicas] = await db.query('SELECT arquivo_url, capa_url FROM musicas WHERE artista_id = ?', [req.params.id]);
  const [r] = await db.query('DELETE FROM artistas WHERE id = ?', [req.params.id]);
  if (!r.affectedRows) throw erro(404, 'Artista não encontrado');
  musicas.forEach((m) => { apagar(m.arquivo_url); apagar(m.capa_url); });
  res.json({ mensagem: 'Artista excluído' });
}));

/* ---------- MÚSICAS ---------- */
// GET /api/musicas?q=termo  (busca por título ou artista)
router.get('/musicas', wrap(async (req, res) => {
  const q = (req.query.q || '').trim();
  const [rows] = q
    ? await db.query(`${SELECT_MUSICAS} WHERE m.titulo LIKE ? OR a.nome LIKE ? ORDER BY m.titulo`, [req.user.id, `%${q}%`, `%${q}%`])
    : await db.query(`${SELECT_MUSICAS} ORDER BY m.id DESC`, [req.user.id]);
  res.json(rows);
}));

router.get('/musicas/:id', wrap(async (req, res) => {
  const [[m]] = await db.query(`${SELECT_MUSICAS} WHERE m.id = ?`, [req.user.id, req.params.id]);
  if (!m) throw erro(404, 'Música não encontrada');
  res.json(m);
}));

const validarMusica = (b) => {
  if (!texto(b.titulo, 1, 100)) throw erro(400, 'Informe o título da música');
  if (!duracaoValida(b.duracao)) throw erro(400, 'Duração inválida. Use o formato mm:ss');
  if (!b.artista_id) throw erro(400, 'Escolha o artista');
  if (b.capa_url && !urlValida(b.capa_url) && !b.capa_url.startsWith('/uploads/')) throw erro(400, 'URL da capa inválida');
};

// POST /api/musicas  (multipart: audio [.mp3], capa [imagem, opcional] ou capa_url)
router.post('/musicas', admin, campos, comLimpeza(async (req, res) => {
  const f = req.files || {}, b = req.body;
  if (!f.audio) throw erro(400, 'Envie o arquivo .mp3 da música');
  validarMusica(b);
  const capa = f.capa ? '/uploads/' + f.capa[0].filename : b.capa_url || `https://picsum.photos/seed/${encodeURIComponent(b.titulo.trim())}/300`;
  const [r] = await db.query('INSERT INTO musicas (titulo, duracao, capa_url, arquivo_url, artista_id) VALUES (?,?,?,?,?)',
    [b.titulo.trim(), b.duracao, capa, '/uploads/' + f.audio[0].filename, b.artista_id]);
  res.status(201).json({ id: r.insertId });
}));

// PUT /api/musicas/:id  (JSON ou multipart; arquivos novos são opcionais)
router.put('/musicas/:id', admin, campos, comLimpeza(async (req, res) => {
  const f = req.files || {}, b = req.body;
  const [[atual]] = await db.query('SELECT * FROM musicas WHERE id = ?', [req.params.id]);
  if (!atual) throw erro(404, 'Música não encontrada');
  validarMusica(b);
  const audio = f.audio ? '/uploads/' + f.audio[0].filename : atual.arquivo_url;
  const capa = f.capa ? '/uploads/' + f.capa[0].filename : b.capa_url || atual.capa_url;
  await db.query('UPDATE musicas SET titulo=?, duracao=?, capa_url=?, arquivo_url=?, artista_id=? WHERE id=?',
    [b.titulo.trim(), b.duracao, capa, audio, b.artista_id, req.params.id]);
  if (audio !== atual.arquivo_url) apagar(atual.arquivo_url);
  if (capa !== atual.capa_url) apagar(atual.capa_url);
  res.json({ mensagem: 'Música atualizada' });
}));

router.delete('/musicas/:id', admin, wrap(async (req, res) => {
  const [[m]] = await db.query('SELECT * FROM musicas WHERE id = ?', [req.params.id]);
  if (!m) throw erro(404, 'Música não encontrada');
  await db.query('DELETE FROM musicas WHERE id = ?', [req.params.id]);
  apagar(m.arquivo_url); apagar(m.capa_url);
  res.json({ mensagem: 'Música excluída' });
}));

module.exports = router;
