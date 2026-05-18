# Grupo Partilhar — Backend

API REST Node.js/Express que serve de intermediário entre o frontend e o Google Sheets.  
O frontend **nunca** acessa o Google Sheets diretamente.

---

## Arquitetura

```
Frontend (HTML/JS)
       ↓
 API REST (Express — porta 3001)
       ↓
 Google Sheets API (via Service Account)
```

### Estrutura de pastas

```
backend/
├── config/
│   └── google.js              ← autenticação Google (Service Account)
├── routes/
│   └── doadores.js            ← endpoints REST + validação de input
├── services/
│   └── sheets.js              ← ÚNICA camada que toca o Google Sheets
├── utils/
│   └── response.js            ← helpers de resposta HTTP padronizada
├── apps-script/
│   └── Code.gs                ← Apps Script alternativo (referência)
├── app.js                     ← entry point do servidor
├── .env                       ← variáveis de ambiente (não subir ao git)
├── .env.example               ← template de variáveis de ambiente
├── .gitignore
└── README.md
```

---

## Endpoints REST

| Método   | Rota                 | Descrição                                    |
|----------|----------------------|----------------------------------------------|
| `GET`    | `/health`            | Verifica se o servidor está no ar            |
| `GET`    | `/doadores`          | Lista todos os doadores                      |
| `POST`   | `/doadores`          | Cria doador (admin — status: ativo)          |
| `POST`   | `/doadores/publico`  | Inscrição pública (status: pendente)         |
| `PUT`    | `/doadores/:id`      | Atualiza doador existente                    |
| `DELETE` | `/doadores/:id`      | Remove doador da planilha                    |

---

## Setup — Passo a Passo

### 1. Clonar e instalar dependências

```bash
cd backend
npm install
```

---

### 2. Configurar o Google Service Account

#### 2.1 Criar o projeto no Google Cloud

