const router = require('express').Router();
const db = require('../db');
const { auth } = require('../middlewares/auth');
const { wrap, erro, texto } = require('../utils');

router.use(auth);

// Busca a playlist garantindo que pertence ao usuário logado
async function minha(req) {
  const [[p]] = await db.query('SELECT * FROM playlists WHERE id = ? AND usuario_id = ?', [req.params.id, req.user.id]);
  if (!p) throw erro(404, 'Playlist não encontrada');
  return p;
}

router.get('/', wrap(async (req, res) => {
  const [rows] = await db.query(
    `SELECT p.*, COUNT(pm.musica_id) AS total FROM playlists p
     LEFT JOIN playlist_musicas pm ON pm.playlist_id = p.id
     WHERE p.usuario_id = ? GROUP BY p.id ORDER BY p.id DESC`, [req.user.id]);
  res.json(rows);
}));

router.post('/', wrap(async (req, res) => {
  if (!texto(req.body.nome, 1, 100)) throw erro(400, 'Dê um nome para a playlist');
  const [r] = await db.query('INSERT INTO playlists (nome, usuario_id) VALUES (?, ?)', [req.body.nome.trim(), req.user.id]);
  res.status(201).json({ id: r.insertId });
}));

router.get('/:id', wrap(async (req, res) => {
  const p = await minha(req);
  const [musicas] = await db.query(
    `SELECT m.*, a.nome AS artista_nome,
       EXISTS(SELECT 1 FROM favoritos f WHERE f.musica_id = m.id AND f.usuario_id = ?) AS favorita
     FROM playlist_musicas pm JOIN musicas m ON m.id = pm.musica_id
     LEFT JOIN artistas a ON a.id = m.artista_id WHERE pm.playlist_id = ?`, [req.user.id, p.id]);
  res.json({ ...p, musicas });
}));

router.put('/:id', wrap(async (req, res) => {
  await minha(req);
  if (!texto(req.body.nome, 1, 100)) throw erro(400, 'Dê um nome para a playlist');
  await db.query('UPDATE playlists SET nome = ? WHERE id = ?', [req.body.nome.trim(), req.params.id]);
  res.json({ mensagem: 'Playlist atualizada' });
}));

router.delete('/:id', wrap(async (req, res) => {
  await minha(req);
  await db.query('DELETE FROM playlists WHERE id = ?', [req.params.id]);
  res.json({ mensagem: 'Playlist excluída' });
}));

router.post('/:id/musicas', wrap(async (req, res) => {
  await minha(req);
  const [[m]] = await db.query('SELECT id FROM musicas WHERE id = ?', [req.body.musica_id]);
  if (!m) throw erro(404, 'Música não encontrada');
  const [ja] = await db.query('SELECT 1 FROM playlist_musicas WHERE playlist_id = ? AND musica_id = ?', [req.params.id, m.id]);
  if (ja.length) throw erro(409, 'Esta música já está na playlist');
  await db.query('INSERT INTO playlist_musicas (playlist_id, musica_id) VALUES (?, ?)', [req.params.id, m.id]);
  res.status(201).json({ mensagem: 'Música adicionada' });
}));

router.delete('/:id/musicas/:musicaId', wrap(async (req, res) => {
  await minha(req);
  await db.query('DELETE FROM playlist_musicas WHERE playlist_id = ? AND musica_id = ?', [req.params.id, req.params.musicaId]);
  res.json({ mensagem: 'Música removida' });
}));

module.exports = router;
