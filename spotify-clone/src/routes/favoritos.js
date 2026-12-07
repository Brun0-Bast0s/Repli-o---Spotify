const router = require('express').Router();
const db = require('../db');
const { auth } = require('../middlewares/auth');
const { wrap, erro } = require('../utils');

router.use(auth);

router.get('/', wrap(async (req, res) => {
  const [rows] = await db.query(
    `SELECT m.*, a.nome AS artista_nome, 1 AS favorita FROM favoritos f
     JOIN musicas m ON m.id = f.musica_id LEFT JOIN artistas a ON a.id = m.artista_id
     WHERE f.usuario_id = ?`, [req.user.id]);
  res.json(rows);
}));

router.post('/:musicaId', wrap(async (req, res) => {
  const [[m]] = await db.query('SELECT id FROM musicas WHERE id = ?', [req.params.musicaId]);
  if (!m) throw erro(404, 'Música não encontrada');
  await db.query('INSERT IGNORE INTO favoritos (usuario_id, musica_id) VALUES (?, ?)', [req.user.id, m.id]);
  res.status(201).json({ mensagem: 'Música curtida' });
}));

router.delete('/:musicaId', wrap(async (req, res) => {
  await db.query('DELETE FROM favoritos WHERE usuario_id = ? AND musica_id = ?', [req.user.id, req.params.musicaId]);
  res.json({ mensagem: 'Curtida removida' });
}));

module.exports = router;
