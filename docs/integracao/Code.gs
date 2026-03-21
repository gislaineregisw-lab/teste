/**
 * Benzecao Sagrada do Cantua — Google Apps Script
 *
 * Deploy como Web App:
 *   Execute as: "Me"
 *   Who has access: "Anyone"
 *
 * Implantacao ativa:
 *   Web App: https://script.google.com/macros/s/AKfycby_xHXaeO6xRVD0WkJzsgt-Yh0fGQuJx_Vk8hgKXSZgfyH7cNWLJrlTB28eHziXr0i_/exec
 *   Biblioteca: https://script.google.com/macros/library/d/1LfYG8Y_ZGRgWFcEo3zaQ-l12lcTkjcaS8Ci3kvvHxhyp-kNEVeIouWrT/1
 *
 * Acoes (roteadas pelo campo "action" no payload):
 *   sendCode      — Gera codigo, salva na aba Codigos, envia via Evolution API
 *   verifyCode    — Verifica codigo digitado vs aba Codigos (match + expiracao 5 min) e libera token temporario
 *   validateAccess — Confere se o token de acesso da sessao ainda esta ativo
 *   saveInscricao — Salva dados completos do cadastro na aba Inscricoes + atualiza aba Usuarios
 *   checkRecurrence — Busca telefone na aba Usuarios e retorna visitas/nome/email
 */

// ===== CONFIGURACAO BASE =====
// MODO MAIS SIMPLES:
// - Se voce colar este arquivo no Google Apps Script e publicar, ele JA usa os valores abaixo.
// - Voce NAO precisa preencher Script Properties para o fluxo basico funcionar.
//
// QUANDO usar Script Properties:
// - Se quiser trocar planilha, Evolution API, instancia ou tempos sem editar o arquivo.
// - Se quiser adicionar WEBHOOK_URL_1, WEBHOOK_URL_2 e WEBHOOK_URL_3.
//
// PRIORIDADE:
// - Script Properties, quando existirem, sobrescrevem os valores abaixo.
var DEFAULT_CONFIG = {
  SPREADSHEET_ID: '1uIbIscg3MFFLxLUlHyx2O6Rw2cBwZeQkuZlgvOS7UFg',
  EVOLUTION_API_URL: 'https://central-msg-evolution-api.0ati2z.easypanel.host',
  EVOLUTION_API_KEY: 'D7A3E1CC04F1-4BC0-8F8A-88F7769A5B32',
  EVOLUTION_INSTANCE: 'rafael whatsapp',
  CODE_EXPIRY_MINUTES: 5,
  ACCESS_EXPIRY_MINUTES: 30
};

// Script Properties opcionais:
// - SPREADSHEET_ID
// - EVOLUTION_API_URL
// - EVOLUTION_API_KEY
// - EVOLUTION_INSTANCE
// - CODE_EXPIRY_MINUTES
// - ACCESS_EXPIRY_MINUTES
// - WEBHOOK_URL_1
// - WEBHOOK_URL_2
// - WEBHOOK_URL_3
// ============================

var CONFIG_CACHE = null;

// ---------- HELPERS ----------

function getRequiredScriptProperty(props, name, fallback) {
  var value = String(props.getProperty(name) || '').trim();
  var fallbackValue = String(fallback || '').trim();

  if (value) {
    return value;
  }

  if (fallbackValue) {
    return fallbackValue;
  }

  if (!value) {
    throw new Error('Script property obrigatoria ausente: ' + name);
  }
}

function getOptionalScriptProperty(props, name, fallback) {
  var value = String(props.getProperty(name) || '').trim();
  return value || fallback;
}

function getOptionalScriptInt(props, name, fallback) {
  var parsed = parseInt(String(props.getProperty(name) || '').trim(), 10);
  return isNaN(parsed) ? fallback : parsed;
}

function stripTrailingSlash(url) {
  return String(url || '').replace(/\/+$/, '');
}

function getConfiguredWebhookUrls(props) {
  var urls = [];

  for (var i = 1; i <= 3; i++) {
    var url = String(props.getProperty('WEBHOOK_URL_' + i) || '').trim();
    if (url) {
      urls.push(url);
    }
  }

  return urls;
}

