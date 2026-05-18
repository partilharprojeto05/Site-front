/**
 * ============================================================
 * GRUPO PARTILHAR — Google Apps Script (Backend)
 *
 * Publicar como Web App:
 *   Executar como: Eu (sua conta Google)
 *   Acesso:        Qualquer pessoa
 *
 * Uma única URL atende GET e POST do frontend.
 * ============================================================
 */

// ── Configuração ──────────────────────────────────────────────
var SHEET_NAME    = 'Doadores';
var HEADER_ROW    = 1;       // linha reservada ao cabeçalho
var DATA_START    = 2;       // dados começam na linha 2
var COLUMNS = {
  id:             0,  // A
  nome:           1,  // B
  email:          2,  // C
  telefone:       3,  // D
  tipoDoacao:     4,  // E
  freqDoacao:     5,  // F
  compromisso:    6,  // G
  valorEstimado:  7,  // H
  status:         8,  // I
  dataCadastro:   9,  // J
  dataProximaDoa: 10, // K
  totalDoado:     11, // L
  mensagem:       12  // M
};
var TOTAL_COLS = 13;  // A até M

// ── CORS helpers ──────────────────────────────────────────────
function _cors(output) {
  return output
    .setMimeType(ContentService.MimeType.JSON)
    .setHeaders({
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
}

function _json(obj) {
  return _cors(ContentService.createTextOutput(JSON.stringify(obj)));
}

// ── Entry points ──────────────────────────────────────────────

/**
 * GET  → lista todos os doadores
 * Também responde OPTIONS (preflight do browser).
 */
function doGet(e) {
  try {
    var donors = _getAllDonors();
    return _json({ success: true, data: donors });
  } catch (err) {
    return _json({ success: false, error: err.message });
  }
}

/**
 * POST → roteamento por e.parameter.action ou body.action
 *
 * body: {
 *   action: 'CREATE_DONOR' | 'UPDATE_DONOR' | 'DELETE_DONOR' | 'PUBLIC_REGISTER',
 *   ...campos
 * }
 */
function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var action = body.action;

    if (action === 'CREATE_DONOR') {
      var created = _createDonor(body.data);
      return _json({ success: true, data: created });
    }

    if (action === 'UPDATE_DONOR') {
      var updated = _updateDonor(body.id, body.data);
      return _json({ success: true, data: updated });
    }

    if (action === 'DELETE_DONOR') {
      _deleteDonor(body.id);
      return _json({ success: true });
    }

    if (action === 'PUBLIC_REGISTER') {
      var registered = _publicRegister(body.data);
      return _json({ success: true, data: registered });
    }

    return _json({ success: false, error: 'Ação desconhecida: ' + action });
  } catch (err) {
    return _json({ success: false, error: err.message });
  }
}

// ── Sheet helpers ─────────────────────────────────────────────

function _getSheet() {
  var ss    = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('Aba "' + SHEET_NAME + '" não encontrada na planilha.');
  return sheet;
}

/** Converte linha de array (A…M) para objeto JS. */
function _rowToObject(row) {
  return {
    id:             String(row[COLUMNS.id]             || ''),
    nome:           String(row[COLUMNS.nome]           || ''),
    email:          String(row[COLUMNS.email]          || ''),
    telefone:       String(row[COLUMNS.telefone]       || ''),
    tipoDoacao:     String(row[COLUMNS.tipoDoacao]     || 'dinheiro'),
    freqDoacao:     String(row[COLUMNS.freqDoacao]     || 'mensal'),
    compromisso:    String(row[COLUMNS.compromisso]    || ''),
    valorEstimado:  Number(row[COLUMNS.valorEstimado]  || 0),
    status:         String(row[COLUMNS.status]         || 'pendente'),
    dataCadastro:   String(row[COLUMNS.dataCadastro]   || ''),
    dataProximaDoa: String(row[COLUMNS.dataProximaDoa] || ''),
    totalDoado:     Number(row[COLUMNS.totalDoado]     || 0),
    mensagem:       String(row[COLUMNS.mensagem]       || '')
  };
}

