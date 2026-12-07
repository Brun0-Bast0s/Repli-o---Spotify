// Repassa erros de funções async para o middleware de erro do Express
exports.wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Erro com status HTTP definido
exports.erro = (status, mensagem) => Object.assign(new Error(mensagem), { status });

exports.emailValido = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e || '');
exports.texto = (v, min = 1, max = 255) => typeof v === 'string' && v.trim().length >= min && v.trim().length <= max;
exports.duracaoValida = (d) => /^\d{1,2}:\d{2}$/.test(d || '');
exports.urlValida = (u) => { try { return ['http:', 'https:'].includes(new URL(u).protocol); } catch { return false; } };
