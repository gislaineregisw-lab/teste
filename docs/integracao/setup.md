# Guia de Integracao — Google Sheets + WhatsApp + Webhooks

## Visao Geral

Agora a configuracao fica organizada assim:

| Camada | Onde configurar | Chaves |
|--------|-----------------|--------|
| Frontend publico | Dokploy env ou `.env` local -> `app-config.js` | `BENZECAO_APPS_SCRIPT_URL` |
| Backend privado (Google Apps Script) | `Code.gs` com fallback + Script Properties opcionais | `SPREADSHEET_ID`, `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE`, `WEBHOOK_URL_1..3` |

**Regra nova:** nao editar mais `script.js` nem `cadastro.js` para trocar URL do Apps Script.

Tudo passa pelo **Google Apps Script** como middleware. Os webhooks extras tambem saem do browser e passam a ser disparados server-side pelo Apps Script.

---

## 1. Google Apps Script

### Setup inicial

1. Criar uma Google Sheet em https://sheets.google.com
2. Copiar o ID da planilha
3. Ir em https://script.google.com e criar um novo projeto
4. Apagar o `Code.gs` padrao e colar o conteudo de `docs/integracao/Code.gs`
5. O arquivo ja vem com os valores atuais embutidos como fallback
6. Se quiser sobrescrever sem editar o codigo, use **Project Settings** -> **Script Properties**

### Fallbacks atuais no `Code.gs`

Estas chaves ja estao preenchidas no arquivo:

| Chave | Valor atual |
|-------|-------------|
| `SPREADSHEET_ID` | `1uIbIscg3MFFLxLUlHyx2O6Rw2cBwZeQkuZlgvOS7UFg` |
| `EVOLUTION_API_URL` | `https://central-msg-evolution-api.0ati2z.easypanel.host` |
| `EVOLUTION_API_KEY` | configurada no arquivo |
| `EVOLUTION_INSTANCE` | `rafael whatsapp` |
| `CODE_EXPIRY_MINUTES` | `5` |
| `ACCESS_EXPIRY_MINUTES` | `30` |

### Script Properties para sobrescrever (opcional)

| Property | Exemplo |
|----------|---------|
| `SPREADSHEET_ID` | `1abcDEF...` |
| `EVOLUTION_API_URL` | `https://sua-evolution-api.com` |
| `EVOLUTION_API_KEY` | `SUA_API_KEY_GLOBAL` |
| `EVOLUTION_INSTANCE` | `nome_da_instancia` |

### Script Properties opcionais

| Property | Default | Uso |
|----------|---------|-----|
| `CODE_EXPIRY_MINUTES` | `5` | Expiracao do codigo WhatsApp |
| `ACCESS_EXPIRY_MINUTES` | `30` | Expiracao da sessao protegida |
| `WEBHOOK_URL_1` | vazio | Webhook extra 1 |
| `WEBHOOK_URL_2` | vazio | Webhook extra 2 |
| `WEBHOOK_URL_3` | vazio | Webhook extra 3 |

### Deploy do App da Web

1. **Implantar** -> **Nova implantacao** -> **App da Web**
2. Executar como: **Eu**
3. Quem tem acesso: **Qualquer pessoa**
4. Copiar a URL gerada `https://script.google.com/macros/s/.../exec`

### Primeira autorizacao

1. Selecionar `doGet` no dropdown
2. Clicar **Executar**
3. Aceitar as permissoes solicitadas

### Implantacao ativa

- App da Web: `https://script.google.com/macros/s/AKfycby_xHXaeO6xRVD0WkJzsgt-Yh0fGQuJx_Vk8hgKXSZgfyH7cNWLJrlTB28eHziXr0i_/exec`
- Biblioteca: `https://script.google.com/macros/library/d/1LfYG8Y_ZGRgWFcEo3zaQ-l12lcTkjcaS8Ci3kvvHxhyp-kNEVeIouWrT/1`

**Importante:** o site usa somente a URL da **App da Web**. A **Biblioteca** nao entra no frontend.

---

## 2. Frontend — Dokploy e ambiente local

### Dokploy

Em **Environment Settings**, definir:

```env
BENZECAO_APPS_SCRIPT_URL=https://script.google.com/macros/s/AKfycby_xHXaeO6xRVD0WkJzsgt-Yh0fGQuJx_Vk8hgKXSZgfyH7cNWLJrlTB28eHziXr0i_/exec
```

No start do container, o Docker gera `app-config.js` com essa URL.

