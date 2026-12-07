/* ========== Utilidades ========== */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (s) => (isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '0:00');
const dados = (f) => Object.fromEntries(new FormData(f));

let token = localStorage.getItem('token');
let user = JSON.parse(localStorage.getItem('user') || 'null');
let lista = [];      // músicas exibidas na tela atual
let fila = [], idx = -1; // fila de reprodução
let pendente = null; // música aguardando escolha de playlist

function toast(msg, erro) {
  const t = $('#toast');
  t.textContent = msg; t.className = 'show' + (erro ? ' err' : '');
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.className = ''), 2800);
}

async function api(url, method = 'GET', body) {
  const r = await fetch('/api' + url, {
    method,
    headers: { ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && token) { sair(); throw new Error(d.erro || 'Sessão expirada'); }
  if (!r.ok) throw new Error(d.erro || 'Erro inesperado');
  return d;
}
const tentar = (fn) => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message, true); } };

/* ========== Autenticação ========== */
document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t === b));
  $('#fLogin').hidden = b.dataset.tab !== 'login';
  $('#fReg').hidden = b.dataset.tab !== 'reg';
}));

function sessao(d) {
  token = d.token; user = d.user;
  localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(user));
  entrar();
}
$('#fLogin').addEventListener('submit', async (e) => { e.preventDefault(); tentar(async () => sessao(await api('/auth/login', 'POST', dados(e.target))))(); });
$('#fReg').addEventListener('submit', async (e) => { e.preventDefault(); tentar(async () => sessao(await api('/auth/register', 'POST', dados(e.target))))(); });

function sair() {
  token = null; user = null; localStorage.clear();
  audio.pause(); audio.removeAttribute('src'); fila = []; idx = -1; atualizarPlayer();
  $('#app').hidden = true; $('#auth').hidden = false;
}
$('#btnSair').addEventListener('click', sair);

function entrar() {
  $('#auth').hidden = true; $('#app').hidden = false;
  $('#navAdmin').hidden = user.tipo !== 'admin';
  if (!location.hash) location.hash = '#/home';
  carregarSidebar(); rota();
}

async function carregarSidebar() {
  try {
    const pls = await api('/playlists');
    $('#sidePl').innerHTML = pls.map((p) => `<a href="#/playlist/${p.id}">${esc(p.nome)}</a>`).join('');
  } catch {}
}

/* ========== Rotas (SPA) ========== */
const telas = { home, buscar, playlists, playlist, favoritos, perfil, admin };

async function rota() {
  if (!token) return;
  const [, nome = 'home', arg] = (location.hash || '#/home').split('/');
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('on', a.dataset.r === (nome === 'playlist' ? 'playlists' : nome)));
  $('#view').innerHTML = '<p class="vazio">Carregando…</p>';
  try { await (telas[nome] || home)(arg); }
  catch (e) { $('#view').innerHTML = `<p class="vazio">${esc(e.message)}</p>`; }
  marcar();
}
window.addEventListener('hashchange', rota);

/* ========== Componentes ========== */
function trackList(ms, { remover } = {}) {
  lista = ms;
  if (!ms.length) return '<p class="vazio">Nenhuma música por aqui ainda.</p>';
  return '<div class="tracks">' + ms.map((m, i) => `
    <div class="track" data-i="${i}" data-id="${m.id}">
      <img src="${esc(m.capa_url)}" alt="">
      <div class="info"><b>${esc(m.titulo)}</b><span>${esc(m.artista_nome || '')}</span></div>
      <span class="dur">${esc(m.duracao)}</span>
      <button class="ic ${m.favorita ? 'on' : ''}" data-act="fav" title="Curtir">${m.favorita ? '♥' : '♡'}</button>
      <button class="ic" data-act="add" title="Adicionar à playlist">＋</button>
      ${remover ? '<button class="ic" data-act="rm" title="Remover da playlist">✕</button>' : ''}
    </div>`).join('') + '</div>';
}

function cardArtista(a) {
  return `<div class="card"><img class="art" src="${esc(a.foto_url || 'https://picsum.photos/seed/' + a.id + '/200')}" alt=""><b>${esc(a.nome)}</b><span>Artista</span></div>`;
}

