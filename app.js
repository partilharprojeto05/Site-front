/**
 * app.js — Ponto de entrada do servidor
 * Configura Express, middlewares e rotas.
 */

require('dotenv').config();

const express  = require('express');
const cors     = require('cors');
const doadores = require('./routes/doadores');

const app  = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Rota de saúde
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Rotas da aplicação
app.use('/doadores', doadores);

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
