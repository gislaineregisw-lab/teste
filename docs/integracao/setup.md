# Guia de Integração — Google Sheets + WhatsApp + Webhooks

## Visão Geral

O site envia dados de cadastro para 3 destinos:

| Destino | Arquivo | Variável | Obrigatório? |
|---------|---------|----------|-------------|
| Google Sheets | `cadastro.js` | `GOOGLE_SHEETS_URL` | Sim |
| WhatsApp (código) | `script.js` | `APPS_SCRIPT_URL` | Sim |
| Webhooks extras | `cadastro.js` | `WEBHOOK_URLS[]` | Não |

Tudo passa pelo **Google Apps Script** como middleware (API keys ficam seguras no servidor Google, nunca no browser).

---

## 1. Google Sheets — Planilha de Inscrições

### Setup inicial

1. Criar uma **Google Sheet** nova em https://sheets.google.com
2. Copiar o **ID** da planilha (string na URL entre `/d/` e `/edit`)
3. Ir em https://script.google.com → **Novo projeto**
4. Apagar tudo do `Code.gs` e colar o conteúdo de `docs/integracao/Code.gs`
5. Configurar as 4 constantes no topo do script:

```javascript
var SPREADSHEET_ID = 'ID_DA_SUA_PLANILHA';
var EVOLUTION_API_URL = 'https://sua-evolution-api.com';
var EVOLUTION_API_KEY = 'SUA_API_KEY_GLOBAL';
var EVOLUTION_INSTANCE = 'nome_da_instancia';
```

6. **Implantar** → **Nova implantação** → **App da Web**
   - Executar como: **Eu**
   - Quem tem acesso: **Qualquer pessoa**
7. Copiar a URL gerada (`https://script.google.com/macros/s/.../exec`)

### Implantacao ativa

- App da Web: `https://script.google.com/macros/s/AKfycby_xHXaeO6xRVD0WkJzsgt-Yh0fGQuJx_Vk8hgKXSZgfyH7cNWLJrlTB28eHziXr0i_/exec`
- Biblioteca: `https://script.google.com/macros/library/d/1LfYG8Y_ZGRgWFcEo3zaQ-l12lcTkjcaS8Ci3kvvHxhyp-kNEVeIouWrT/1`

**IMPORTANTE:** o site (`script.js` e `cadastro.js`) usa somente a URL da **App da Web** (`.../exec`). A URL da **Biblioteca** serve apenas para referencia/importacao dentro do ecossistema do Google Apps Script e nao deve ser colada no frontend.

### Primeira execução (autorização)

Na primeira vez, o Apps Script pede permissão para acessar o Google Sheets:
1. Selecionar a função `doGet` no dropdown
2. Clicar **Executar**
3. Clicar **Revisar permissões** → escolher conta → **Avançado** → **Ir para (nome do projeto)** → **Permitir**

### Colar a URL no site

A URL do deploy deve ser colada em **dois arquivos**:

- `script.js` linha 2: `var APPS_SCRIPT_URL = 'URL_AQUI';`
- `cadastro.js` linha 2: `var GOOGLE_SHEETS_URL = 'URL_AQUI';`

**IMPORTANTE:** São a mesma URL nos dois arquivos. Se mudar em um, mude no outro.

### Abas criadas automaticamente

O Apps Script cria duas abas na planilha:

**Aba "Inscricoes"** (17 colunas):
| Coluna | Conteúdo |
|--------|----------|
| Timestamp | Data/hora do envio (cliente) |
| Nome | Nome completo |
| Email | Email |
| Telefone | WhatsApp com DDD |
| Categoria | Individual, Gestante, Bebê/Criança, Família, Grupo de Amigos |
| Formato | Presencial ou Online |
| Nome Bebe | Nome da criança (se categoria = Bebê/Criança) |
| Acompanhantes | Lista JSON de nome+telefone dos acompanhantes |
| Desafio Espiritual | Relato do usuário |
| Marketing Opt-In | Sim/Não |
| Cidade | Cidade e estado detectados via IP (ex: "Goiânia, Goiás") |
| Distancia Goiania (km) | Distância em km de Goiânia (-1 se falhou) |
| Longe de Goiania | Sim/Não (threshold: 250km) |
| Recorrencia | Número de visitas anteriores |
| User Agent | Navegador do usuário |
| Pagina Origem | URL da página |
| Recebido Em | Timestamp do servidor (auditoria) |

**Aba "Codigos"** (4 colunas):
| Coluna | Conteúdo |
|--------|----------|
| Timestamp | Quando o código foi gerado |
| Telefone | Número formatado (5562...) |
| Codigo | Código de 4 dígitos |
| Status | pendente → verificado |