/* ========== Telas ========== */
async function home() {
  const [ms, ar] = await Promise.all([api('/musicas'), api('/artistas')]);
  const h = new Date().getHours();
  $('#view').innerHTML = `<h1>${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}, ${esc(user.nome.split(' ')[0])}</h1>
    <h2>Artistas</h2><div class="row">${ar.map(cardArtista).join('') || '<p class="vazio">Sem artistas.</p>'}</div>
    <h2>Músicas</h2>${trackList(ms)}`;
}

async function buscar() {
  $('#view').innerHTML = `<h1>Buscar</h1><div class="inline"><input id="q" placeholder="Música ou artista" autofocus></div><div id="res"></div>`;
  const fazer = async () => {
    try { const q = $('#q').value.trim(); $('#res').innerHTML = trackList(await api('/musicas?q=' + encodeURIComponent(q))); marcar(); }
    catch (e) { toast(e.message, true); }
  };
  let t; $('#q').addEventListener('input', () => { clearTimeout(t); t = setTimeout(fazer, 300); });
  fazer();
}

async function playlists() {
  const pls = await api('/playlists');
  $('#view').innerHTML = `<h1>Suas playlists</h1>
    <form id="fPl" class="inline"><input name="nome" placeholder="Nome da nova playlist" required><button class="btn">Criar</button></form>
    <div class="row">${pls.map((p) => `<a class="card link-card" href="#/playlist/${p.id}"><div class="pl-icon">♫</div><b>${esc(p.nome)}</b><span>${p.total} música(s)</span></a>`).join('') || '<p class="vazio">Crie sua primeira playlist acima.</p>'}</div>`;
  $('#fPl').addEventListener('submit', (e) => { e.preventDefault(); tentar(async () => {
    const r = await api('/playlists', 'POST', dados(e.target)); toast('Playlist criada'); carregarSidebar(); location.hash = '#/playlist/' + r.id;
  })(); });
}

async function playlist(id) {
  const p = await api('/playlists/' + id);
  $('#view').innerHTML = `<div class="cab"><h1>${esc(p.nome)}</h1>
    <button class="btn" id="bTocar">Tocar</button><button class="btn ghost" id="bRen">Renomear</button><button class="btn danger" id="bDel">Excluir</button></div>
    ${trackList(p.musicas, { remover: true })}`;
  $('#bTocar').onclick = () => p.musicas.length ? tocar(p.musicas, 0) : toast('A playlist está vazia', true);
  $('#bRen').onclick = tentar(async () => {
    const n = prompt('Novo nome da playlist:', p.nome); if (!n) return;
    await api('/playlists/' + id, 'PUT', { nome: n }); toast('Playlist renomeada'); carregarSidebar(); rota();
  });
  $('#bDel').onclick = tentar(async () => {
    if (!confirm('Excluir esta playlist?')) return;
    await api('/playlists/' + id, 'DELETE'); toast('Playlist excluída'); carregarSidebar(); location.hash = '#/playlists';
  });
}

async function favoritos() {
  $('#view').innerHTML = `<h1>Músicas curtidas</h1>${trackList(await api('/favoritos'))}`;
}

async function perfil() {
  $('#view').innerHTML = `<h1>Seu perfil</h1>
    <form id="fPerfil" class="card" style="max-width:440px">
      <img class="art" src="${esc(user.avatar_url)}" alt="" style="width:110px;height:110px;border-radius:50%;object-fit:cover">
      <label>Nome<input name="nome" value="${esc(user.nome)}" required minlength="2"></label>
      <label>E-mail<input value="${esc(user.email)}" disabled></label>
      <label>URL da foto<input name="avatar_url" value="${esc(user.avatar_url)}" placeholder="https://..."></label>
      <label>Nova senha (opcional)<input name="senha" type="password" minlength="6" placeholder="Deixe vazio para manter"></label>
      <button class="btn">Salvar alterações</button>
      <button type="button" class="btn ghost" id="bSair">Sair da conta</button>
      <button type="button" class="btn danger" id="bExcluir">Excluir minha conta</button>
    </form>`;
  $('#fPerfil').addEventListener('submit', (e) => { e.preventDefault(); tentar(async () => {
    const u = await api('/auth/me', 'PUT', dados(e.target));
    user = u; localStorage.setItem('user', JSON.stringify(u)); toast('Perfil atualizado'); rota();
  })(); });
  $('#bSair').onclick = sair;
  $('#bExcluir').onclick = tentar(async () => {
    if (!confirm('Excluir sua conta e todas as suas playlists? Não dá para desfazer.')) return;
    await api('/auth/me', 'DELETE'); sair();
  });
}