/** Converte objeto JS para array de células (A…M). */
function _objectToRow(donor) {
  var row = new Array(TOTAL_COLS).fill('');
  row[COLUMNS.id]             = donor.id             || '';
  row[COLUMNS.nome]           = donor.nome           || '';
  row[COLUMNS.email]          = donor.email          || '';
  row[COLUMNS.telefone]       = donor.telefone       || '';
  row[COLUMNS.tipoDoacao]     = donor.tipoDoacao     || 'dinheiro';
  row[COLUMNS.freqDoacao]     = donor.freqDoacao     || 'mensal';
  row[COLUMNS.compromisso]    = donor.compromisso    || '';
  row[COLUMNS.valorEstimado]  = donor.valorEstimado  || 0;
  row[COLUMNS.status]         = donor.status         || 'pendente';
  row[COLUMNS.dataCadastro]   = donor.dataCadastro   || '';
  row[COLUMNS.dataProximaDoa] = donor.dataProximaDoa || '';
  row[COLUMNS.totalDoado]     = donor.totalDoado     || 0;
  row[COLUMNS.mensagem]       = donor.mensagem       || '';
  return row;
}

/** Gera UUID v4 simples. */
function _generateId() {
  return Utilities.getUuid();
}

/** Retorna a linha física (1-indexed) do doador com o dado id. -1 se não encontrar. */
function _findRowById(sheet, id) {
  var lastRow = sheet.getLastRow();
  if (lastRow < DATA_START) return -1;
  var ids = sheet.getRange(DATA_START, COLUMNS.id + 1, lastRow - DATA_START + 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) return DATA_START + i;
  }
  return -1;
}

// ── CRUD operations ───────────────────────────────────────────

function _getAllDonors() {
  var sheet   = _getSheet();
  var lastRow = sheet.getLastRow();
  if (lastRow < DATA_START) return [];

  var range = sheet.getRange(DATA_START, 1, lastRow - DATA_START + 1, TOTAL_COLS);
  var rows  = range.getValues();
  return rows
    .filter(function(row) { return row[COLUMNS.id] !== ''; })
    .map(_rowToObject);
}

function _createDonor(data) {
  var sheet = _getSheet();
  var now   = new Date().toISOString();
  var nextDoa = data.freqDoacao === 'mensal'
    ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
    : '';

  var donor = {
    id:             _generateId(),
    nome:           data.nome           || '',
    email:          data.email          || '',
    telefone:       data.telefone       || '',
    tipoDoacao:     data.tipoDoacao     || 'dinheiro',
    freqDoacao:     data.freqDoacao     || 'mensal',
    compromisso:    data.compromisso    || '',
    valorEstimado:  data.valorEstimado  || 0,
    status:         'ativo',
    dataCadastro:   now,
    dataProximaDoa: nextDoa,
    totalDoado:     0,
    mensagem:       data.mensagem       || ''
  };

  sheet.appendRow(_objectToRow(donor));
  return donor;
}

function _updateDonor(id, data) {
  var sheet  = _getSheet();
  var rowNum = _findRowById(sheet, id);
  if (rowNum === -1) throw new Error('Doador não encontrado: ' + id);

  var existing = _rowToObject(sheet.getRange(rowNum, 1, 1, TOTAL_COLS).getValues()[0]);
  var updated  = Object.assign({}, existing, data, { id: id });
  sheet.getRange(rowNum, 1, 1, TOTAL_COLS).setValues([_objectToRow(updated)]);
  return updated;
}

function _deleteDonor(id) {
  var sheet  = _getSheet();
  var rowNum = _findRowById(sheet, id);
  if (rowNum === -1) throw new Error('Doador não encontrado: ' + id);
  sheet.deleteRow(rowNum);
}

function _publicRegister(data) {
  // Inscrição pública: status inicial = pendente
  return _createDonor(Object.assign({}, data, { status: 'pendente' }));
}
