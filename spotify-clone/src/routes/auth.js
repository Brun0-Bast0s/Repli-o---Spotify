const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { auth } = require('../middlewares/auth');
const { wrap, erro, emailValido, texto, urlValida } = require('../utils');

const gerarToken = (u) =>
  jwt.sign({ id: u.id, tipo: u.tipo }, process.env.JWT_SECRET, { expiresIn: '7d' });
const publico = ({ id, nome, email, avatar_url, tipo }) => ({ id, nome, email, avatar_url, tipo });

// POST /api/auth/register
router.post('/register', wrap(async (req, res) => {
  const { nome, email, senha } = req.body;
  if (!texto(nome, 2, 100)) throw erro(400, 'Informe um nome com pelo menos 2 letras');
  if (!emailValido(email)) throw erro(400, 'E-mail inválido');
  if (!texto(senha, 6, 100)) throw erro(400, 'A senha precisa ter pelo menos 6 caracteres');

  const [existe] = await db.query('SELECT id FROM usuarios WHERE email = ?', [email.toLowerCase()]);
  if (existe.length) throw erro(409, 'Este e-mail já está cadastrado');

  const hash = await bcrypt.hash(senha, 10);
  const [r] = await db.query('INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)', [nome.trim(), email.toLowerCase(), hash]);
  const [[u]] = await db.query('SELECT * FROM usuarios WHERE id = ?', [r.insertId]);
  res.status(201).json({ token: gerarToken(u), user: publico(u) });
}));

// POST /api/auth/login
router.post('/login', wrap(async (req, res) => {
  const { email, senha } = req.body;
  if (!emailValido(email) || !texto(senha, 1, 100)) throw erro(400, 'Informe e-mail e senha');
  const [[u]] = await db.query('SELECT * FROM usuarios WHERE email = ?', [email.toLowerCase()]);
  if (!u || !(await bcrypt.compare(senha, u.senha_hash))) throw erro(400, 'E-mail ou senha incorretos');
  res.json({ token: gerarToken(u), user: publico(u) });
}));

// GET /api/auth/me
router.get('/me', auth, wrap(async (req, res) => {
  const [[u]] = await db.query('SELECT * FROM usuarios WHERE id = ?', [req.user.id]);
  if (!u) throw erro(401, 'Usuário não encontrado');
  res.json(publico(u));
}));

// PUT /api/auth/me  (nome, avatar_url, senha opcional)
router.put('/me', auth, wrap(async (req, res) => {
  const { nome, avatar_url, senha } = req.body;
  if (!texto(nome, 2, 100)) throw erro(400, 'Informe um nome com pelo menos 2 letras');
  if (avatar_url && !urlValida(avatar_url)) throw erro(400, 'URL da foto inválida');
  if (senha && !texto(senha, 6, 100)) throw erro(400, 'A nova senha precisa ter pelo menos 6 caracteres');

  await db.query('UPDATE usuarios SET nome = ?, avatar_url = COALESCE(NULLIF(?, ""), avatar_url) WHERE id = ?', [nome.trim(), avatar_url || '', req.user.id]);
  if (senha) await db.query('UPDATE usuarios SET senha_hash = ? WHERE id = ?', [await bcrypt.hash(senha, 10), req.user.id]);
  const [[u]] = await db.query('SELECT * FROM usuarios WHERE id = ?', [req.user.id]);
  res.json(publico(u));
}));

// DELETE /api/auth/me
router.delete('/me', auth, wrap(async (req, res) => {
  await db.query('DELETE FROM usuarios WHERE id = ?', [req.user.id]);
  res.json({ mensagem: 'Conta excluída' });
}));

module.exports = router;