async function admin() {
  if (user.tipo !== 'admin') throw new Error('Acesso restrito a administradores');
  const [ar, ms] = await Promise.all([api('/artistas'), api('/musicas')]);
  $('#view').innerHTML = `<h1>Painel do administrador</h1>
    <div class="grid2">
      <form id="fArt" class="card"><h3>Novo artista</h3><input name="nome" placeholder="Nome" required><input name="foto_url" placeholder="URL da foto"><button class="btn">Adicionar artista</button></form>
      <form id="fMus" class="card"><h3>Nova música</h3>
        <input name="titulo" placeholder="Título" required>
        <label>Arquivo da música (.mp3)<input name="audio" type="file" accept=".mp3,audio/mpeg" required></label>
        <input name="duracao" placeholder="Duração (mm:ss) — preenchida ao escolher o mp3" required>
        <label>Capa (imagem, opcional)<input name="capa" type="file" accept="image/*"></label>
        <input name="capa_url" placeholder="ou cole a URL de uma capa (opcional)">
        <select name="artista_id" required><option value="">Escolha o artista</option>${ar.map((a) => `<option value="${a.id}">${esc(a.nome)}</option>`).join('')}</select>
        <button class="btn">Adicionar música</button></form>
    </div>
    <h2>Artistas</h2>${ar.map((a) => `<div class="track" style="grid-template-columns:1fr auto auto;cursor:default"><b>${esc(a.nome)}</b><button class="ic" data-adm="edit-art" data-id="${a.id}">Editar</button><button class="ic" data-adm="del-art" data-id="${a.id}">Excluir</button></div>`).join('')}
    <h2>Músicas</h2>${ms.map((m) => `<div class="track" style="grid-template-columns:1fr auto auto;cursor:default"><div class="info"><b>${esc(m.titulo)}</b><span>${esc(m.artista_nome || '')}</span></div><button class="ic" data-adm="edit-mus" data-id="${m.id}">Editar</button><button class="ic" data-adm="del-mus" data-id="${m.id}">Excluir</button></div>`).join('')}`;
  const enviar = (form, url) => form.addEventListener('submit', (e) => { e.preventDefault(); tentar(async () => { await api(url, 'POST', url === '/musicas' ? new FormData(form) : dados(form)); toast('Adicionado'); rota(); })(); });
  enviar($('#fArt'), '/artistas'); enviar($('#fMus'), '/musicas');
  // descobre a duração do mp3 escolhido
  $('#fMus [name=audio]').addEventListener('change', (e) => {
    const f = e.target.files[0]; if (!f) return;
    const a = new Audio(URL.createObjectURL(f));
    a.addEventListener('loadedmetadata', () => { $('#fMus [name=duracao]').value = fmt(a.duration); URL.revokeObjectURL(a.src); });
  });
  $('#view').onclick = tentar(async (e) => {
    const b = e.target.closest('[data-adm]'); if (!b) return;
    const [acao, tipo] = b.dataset.adm.split('-'), id = b.dataset.id, rotaApi = tipo === 'art' ? '/artistas/' : '/musicas/';
    if (acao === 'del') { if (!confirm('Excluir? Isso apaga também o que depende disso.')) return; await api(rotaApi + id, 'DELETE'); toast('Excluído'); return rota(); }
    if (tipo === 'art') {
      const a = ar.find((x) => x.id == id), nome = prompt('Nome do artista:', a.nome); if (!nome) return;
      await api(rotaApi + id, 'PUT', { nome, foto_url: a.foto_url });
    } else {
      const m = ms.find((x) => x.id == id), titulo = prompt('Título da música:', m.titulo); if (!titulo) return;
      await api(rotaApi + id, 'PUT', { ...m, titulo });
    }
    toast('Atualizado'); rota();
  });
}

