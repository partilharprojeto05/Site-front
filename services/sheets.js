/**
 * services/sheets.js — Integração com Google Sheets
 *
 * Toda comunicação com a API do Google Sheets fica aqui.
 * Expõe funções simples de CRUD para as rotas usarem.
 *
 * Estrutura da planilha (aba "Doadores"):
 *   Linha 1: cabeçalho
 *   A: id | B: nome | C: email | D: telefone
 *   E: tipoDoacao | F: freqDoacao | G: compromisso
 *   H: valorEstimado | I: status | J: dataCadastro
 *   K: dataProximaDoa | L: totalDoado | M: mensagem
 */

const { google } = require('googleapis');
const { v4: uuid } = require('uuid');
const { getAuthClient, SPREADSHEET_ID, SHEET_NAME } = require('../config/google');

// Intervalo de dados (ignora linha 1 = cabeçalho)
const RANGE = `${SHEET_NAME}!A2:M`;

// ── Helpers internos ───────────────────────────────────────────

async function getSheetsClient() {
  const auth = await getAuthClient().getClient();
  return google.sheets({ version: 'v4', auth });
}

function rowToObj(row) {
  return {
    id: row[0] || '',
    nome: row[1] || '',
    email: row[2] || '',
    telefone: row[3] || '',
    tipoDoacao: row[4] || 'dinheiro',
    freqDoacao: row[5] || 'mensal',
    compromisso: row[6] || '',
    valorEstimado: Number(row[7] || 0),
    status: row[8] || 'pendente',
    dataCadastro: row[9] || '',
    dataProximaDoa: row[10] || '',
    totalDoado: Number(row[11] || 0),
    mensagem: row[12] || '',
  };
}

function objToRow(d) {
  return [
    d.id, d.nome, d.email, d.telefone,
    d.tipoDoacao, d.freqDoacao, d.compromisso,
    d.valorEstimado, d.status, d.dataCadastro,
    d.dataProximaDoa, d.totalDoado, d.mensagem,
  ];
}

async function fetchRows(sheets) {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: RANGE,
  });
  return res.data.values || [];
}

// ── CRUD ───────────────────────────────────────────────────────

async function listar() {
  const sheets = await getSheetsClient();
  const rows = await fetchRows(sheets);
  return rows.filter(r => r[0]).map(rowToObj);
}

async function criar(data, status = 'ativo') {
  const sheets = await getSheetsClient();
  const now = new Date().toISOString();

  const doador = {
    id: uuid(),
    nome: data.nome || '',
    email: data.email || '',
    telefone: data.telefone || '',
    tipoDoacao: data.tipoDoacao || 'dinheiro',
    freqDoacao: data.freqDoacao || 'mensal',
    compromisso: data.compromisso || '',
    valorEstimado: Number(data.valorEstimado) || 0,
    status,
    dataCadastro: now,
    dataProximaDoa: data.freqDoacao === 'mensal'
      ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      : '',
    totalDoado: 0,
    mensagem: data.mensagem || '',
  };

  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET_NAME}!A:M`,
    valueInputOption: 'RAW',
    requestBody: { values: [objToRow(doador)] },
  });

  return doador;
}

async function atualizar(id, data) {
  const sheets = await getSheetsClient();
  const rows = await fetchRows(sheets);

  const idx = rows.findIndex(r => r[0] === id);
  if (idx === -1) {
    const err = new Error('Doador não encontrado');
    err.status = 404;
    throw err;
  }

  const atual = rowToObj(rows[idx]);
  const novo = { ...atual, ...data, id };
  const linha = idx + 2; // +1 cabeçalho, +1 base-1

  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET_NAME}!A${linha}:M${linha}`,
    valueInputOption: 'RAW',
    requestBody: { values: [objToRow(novo)] },
  });

  return novo;
}

async function remover(id) {
  const sheets = await getSheetsClient();
  const rows = await fetchRows(sheets);

  const idx = rows.findIndex(r => r[0] === id);
  if (idx === -1) {
    const err = new Error('Doador não encontrado');
    err.status = 404;
    throw err;
  }

  // Obtém o sheetId numérico da aba para deletar a linha
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
  const aba = meta.data.sheets.find(s => s.properties.title === SHEET_NAME);
  if (!aba) throw new Error(`Aba "${SHEET_NAME}" não encontrada`);

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: {
      requests: [{
        deleteDimension: {
          range: {
            sheetId: aba.properties.sheetId,
            dimension: 'ROWS',
            startIndex: idx + 1, // +1 pelo cabeçalho (0-indexed)
            endIndex: idx + 2,
          },
        },
      }],
    },
  });
}

module.exports = { listar, criar, atualizar, remover };
