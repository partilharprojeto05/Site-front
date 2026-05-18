/**
 * routes/doadores.js — Endpoints REST de doadores
 *
 * Cada rota: valida o input, chama o service, devolve a resposta.
 * Sem controllers separados — tudo aqui mesmo.
 */

const { Router } = require('express');
const sheets = require('../services/sheets');
const reply  = require('../utils/response');

const router = Router();

// ── GET /doadores ──────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const doadores = await sheets.listar();
    reply.ok(res, doadores);
  } catch (err) {
    reply.error(res, err.message, err.status || 500);
  }
});

// ── POST /doadores/publico ─────────────────────────────────────
// Inscrição pública — status inicial: pendente
// DEVE ficar antes de POST / para não conflitar
router.post('/publico', async (req, res) => {
  const { nome, email, telefone, compromisso } = req.body;

  if (!nome || !email || !telefone || !compromisso) {
    return reply.error(res, 'Campos obrigatórios: nome, email, telefone, compromisso', 400);
  }

  try {
    const doador = await sheets.criar(req.body, 'pendente');
    reply.created(res, doador);
  } catch (err) {
    reply.error(res, err.message, err.status || 500);
  }
});

// ── POST /doadores ─────────────────────────────────────────────
// Criação pelo admin — status inicial: pendente
// (passa para 'ativo' somente após a primeira doação ser registrada)
router.post('/', async (req, res) => {
  const { nome, email, telefone } = req.body;

  if (!nome || !email || !telefone) {
    return reply.error(res, 'Campos obrigatórios: nome, email, telefone', 400);
  }

  // Garante que valorEstimado = 0 quando tipoDoacao === 'alimentos'
  if (req.body.tipoDoacao === 'alimentos') {
    req.body.valorEstimado = 0;
  }

  try {
    const doador = await sheets.criar(req.body, 'pendente');
    reply.created(res, doador);
  } catch (err) {
    reply.error(res, err.message, err.status || 500);
  }
});

// ── PUT /doadores/:id ──────────────────────────────────────────
router.put('/:id', async (req, res) => {
  try {
    const doador = await sheets.atualizar(req.params.id, req.body);
    reply.ok(res, doador);
  } catch (err) {
    reply.error(res, err.message, err.status || 500);
  }
});

// ── DELETE /doadores/:id ───────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    await sheets.remover(req.params.id);
    reply.ok(res, { mensagem: 'Doador removido com sucesso' });
  } catch (err) {
    reply.error(res, err.message, err.status || 500);
  }
});

module.exports = router;