function getConfig() {
  if (CONFIG_CACHE) return CONFIG_CACHE;

  var props = PropertiesService.getScriptProperties();
  CONFIG_CACHE = {
    spreadsheetId: getRequiredScriptProperty(props, 'SPREADSHEET_ID', DEFAULT_CONFIG.SPREADSHEET_ID),
    evolutionApiUrl: stripTrailingSlash(getRequiredScriptProperty(props, 'EVOLUTION_API_URL', DEFAULT_CONFIG.EVOLUTION_API_URL)),
    evolutionApiKey: getRequiredScriptProperty(props, 'EVOLUTION_API_KEY', DEFAULT_CONFIG.EVOLUTION_API_KEY),
    evolutionInstance: getRequiredScriptProperty(props, 'EVOLUTION_INSTANCE', DEFAULT_CONFIG.EVOLUTION_INSTANCE),
    codeExpiryMinutes: getOptionalScriptInt(props, 'CODE_EXPIRY_MINUTES', DEFAULT_CONFIG.CODE_EXPIRY_MINUTES),
    accessExpiryMinutes: getOptionalScriptInt(props, 'ACCESS_EXPIRY_MINUTES', DEFAULT_CONFIG.ACCESS_EXPIRY_MINUTES),
    webhookUrls: getConfiguredWebhookUrls(props)
  };

  return CONFIG_CACHE;
}

function getOrCreateSheet(name, headers) {
  var ss = SpreadsheetApp.openById(getConfig().spreadsheetId);
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sheet;
}

function cleanPhone(raw) {
  var digits = raw.replace(/\D/g, '');
  if (digits.length <= 11) digits = '55' + digits;
  return digits;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function forwardPayloadToConfiguredWebhooks(payload) {
  var config = getConfig();
  if (!config.webhookUrls.length) return;

  var webhookPayload = {};
  for (var key in payload) {
    if (payload.hasOwnProperty(key) && key !== 'accessToken') {
      webhookPayload[key] = payload[key];
    }
  }

  for (var i = 0; i < config.webhookUrls.length; i++) {
    try {
      var response = UrlFetchApp.fetch(config.webhookUrls[i], {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify(webhookPayload),
        muteHttpExceptions: true
      });

      if (response.getResponseCode() >= 400) {
        Logger.log('Webhook erro: ' + config.webhookUrls[i] + ' | HTTP ' + response.getResponseCode() + ' | ' + response.getContentText());
      }
    } catch (err) {
      Logger.log('Webhook exception: ' + config.webhookUrls[i] + ' | ' + err);
    }
  }
}

function getAccessSheet() {
  return getOrCreateSheet('Acessos', [
    'Timestamp', 'Telefone', 'AccessToken', 'ExpiresAt', 'Status'
  ]);
}

function generateAccessToken() {
  return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
}

function findAccessRecord(phone, accessToken) {
  var sheet = getAccessSheet();
  var rows = sheet.getDataRange().getValues();

  for (var i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][1]) === phone && String(rows[i][2]) === accessToken) {
      return {
        sheet: sheet,
        row: rows[i],
        rowIndex: i + 1
      };
    }
  }

  return null;
}

function revokeActiveAccessesForPhone(phone) {
  var sheet = getAccessSheet();
  var rows = sheet.getDataRange().getValues();

  for (var i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][1]) === phone && String(rows[i][4]) === 'ativo') {
      sheet.getRange(i + 1, 5).setValue('substituido');
    }
  }
}

function consumeAccessIfActive(phone, accessToken) {
  if (!phone || !accessToken) return;

  var record = findAccessRecord(phone, accessToken);
  if (!record) return;

  if (String(record.row[4]) === 'ativo') {
    record.sheet.getRange(record.rowIndex, 5).setValue('consumido');
  }
}

// ---------- ACTIONS ----------