/* ========== Cliques nas músicas ========== */
$('#view').addEventListener('click', tentar(async (e) => {
  const row = e.target.closest('.track[data-i]'); if (!row) return;
  const i = +row.dataset.i, m = lista[i], btn = e.target.closest('[data-act]'), act = btn && btn.dataset.act;
  if (!act) return tocar(lista, i);
  if (act === 'fav') {
    await api('/favoritos/' + m.id, m.favorita ? 'DELETE' : 'POST');
    m.favorita = m.favorita ? 0 : 1;
    if (location.hash === '#/favoritos') return rota();
    btn.textContent = m.favorita ? '♥' : '♡'; btn.classList.toggle('on', !!m.favorita);
  }
  if (act === 'add') {
    const pls = await api('/playlists'); pendente = m.id;
    $('#dlg').innerHTML = `<h3>Adicionar a uma playlist</h3>${pls.map((p) => `<button class="item" data-pl="${p.id}">${esc(p.nome)}</button>`).join('') || '<p class="vazio">Você ainda não tem playlists. Crie uma em “Playlists”.</p>'}<button class="btn ghost" data-close style="margin-top:12px">Fechar</button>`;
    $('#dlg').showModal();
  }
  if (act === 'rm') {
    await api(`/playlists/${location.hash.split('/')[2]}/musicas/${m.id}`, 'DELETE'); toast('Música removida'); carregarSidebar(); rota();
  }
}));

$('#dlg').addEventListener('click', tentar(async (e) => {
  if (e.target.closest('[data-close]') || e.target === $('#dlg')) return $('#dlg').close();
  const b = e.target.closest('[data-pl]'); if (!b) return;
  await api(`/playlists/${b.dataset.pl}/musicas`, 'POST', { musica_id: pendente });
  $('#dlg').close(); toast('Adicionada à playlist'); carregarSidebar();
}));

/* ========== Player ========== */
const audio = $('#audio');
audio.volume = 0.8;

function tocar(l, i) { fila = l.slice(); idx = i; carregar(); }
function carregar() {
  const m = fila[idx]; if (!m) return;
  audio.src = m.arquivo_url;
  audio.play().catch(() => toast('Não foi possível tocar esta música', true));
  atualizarPlayer(); marcar();
}
function atualizarPlayer() {
  const m = fila[idx];
  $('#pCapa').hidden = !m; if (m) $('#pCapa').src = m.capa_url;
  $('#pTitulo').textContent = m ? m.titulo : 'Nada tocando';
  $('#pArtista').textContent = m ? m.artista_nome || '' : 'Escolha uma música';
  $('#bPlay').textContent = audio.paused ? '▶' : '⏸';
}
function marcar() {
  const atual = fila[idx];
  document.querySelectorAll('.track[data-id]').forEach((r) => r.classList.toggle('on', !!atual && +r.dataset.id === atual.id));
}
const proxima = () => { if (!fila.length) return; idx = (idx + 1) % fila.length; carregar(); };
const anterior = () => { if (!fila.length) return; if (audio.currentTime > 3) audio.currentTime = 0; else { idx = (idx - 1 + fila.length) % fila.length; carregar(); } };

$('#bPlay').onclick = () => { if (!fila.length) return toast('Escolha uma música para tocar', true); audio.paused ? audio.play() : audio.pause(); };
$('#bNext').onclick = proxima; $('#bPrev').onclick = anterior;
audio.addEventListener('play', atualizarPlayer); audio.addEventListener('pause', atualizarPlayer);
audio.addEventListener('ended', proxima);
audio.addEventListener('timeupdate', () => {
  $('#tAtual').textContent = fmt(audio.currentTime); $('#tTotal').textContent = fmt(audio.duration);
  $('#seek').value = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
});
$('#seek').addEventListener('input', (e) => { if (audio.duration) audio.currentTime = (e.target.value / 100) * audio.duration; });
$('#vol').addEventListener('input', (e) => (audio.volume = e.target.value));

/* ========== Início ========== */
if (token && user) entrar();