> A aba "Codigos" serve como registro de leads: quem digitou o telefone mas não completou o cadastro aparece aqui sem correspondente em "Inscricoes".

---

## 2. WhatsApp — Validação via Evolution API

### Como funciona

1. Usuário digita telefone no modal → clica "Receber Chave de Acesso"
2. Apps Script gera código de 4 dígitos, salva na aba "Codigos"
3. Apps Script chama a Evolution API para enviar o código via WhatsApp
4. Usuário recebe o código, digita no site
5. Apps Script verifica: código bate + não expirou (5 min) + não foi usado
6. Se válido → redireciona para `benzecao-registrar.html`

### Política de falha (se WhatsApp falhar)

Após **3 tentativas falhadas** de envio, o sistema **bloqueia o avanço** e pede para o usuário conferir o número ou tentar novamente mais tarde. O cadastro só abre com código realmente válido.

### Dados necessários da Evolution API

| Campo | Onde encontrar |
|-------|---------------|
| URL base | URL da sua instância (sem `/manager/...`) |
| API Key | Dashboard da instância → clique no ícone do olho para revelar |
| Nome da instância | Nome no topo do dashboard (ex: "rafael whatsapp") |

### Atualizar o deploy após mudanças no Code.gs

1. Editar o código no Apps Script
2. **Implantar** → **Gerenciar implantações** → clicar no **lápis** (editar)
3. Em "Versão", selecionar **"Nova versão"**
4. Clicar **Implantar**

Se criar uma **nova implantação** ao invés de editar a existente, a URL muda e você precisa atualizar `script.js` e `cadastro.js`.

---

## 3. Webhooks — Integrações extras (opcional)

### Configuração

No arquivo `cadastro.js`, linhas 3-6:

```javascript
var WEBHOOK_URLS = [
    '', // Webhook 1 (Make, Zapier, n8n, etc.)
    '', // Webhook 2
    '', // Webhook 3
];
```

Cole a URL de cada webhook entre as aspas. Webhooks com URL vazia `''` são ignorados.

### O que é enviado

Cada webhook recebe um POST com JSON contendo todos os dados do formulário:

```json
{
  "action": "saveInscricao",
  "timestamp": "2026-03-21T03:00:00.000Z",
  "nome": "Maria da Silva",
  "email": "maria@email.com",
  "telefone": "(62) 98321-1122",
  "categoria": "Individual",
  "formato": "Presencial",
  "nomeBebe": "",
  "acompanhantes": "[]",
  "desafioEspiritual": "Texto do relato...",
  "marketingOptIn": true,
  "cidadeUsuario": "Goiânia, Goiás",
  "distanciaGoiania": 0.5,
  "isFarAway": false,
  "recorrencia": 0,
  "userAgent": "Mozilla/5.0...",
  "paginaOrigem": "https://mestragi.com/benzecao-registrar.html"
}
```

### Comportamento

- Envio é **fire-and-forget**: se um webhook falhar, os outros continuam
- Erros são logados no console do browser mas **não bloqueiam** a tela de sucesso
- O Google Sheets é independente dos webhooks (usa `GOOGLE_SHEETS_URL`)

---

## 4. Limites e Quotas

| Recurso | Limite (conta gratuita Google) |
|---------|-------------------------------|
| Execuções Apps Script/dia | 20.000 (~6.600 cadastros/dia) |
| Tempo por execução | 30 segundos |
| Células na planilha | 10 milhões (~588.000 cadastros) |
| Código WhatsApp expira em | 5 minutos (configurável: `CODE_EXPIRY_MINUTES`) |

---

## 5. Troubleshooting

| Problema | Causa | Solução |
|----------|-------|---------|
| WhatsApp não envia código | API key errada (401) | Verificar `EVOLUTION_API_KEY` no Code.gs |
| WhatsApp não envia código | Número inválido (400) | Verificar formato do telefone |
| Dados não chegam na planilha | URL errada | Conferir `GOOGLE_SHEETS_URL` no cadastro.js |
| Dados não chegam na planilha | Aba com formato antigo | Deletar aba "Inscricoes" e deixar o script recriar |
| "Permission denied" no Apps Script | Script não autorizado | Rodar `doGet` e aceitar permissões |
| URL do Apps Script mudou | Nova implantação criada | Atualizar URL em `script.js` E `cadastro.js` |
| Envio bloqueou após 3 falhas | Evolution API fora do ar ou URL inválida | Verificar status da instância, URL e logs do Apps Script |
