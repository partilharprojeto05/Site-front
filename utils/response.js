/**
 * utils/response.js — Helpers de resposta HTTP
 * Funções pequenas e reutilizáveis para padronizar as respostas.
 */

function ok(res, data, status = 200) {
  return res.status(status).json({ success: true, data });
}

function created(res, data) {
  return ok(res, data, 201);
}

function error(res, message, status = 500) {
  return res.status(status).json({ success: false, error: message });
}

module.exports = { ok, created, error };
