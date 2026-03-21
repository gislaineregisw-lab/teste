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

// ===== CONFIGURAR ANTES DO DEPLOY =====
var SPREADSHEET_ID = '1uIbIscg3MFFLxLUlHyx2O6Rw2cBwZeQkuZlgvOS7UFg';
var EVOLUTION_API_URL = 'https://central-msg-evolution-api.0ati2z.easypanel.host';
var EVOLUTION_API_KEY = 'D7A3E1CC04F1-4BC0-8F8A-88F7769A5B32';
var EVOLUTION_INSTANCE = 'rafael whatsapp';
var CODE_EXPIRY_MINUTES = 5;
var ACCESS_EXPIRY_MINUTES = 30;
// =======================================

// ---------- HELPERS ----------

function getOrCreateSheet(name, headers) {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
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
  var phone = cleanPhone(data.telefone || '');
  var code = String(Math.floor(1000 + Math.random() * 9000));
  var now = new Date().toISOString();

  // Salvar na aba Codigos
  var sheet = getOrCreateSheet('Codigos', [
    'Timestamp', 'Telefone', 'Codigo', 'Status'
  ]);
  sheet.appendRow([now, phone, code, 'pendente']);

  // Enviar via Evolution API
  var url = EVOLUTION_API_URL + '/message/sendText/' + encodeURIComponent(EVOLUTION_INSTANCE);
  var message = '\u{1F64F} Benzecao Sagrada do Cantua\n\nSeu codigo de acesso: *' + code + '*\n\nDigite este codigo no site para garantir sua vaga.';

  try {
    var response = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: { 'apikey': EVOLUTION_API_KEY },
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

  if (diffMinutes > CODE_EXPIRY_MINUTES) {
    return jsonResponse({ status: 'ok', valid: false, reason: 'Codigo expirado' });
  }

  // Verificar match
  if (String(latestMatch[2]) === userCode) {
    sheet.getRange(latestRow, 4).setValue('verificado');
    revokeActiveAccessesForPhone(phone);

    var accessToken = generateAccessToken();
    var accessExpiresAt = new Date(Date.now() + ACCESS_EXPIRY_MINUTES * 60 * 1000).toISOString();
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
