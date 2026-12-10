/**
 * Gold Ping scheduler (Google Apps Script).
 *
 * Calls the Worker's POST /notify on a schedule, which sends one Telegram message with every board and the menu
 * buttons to the private chat. The Worker's own cron already sends at 08:00 Vietnam time, so 8 is left out of HOURS.
 *
 * Setup (see gas/README.md):
 *   1. Project Settings → Script Properties: API_KEY (required, the Worker's API_KEY = the GitHub secret API_KEY),
 *      WORKER_URL (optional, defaults to DEFAULT_WORKER_URL).
 *   2. Run checkSetup, then installTriggers once, and authorize when asked.
 *
 * Secrets live in Script Properties only: never write the key in this file, and never log it.
 */

/** Whole hours (0-23, Vietnam time) at which to push. One daily trigger per hour; each fires within that hour. */
var HOURS = [11, 14, 17];

/** Where /notify sends: 'chat' (TELEGRAM_CHAT_ID) or 'group' (TELEGRAM_GROUP_ID), fixed by the Worker. */
var TARGET = 'chat';

/** The project version (package.json) this file was pushed from; .github/workflows/gas.yml writes it on every push. */
var VERSION = 'dev';

var DEFAULT_WORKER_URL = 'https://goldping.tranquthien.workers.dev';
var TIME_ZONE = 'Asia/Ho_Chi_Minh';
var HANDLER = 'pushPrices';

/** Called by the time triggers: push the prices to Telegram now. Throws on failure, so Apps Script emails the owner. */
function pushPrices() {
  var res = callWorker_('post', '/notify', { target: TARGET });
  var body = parseJson_(res.getContentText());
  var status = res.getResponseCode();
  if (status === 200) {
    Logger.log('v' + VERSION + ' sent to ' + TARGET + ': ' + JSON.stringify(body && body.data ? body.data.results : {}));
    return;
  }
  var code = body && body.error ? body.error.code : 'UNKNOWN';
  var message = 'v' + VERSION + ' POST /notify answered ' + status + ' ' + code + ': ' + hint_(status);
  Logger.log(message);
  throw new Error(message);
}

/** Run once by hand: one daily trigger per hour in HOURS. Removes this project's old pushPrices triggers first. */
function installTriggers() {
  removeTriggers();
  HOURS.forEach(function (hour) {
    ScriptApp.newTrigger(HANDLER).timeBased().everyDays(1).atHour(hour).inTimezone(TIME_ZONE).create();
  });
  Logger.log('Installed ' + HOURS.length + ' daily triggers for ' + HANDLER + ' at ' + HOURS.join(', ') + ' h (' + TIME_ZONE + ').');
}

/** Deletes every pushPrices trigger of this project. */
function removeTriggers() {
  var removed = 0;
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === HANDLER) {
      ScriptApp.deleteTrigger(trigger);
      removed++;
    }
  });
  Logger.log('Removed ' + removed + ' ' + HANDLER + ' trigger(s).');
}

/** Checks the setup without sending anything to Telegram: the key is set, /health and /prices answer 200. */
function checkSetup() {
  apiKey_(); // throws when missing
  Logger.log('Script v' + VERSION + ', Worker: ' + workerUrl_());
  var health = UrlFetchApp.fetch(workerUrl_() + '/health', { muteHttpExceptions: true });
  var healthBody = parseJson_(health.getContentText());
  var workerVersion = healthBody && healthBody.data ? healthBody.data.version : 'unknown';
  Logger.log('GET /health → ' + health.getResponseCode() + ' (Worker v' + workerVersion + ')');
  if (VERSION !== 'dev' && workerVersion !== VERSION) {
    Logger.log('Note: the script is v' + VERSION + ' but the Worker is v' + workerVersion + '.');
  }
  var prices = callWorker_('get', '/prices');
  var status = prices.getResponseCode();
  Logger.log('GET /prices → ' + status + (status === 200 ? ' (API_KEY accepted)' : ': ' + hint_(status)));
  var triggers = ScriptApp.getProjectTriggers().filter(function (t) {
    return t.getHandlerFunction() === HANDLER;
  });
  Logger.log(triggers.length + ' ' + HANDLER + ' trigger(s) installed.');
}

// ---- helpers ------------------------------------------------------------------------------------

function callWorker_(method, path, payload) {
  var options = {
    method: method,
    headers: { Authorization: 'Bearer ' + apiKey_() },
    muteHttpExceptions: true
  };
  if (payload !== undefined) {
    options.contentType = 'application/json';
    options.payload = JSON.stringify(payload);
  }
  return UrlFetchApp.fetch(workerUrl_() + path, options);
}

function apiKey_() {
  var key = PropertiesService.getScriptProperties().getProperty('API_KEY');
  if (!key) throw new Error('API_KEY is not set: add it under Project Settings → Script Properties.');
  return key.trim();
}

function workerUrl_() {
  var url = PropertiesService.getScriptProperties().getProperty('WORKER_URL') || DEFAULT_WORKER_URL;
  return url.trim().replace(/\/+$/, '');
}

function parseJson_(text) {
  try {
    return JSON.parse(text);
  } catch (e) {
    return null;
  }
}

function hint_(status) {
  if (status === 401) return "API_KEY differs from the Worker's (the GitHub secret API_KEY)";
  if (status === 503) return 'Telegram ' + TARGET + ' is not configured on the Worker';
  if (status === 502) return 'no provider answered, or Telegram failed; the next run retries';
  if (status === 422) return 'the request was rejected (TARGET must be chat or group)';
  return 'unexpected answer';
}