function handleSendCode(data) {
  var config = getConfig();
  var phone = cleanPhone(data.telefone || '');
  var code = String(Math.floor(1000 + Math.random() * 9000));
  var now = new Date().toISOString();

  // Salvar na aba Codigos
  var sheet = getOrCreateSheet('Codigos', [
    'Timestamp', 'Telefone', 'Codigo', 'Status'
  ]);
  sheet.appendRow([now, phone, code, 'pendente']);

  // Enviar via Evolution API
  var url = config.evolutionApiUrl + '/message/sendText/' + encodeURIComponent(config.evolutionInstance);
  var message = '\u{1F64F} Benzecao Sagrada do Cantua\n\nSeu codigo de acesso: *' + code + '*\n\nDigite este codigo no site para garantir sua vaga.';

  try {
    var response = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: { 'apikey': config.evolutionApiKey },
      payload: JSON.stringify({
        number: phone,
        text: message
      }),
      muteHttpExceptions: true
    });

    var status = response.getResponseCode();
    if (status >= 200 && status < 300) {
      return jsonResponse({ status: 'sent' });
    } else {
      Logger.log('Evolution API erro: ' + status + ' - ' + response.getContentText());
      return jsonResponse({ status: 'error', message: 'Falha ao enviar WhatsApp (HTTP ' + status + ')' });
    }
  } catch (err) {
    Logger.log('Evolution API exception: ' + err);
    return jsonResponse({ status: 'error', message: 'Erro de conexao com Evolution API' });
  }
}

function handleVerifyCode(data) {
  var config = getConfig();
  var phone = cleanPhone(data.telefone || '');
  var userCode = String(data.code || '').trim();

  var sheet = getOrCreateSheet('Codigos', [
    'Timestamp', 'Telefone', 'Codigo', 'Status'
  ]);

  var rows = sheet.getDataRange().getValues();
  var latestMatch = null;
  var latestRow = -1;

  // Busca o registro mais recente para este telefone
  for (var i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][1]) === phone) {
      latestMatch = rows[i];
      latestRow = i + 1; // 1-indexed para sheet
      break;
    }
  }

  if (!latestMatch) {
    return jsonResponse({ status: 'ok', valid: false, reason: 'Nenhum codigo encontrado para este telefone' });
  }

  // Verificar se codigo ja foi usado
  if (String(latestMatch[3]) === 'verificado') {
    return jsonResponse({ status: 'ok', valid: false, reason: 'Codigo ja utilizado' });
  }

  // Verificar expiracao
  var codeTimestamp = new Date(latestMatch[0]);
  var now = new Date();
  var diffMinutes = (now - codeTimestamp) / (1000 * 60);

  if (diffMinutes > config.codeExpiryMinutes) {
    return jsonResponse({ status: 'ok', valid: false, reason: 'Codigo expirado' });
  }

  // Verificar match
  if (String(latestMatch[2]) === userCode) {
    sheet.getRange(latestRow, 4).setValue('verificado');
    revokeActiveAccessesForPhone(phone);

    var accessToken = generateAccessToken();
    var accessExpiresAt = new Date(Date.now() + config.accessExpiryMinutes * 60 * 1000).toISOString();
    var accessSheet = getAccessSheet();
    accessSheet.appendRow([new Date().toISOString(), phone, accessToken, accessExpiresAt, 'ativo']);
    SpreadsheetApp.flush();

    return jsonResponse({
      status: 'ok',
      valid: true,
      accessToken: accessToken,
      accessExpiresAt: accessExpiresAt,
      telefoneNormalizado: phone
    });
  }

  return jsonResponse({ status: 'ok', valid: false, reason: 'Codigo incorreto' });
}

function handleValidateAccess(data) {
  var phone = cleanPhone(data.telefone || '');
  var accessToken = String(data.accessToken || '').trim();

  if (!phone || !accessToken) {
    return jsonResponse({ status: 'ok', authorized: false, reason: 'Acesso ausente' });
  }

  var record = findAccessRecord(phone, accessToken);
  if (!record) {
    Logger.log('validateAccess: acesso nao encontrado | telefone=' + phone + ' | token=' + accessToken);
    return jsonResponse({ status: 'ok', authorized: false, reason: 'Acesso nao encontrado' });
  }

  var status = String(record.row[4] || '');
  if (status !== 'ativo') {
    Logger.log('validateAccess: acesso indisponivel | telefone=' + phone + ' | token=' + accessToken + ' | status=' + status);
    return jsonResponse({ status: 'ok', authorized: false, reason: 'Acesso indisponivel' });
  }

  var expiresAt = new Date(record.row[3]);
  if (!expiresAt.getTime()) {
    return jsonResponse({ status: 'ok', authorized: false, reason: 'Acesso invalido' });
  }

  if (new Date() > expiresAt) {
    record.sheet.getRange(record.rowIndex, 5).setValue('expirado');
    SpreadsheetApp.flush();
    Logger.log('validateAccess: acesso expirado | telefone=' + phone + ' | token=' + accessToken);
    return jsonResponse({ status: 'ok', authorized: false, reason: 'Acesso expirado' });
  }

  Logger.log('validateAccess: acesso autorizado | telefone=' + phone + ' | token=' + accessToken);
  return jsonResponse({
    status: 'ok',
    authorized: true,
    telefoneNormalizado: phone,
    accessExpiresAt: expiresAt.toISOString()
  });
}