1. Acesse [console.cloud.google.com](https://console.cloud.google.com)
2. Clique em **"Novo Projeto"** e dê um nome (ex: `partilhar-api`)
3. Selecione o projeto criado

#### 2.2 Ativar a API do Google Sheets

1. No menu lateral, vá em **"APIs e serviços" → "Biblioteca"**
2. Pesquise por **"Google Sheets API"**
3. Clique em **"Ativar"**

#### 2.3 Criar a Service Account

1. Vá em **"APIs e serviços" → "Credenciais"**
2. Clique em **"+ Criar credenciais" → "Conta de serviço"**
3. Preencha:
   - Nome: `partilhar-sheets`
   - Descrição: `Acesso ao Google Sheets do Partilhar`
4. Clique em **"Criar e continuar"**
5. Na etapa de permissões, pode deixar em branco → **"Concluir"**

#### 2.4 Baixar o arquivo de credenciais JSON

1. Na lista de Service Accounts, clique na conta criada
2. Vá na aba **"Chaves"**
3. Clique em **"Adicionar chave" → "Criar nova chave"**
4. Selecione **JSON** → **"Criar"**
5. O arquivo será baixado automaticamente (ex: `partilhar-cr-XXXX.json`)
6. **Mova** esse arquivo para a pasta `backend/` com o nome `credentials.json`  
   (ela está no `.gitignore` — nunca suba para o git)

---

### 3. Compartilhar a planilha com a Service Account

1. Abra sua planilha no Google Sheets
2. Clique em **"Compartilhar"** (botão verde no canto superior direito)
3. No campo de e-mail, cole o e-mail da Service Account  
   (encontrado dentro do `credentials.json`, campo `"client_email"`)  
   Ex: `partilhar-sheets@partilhar-api.iam.gserviceaccount.com`
4. Defina permissão como **"Editor"**
5. Clique em **"Enviar"**

---

### 4. Configurar a planilha

A aba **"Doadores"** deve existir na planilha com o seguinte cabeçalho na linha 1:

| A  | B    | C     | D        | E          | F          | G           | H             | I      | J            | K              | L          | M        |
|----|------|-------|----------|------------|------------|-------------|---------------|--------|--------------|----------------|------------|----------|
| id | nome | email | telefone | tipoDoacao | freqDoacao | compromisso | valorEstimado | status | dataCadastro | dataProximaDoa | totalDoado | mensagem |

> A linha 1 é o cabeçalho — os dados começam na linha 2.

---

### 5. Configurar variáveis de ambiente

```bash
cp .env.example .env
```

Edite o arquivo `.env`:

```env
PORT=3001
NODE_ENV=development
CORS_ORIGIN=*

# ID da planilha (da URL do Google Sheets)
SPREADSHEET_ID=SEU_SPREADSHEET_ID_AQUI

# Nome da aba
SHEET_NAME=Doadores

# Caminho para o arquivo de credenciais (desenvolvimento)
GOOGLE_APPLICATION_CREDENTIALS=./credentials.json
```

**Onde encontrar o SPREADSHEET_ID:**  
Na URL da planilha:  
`https://docs.google.com/spreadsheets/d/**SEU_ID_AQUI**/edit`

---

### 6. Rodar o servidor

```bash
# Desenvolvimento (reinicia automaticamente ao salvar)
npm run dev

# Produção
npm start
```

O servidor estará disponível em: `http://localhost:3001`

**Teste rápido:**
```bash
curl http://localhost:3001/health
# → {"status":"ok","timestamp":"2026-05-15T..."}

curl http://localhost:3001/doadores
# → {"success":true,"data":[...]}
```

---

## Exemplos de Requisições

### Criar doador (admin)
```bash
curl -X POST http://localhost:3001/doadores \
  -H "Content-Type: application/json" \
  -d '{
    "nome": "Maria Silva",
    "email": "maria@exemplo.com",
    "telefone": "(11) 99999-0000",
    "tipoDoacao": "dinheiro",
    "freqDoacao": "mensal",
    "valorEstimado": 50,
    "compromisso": "6 meses"
  }'
```

### Inscrição pública
```bash
curl -X POST http://localhost:3001/doadores/publico \
  -H "Content-Type: application/json" \
  -d '{
    "nome": "João Santos",
    "email": "joao@exemplo.com",
    "telefone": "(21) 98888-1111",
    "tipoDoacao": "alimentos",
    "compromisso": "3 meses",
    "mensagem": "Quero ajudar!"
  }'
```

### Atualizar doador
```bash
curl -X PUT http://localhost:3001/doadores/UUID-DO-DOADOR \
  -H "Content-Type: application/json" \
  -d '{"status": "ativo", "valorEstimado": 100}'
```

### Remover doador
```bash
curl -X DELETE http://localhost:3001/doadores/UUID-DO-DOADOR
```

---

## Configurar o Frontend

O frontend já está configurado para usar o backend real (`USE_MOCK = false`).  
Basta garantir que o backend esteja rodando antes de abrir o dashboard.

### Arquivos relevantes

**`frontend/dashboard/assets/js/api/api.js`**  
Centraliza todas as chamadas REST. A constante `API_BASE_URL` aponta para `http://localhost:3001` por padrão.

**`frontend/dashboard/assets/js/api-bridge.js`**  
Importa `api.js` (ES module) e expõe `window.PartilharAPI` para o restante do dashboard.

**`frontend/public/js/main.js`**  
Página pública de inscrição. Envia os dados diretamente para `POST /doadores/publico`.

---

## Deploy (Futuro)

O backend pode ser deployado em qualquer plataforma Node.js:

- **Railway** — gratuito, zero config
- **Render** — gratuito com sleep após inatividade
- **Fly.io** — gratuito, mais controle
- **VPS (DigitalOcean/Hetzner)** — maior controle, custo baixo

Para deploy, use a variável `GOOGLE_SERVICE_ACCOUNT_JSON` (credenciais em linha)  
em vez de `GOOGLE_APPLICATION_CREDENTIALS` (arquivo físico):

```env
GOOGLE_SERVICE_ACCOUNT_JSON={"type":"service_account","project_id":"..."}
```

---

## Segurança

- Credenciais nunca ficam no frontend
- Service Account tem acesso apenas à planilha compartilhada
- CORS configurável por variável de ambiente (`CORS_ORIGIN`)
- Erros de servidor não expõem stack trace em produção (`NODE_ENV=production`)
- Arquivo de credenciais protegido pelo `.gitignore`

---

## Migração futura para PostgreSQL

Para migrar de Google Sheets para um banco relacional:
1. Crie um novo service (ex: `services/postgresService.js`)
2. Implemente as mesmas funções: `listar`, `criar`, `atualizar`, `remover`
3. Troque o import em `routes/doadores.js`

As rotas não precisam mudar.
# Site-front
# Site-front
# Site-front
# Site-front
# Site-front
