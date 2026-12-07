const jwt = require('jsonwebtoken');

// Exige token JWT válido
exports.auth = (req, res, next) => {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ erro: 'Faça login para continuar' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ erro: 'Sessão expirada. Entre novamente' });
  }
};

// Exige usuário administrador
exports.admin = (req, res, next) =>
  req.user.tipo === 'admin' ? next() : res.status(403).json({ erro: 'Acesso restrito a administradores' });
