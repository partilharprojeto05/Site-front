/**
 * config/google.js — Autenticação Google via Service Account
 *
 * Lê as credenciais das variáveis de ambiente e retorna
 * um cliente autenticado para usar com googleapis.
 */

const { google } = require('googleapis');

const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];

function getAuthClient() {
  // Modo 1: JSON inline na variável de ambiente (recomendado para deploy)
  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    const credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
    return new google.auth.GoogleAuth({ credentials, scopes: SCOPES });
  }

  // Modo 2: arquivo local apontado por GOOGLE_APPLICATION_CREDENTIALS
  return new google.auth.GoogleAuth({
    keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    scopes: SCOPES,
  });
}

module.exports = {
  getAuthClient,
  SPREADSHEET_ID: process.env.SPREADSHEET_ID,
  SHEET_NAME: process.env.SHEET_NAME || 'Doadores',
};