### Localhost com `npx serve`

```bash
cp .env.example .env
./scripts/render-app-config.sh
npx serve .
```

Quando cada script roda:

- `scripts/render-app-config.sh`: voce roda manualmente no localhost para gerar ou atualizar o `app-config.js`
- `docker-entrypoint.d/40-generate-app-config.sh`: o Docker roda automaticamente quando o container sobe
- no Dokploy, esse script automatico roda em deploy, redeploy e restart do container

Se a URL do Apps Script mudar:

1. atualizar `BENZECAO_APPS_SCRIPT_URL` no `.env`
2. rodar `./scripts/render-app-config.sh` de novo

### Onde o frontend le a configuracao

- `index.html` carrega `app-config.js` antes de `script.js`
- `benzecao-registrar.html` carrega `app-config.js` antes de `cadastro.js`
- `script.js` e `cadastro.js` leem `window.BENZECAO_CONFIG.appsScriptUrl`

---

## 3. Abas criadas automaticamente na planilha

O Apps Script cria e usa estas abas:

### `Inscricoes`

Salva o cadastro final do usuario.

### `Codigos`

| Coluna | Conteudo |
|--------|----------|
| Timestamp | Quando o codigo foi gerado |
| Telefone | Numero formatado |
| Codigo | Codigo de 4 digitos |
| Status | `pendente` -> `verificado` |

### `Acessos`

| Coluna | Conteudo |
|--------|----------|
| Timestamp | Quando o token foi criado |
| Telefone | Numero validado |
| AccessToken | Token da sessao protegida |
| ExpiresAt | Expiracao |
| Status | `ativo`, `substituido`, `consumido`, `expirado` |

### `Usuarios`

Uma linha por telefone, usada para recorrencia e prefill.

---

## 4. WhatsApp — validacao via Evolution API

Fluxo:

1. usuario informa o telefone
2. Apps Script gera e salva o codigo em `Codigos`
3. Apps Script envia a mensagem via Evolution API
4. usuario digita a chave
5. `verifyCode` valida o codigo
6. Apps Script gera `accessToken` e salva em `Acessos`
7. o frontend redireciona para `benzecao-registrar.html`
8. `validateAccess` confirma a sessao protegida

Politica de falha:

- apos 3 falhas de envio, o usuario nao avanca
- codigo invalido nao entra
- link direto para `benzecao-registrar.html` sem token valido volta para a landing

---

## 5. Webhooks extras

Agora os webhooks sao configurados no **Apps Script**, nao mais no `cadastro.js`.

Configure se quiser:

```text
WEBHOOK_URL_1
WEBHOOK_URL_2
WEBHOOK_URL_3
```

Comportamento:

- os webhooks recebem o payload de `saveInscricao`
- o disparo e **server-side**
- falha de webhook nao bloqueia o salvamento na planilha
- `accessToken` nao e encaminhado aos webhooks

---

## 6. Atualizar deploys

### Quando o frontend mudar

1. `git add`
2. `git commit`
3. `git push origin main`
4. redeploy no Dokploy
5. purge de cache/CDN se necessario

### Quando o Apps Script mudar

1. colar o novo `Code.gs`
2. atualizar Script Properties se quiser sobrescrever os fallbacks
3. **Implantar** -> **Gerenciar implantacoes** -> editar implantacao
4. selecionar **Nova versao**
5. clicar **Implantar**

Se criar uma **nova implantacao** em vez de editar a atual, so a env `BENZECAO_APPS_SCRIPT_URL` precisa ser atualizada. Nao se edita mais `script.js` nem `cadastro.js`.

---

## 7. Troubleshooting

| Problema | Causa provavel | Solucao |
|----------|----------------|---------|
| WhatsApp nao envia codigo | `EVOLUTION_API_KEY` ou `EVOLUTION_API_URL` errados | Conferir Script Properties |
| Dados nao chegam na planilha | `SPREADSHEET_ID` errado | Conferir Script Properties |
| Frontend nao consegue falar com o Apps Script | `BENZECAO_APPS_SCRIPT_URL` errado | Conferir env do Dokploy ou `.env` local |
| `app-config.js` nao existe localmente | Script de render nao foi executado | Rodar `./scripts/render-app-config.sh` |
| Webhook nao dispara | `WEBHOOK_URL_*` ausente ou invalido | Conferir Script Properties e logs do Apps Script |
| URL do Apps Script mudou | Nova implantacao criada | Atualizar somente `BENZECAO_APPS_SCRIPT_URL` |