function handleSaveInscricao(data) {
  var sheet = getOrCreateSheet('Inscricoes', [
    'Timestamp', 'Nome', 'Email', 'Telefone', 'Categoria', 'Formato',
    'Nome Bebe', 'Acompanhantes', 'Desafio Espiritual', 'Marketing Opt-In',
    'Cidade', 'Distancia Goiania (km)', 'Longe de Goiania', 'Recorrencia',
    'User Agent', 'Pagina Origem', 'Recebido Em'
  ]);

  sheet.appendRow([
    data.timestamp || '',
    data.nome || '',
    data.email || '',
    data.telefone || '',
    data.categoria || '',
    data.formato || 'Presencial',
    data.nomeBebe || '',
    data.acompanhantes || '[]',
    data.desafioEspiritual || '',
    data.marketingOptIn ? 'Sim' : 'Nao',
    data.cidadeUsuario || '',
    data.distanciaGoiania || -1,
    data.isFarAway ? 'Sim' : 'Nao',
    data.recorrencia || 0,
    data.userAgent || '',
    data.paginaOrigem || '',
    new Date().toISOString()
  ]);

  // Atualizar aba Usuarios (1 linha por telefone, busca rapida)
  var phone = cleanPhone(data.telefone || '');
  var usersSheet = getOrCreateSheet('Usuarios', [
    'Telefone', 'Nome', 'Email', 'Visitas', 'Ultima Visita'
  ]);
  var usersRows = usersSheet.getDataRange().getValues();
  var foundRow = -1;
  for (var i = 1; i < usersRows.length; i++) {
    if (String(usersRows[i][0]) === phone) {
      foundRow = i + 1;
      break;
    }
  }
  if (foundRow > 0) {
    var currentVisits = usersSheet.getRange(foundRow, 4).getValue() || 0;
    usersSheet.getRange(foundRow, 2).setValue(data.nome || '');
    usersSheet.getRange(foundRow, 3).setValue(data.email || '');
    usersSheet.getRange(foundRow, 4).setValue(currentVisits + 1);
    usersSheet.getRange(foundRow, 5).setValue(new Date().toISOString());
  } else {
    usersSheet.appendRow([phone, data.nome || '', data.email || '', 1, new Date().toISOString()]);
  }

  consumeAccessIfActive(phone, String(data.accessToken || '').trim());
  forwardPayloadToConfiguredWebhooks(data);

  return jsonResponse({ status: 'ok' });
}

function handleCheckRecurrence(data) {
  var phone = cleanPhone(data.telefone || '');
  var sheet = getOrCreateSheet('Usuarios', [
    'Telefone', 'Nome', 'Email', 'Visitas', 'Ultima Visita'
  ]);
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === phone) {
      return jsonResponse({
        status: 'ok',
        visitas: rows[i][3] || 0,
        nome: rows[i][1] || '',
        email: rows[i][2] || ''
      });
    }
  }
  return jsonResponse({ status: 'ok', visitas: 0, nome: '', email: '' });
}

// ---------- ENTRY POINTS ----------

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var action = data.action || '';

    switch (action) {
      case 'sendCode':
        return handleSendCode(data);
      case 'verifyCode':
        return handleVerifyCode(data);
      case 'validateAccess':
        return handleValidateAccess(data);
      case 'saveInscricao':
        return handleSaveInscricao(data);
      case 'checkRecurrence':
        return handleCheckRecurrence(data);
      default:
        return jsonResponse({ status: 'error', message: 'Acao desconhecida: ' + action });
    }
  } catch (err) {
    Logger.log('doPost error: ' + err);
    return jsonResponse({ status: 'error', message: err.toString() });
  }
}

function doGet(e) {
  return jsonResponse({ status: 'ok', message: 'Benzecao API ativa. Use POST para enviar dados.' });
}
