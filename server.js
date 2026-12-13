const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const { calculate } = require('./lib/calculator');
const { validate, validateLimit } = require('./lib/validate');
const storage = require('./lib/storage');
const { sendHtml, sendJson, readBody, parseQuery, escapeHtml } = require('./lib/http-utils');

const STUDENT_NAME = 'Your Full Name';
const STUDENT_ID = 'YOUR_STUDENT_ID';

const PORT = process.env.PORT || 3000;
const FOOTER = 'Event Ticketing, variant 5 | ' + STUDENT_NAME + ' | Student ID: ' + STUDENT_ID;

const CATEGORY_TEXT = {
  none: 'No discount',
  small: 'Discount',
  big: 'Big discount (30% or more)',
};

async function renderForm(raw, errors) {
  let html = await fs.readFile(path.join(__dirname, 'public', 'index.html'), 'utf8');

  const basePrice = raw.basePrice === undefined ? '' : raw.basePrice;
  const quantity = raw.quantity === undefined ? '1' : raw.quantity;
  const daysBefore = raw.daysBefore === undefined ? '0' : raw.daysBefore;

  html = html.replace('{{basePrice}}', escapeHtml(basePrice));
  html = html.replace('{{quantity}}', escapeHtml(quantity));
  html = html.replace('{{daysBefore}}', escapeHtml(daysBefore));
  html = html.replace('{{regularSelected}}', raw.buyerType === 'student' || raw.buyerType === 'senior' ? '' : 'selected');
  html = html.replace('{{studentSelected}}', raw.buyerType === 'student' ? 'selected' : '');
  html = html.replace('{{seniorSelected}}', raw.buyerType === 'senior' ? 'selected' : '');

  html = html.replace('{{basePriceError}}', escapeHtml(errors.basePrice || ''));
  html = html.replace('{{quantityError}}', escapeHtml(errors.quantity || ''));
  html = html.replace('{{buyerTypeError}}', escapeHtml(errors.buyerType || ''));
  html = html.replace('{{daysBeforeError}}', escapeHtml(errors.daysBefore || ''));

  let errorBox = '';
  const messages = Object.values(errors);
  if (messages.length > 0) {
    errorBox = '<div class="error-box"><p>Please fix the errors:</p><ul>';
    for (const message of messages) {
      errorBox += '<li>' + escapeHtml(message) + '</li>';
    }
    errorBox += '</ul></div>';
  }
  html = html.replace('{{errorBox}}', errorBox);

  html = html.replace('{{footer}}', escapeHtml(FOOTER));
  return html;
}

function page(title, content) {
  return '<!DOCTYPE html>\n<html lang="en">\n<head>\n' +
    '<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + escapeHtml(title) + '</title>\n' +
    '<link rel="stylesheet" href="/style.css">\n</head>\n<body>\n' +
    '<header><h1>' + escapeHtml(title) + '</h1><a href="/">Calculator</a> | <a href="/about">About</a></header>\n' +
    '<main>' + content + '</main>\n' +
    '<footer>' + escapeHtml(FOOTER) + '</footer>\n</body>\n</html>';
}

function money(number) {
  return number.toFixed(2) + ' KZT';
}

function resultPage(input, result, lastEntries) {
  let discountsHtml = 'No discounts';
  if (result.discounts.length > 0) {
    discountsHtml = '<ul>';
    for (const d of result.discounts) {
      discountsHtml += '<li>' + escapeHtml(d.name) + ': -' + d.percent + '%</li>';
    }
    discountsHtml += '</ul>';
  }

  let historyRows = '';
  for (const entry of lastEntries) {
    historyRows += '<tr><td>' + escapeHtml(entry.createdAt.slice(0, 19).replace('T', ' ')) + '</td>' +
      '<td>' + entry.input.quantity + ' x ' + escapeHtml(money(entry.input.basePrice)) +
      ' (' + escapeHtml(entry.input.buyerType) + ')</td>' +
      '<td>' + escapeHtml(money(entry.result.total)) + '</td></tr>';
  }

  const content =
    '<div class="card">' +
    '<p><span class="badge ' + result.category + '">' + CATEGORY_TEXT[result.category] + '</span></p>' +
    '<h2>Input</h2>' +
    '<table>' +
    '<tr><th>Base price</th><td>' + escapeHtml(money(input.basePrice)) + '</td></tr>' +
    '<tr><th>Tickets</th><td>' + input.quantity + '</td></tr>' +
    '<tr><th>Buyer type</th><td>' + escapeHtml(input.buyerType) + '</td></tr>' +
    '<tr><th>Days before the event</th><td>' + input.daysBefore + '</td></tr>' +
    '</table>' +
    '<h2>Result</h2>' +
    '<table>' +
    '<tr><th>Discounts applied</th><td>' + discountsHtml + '</td></tr>' +
    '<tr><th>Price per ticket</th><td>' + escapeHtml(money(result.pricePerTicket)) + '</td></tr>' +
    '<tr><th>Subtotal</th><td>' + escapeHtml(money(result.subtotal)) + '</td></tr>' +
    '<tr><th>Service fee (5%)</th><td>' + escapeHtml(money(result.serviceFee)) + '</td></tr>' +
    '</table>' +
    '<p class="total">Total: ' + escapeHtml(money(result.total)) + '</p>' +
    '<a class="button" href="/">Calculate again</a>' +
    '</div>' +
    '<div class="card"><h2>Last 10 calculations</h2><div class="table-wrap"><table>' +
    '<tr><th>Time (UTC)</th><th>Order</th><th>Total</th></tr>' + historyRows +
    '</table></div></div>';

  return page('Calculation result', content);
}

function messagePage(title, message) {
  return page(title, '<div class="card"><p>' + escapeHtml(message) + '</p><a class="button" href="/">Back to the calculator</a></div>');
}

function sendError(res, pathname, status, title, message, extraHeaders) {
  if (pathname.startsWith('/api/')) {
    sendJson(res, status, { error: title, message: message }, extraHeaders);
  } else {
    sendHtml(res, status, messagePage(title, message), extraHeaders);
  }
}

function methodNotAllowed(res, pathname, method, allowed) {
  sendError(res, pathname, 405, 'Method Not Allowed',
    'Method ' + method + ' is not allowed here. Allowed: ' + allowed + '.', { Allow: allowed });
}

function makeEntry(input, result) {
  return {
    id: crypto.randomUUID(),
    input: input,
    result: result,
    createdAt: new Date().toISOString(),
  };
}

async function handleRequest(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const pathname = url.pathname;
  const method = req.method;

  if (pathname === '/') {
    if (method !== 'GET') return methodNotAllowed(res, pathname, method, 'GET');
    return sendHtml(res, 200, await renderForm({}, {}));
  }

  if (pathname === '/style.css') {
    if (method !== 'GET') return methodNotAllowed(res, pathname, method, 'GET');
    const css = await fs.readFile(path.join(__dirname, 'public', 'style.css'), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
    return res.end(css);
  }

  if (pathname === '/calculate') {
    if (method !== 'POST') return methodNotAllowed(res, pathname, method, 'POST');

    const body = await readBody(req);
    const raw = Object.fromEntries(new URLSearchParams(body));

    const check = validate(raw);
    if (!check.ok) {

      return sendHtml(res, 400, await renderForm(raw, check.errors));
    }

    const result = calculate(check.values);
    await storage.addEntry(makeEntry(check.values, result));
    const lastEntries = await storage.getEntries(10);
    return sendHtml(res, 200, resultPage(check.values, result, lastEntries));
  }

  if (pathname === '/api/calculate') {
    if (method !== 'GET') return methodNotAllowed(res, pathname, method, 'GET');

    const check = validate(parseQuery(url));
    if (!check.ok) {
      return sendJson(res, 400, { error: 'ValidationError', details: check.errors });
    }

    const result = calculate(check.values);
    const entry = makeEntry(check.values, result);
    await storage.addEntry(entry);
    return sendJson(res, 200, { input: check.values, result: result, calculatedAt: entry.createdAt });
  }

  if (pathname === '/api/history') {
    if (method === 'GET') {
      const check = validateLimit(parseQuery(url).limit);
      if (!check.ok) {
        return sendJson(res, 400, { error: 'ValidationError', details: check.errors });
      }
      return sendJson(res, 200, await storage.getEntries(check.limit));
    }
    if (method === 'DELETE') {
      await storage.clearEntries();
      res.writeHead(204);
      return res.end();
    }
    return methodNotAllowed(res, pathname, method, 'GET, DELETE');
  }

  if (pathname === '/about') {
    if (method !== 'GET') return methodNotAllowed(res, pathname, method, 'GET');
    return sendHtml(res, 200, page('About',
      '<div class="card"><table>' +
      '<tr><th>Full name</th><td>' + escapeHtml(STUDENT_NAME) + '</td></tr>' +
      '<tr><th>Student ID</th><td>' + escapeHtml(STUDENT_ID) + '</td></tr>' +
      '<tr><th>Variant</th><td>5</td></tr>' +
      '<tr><th>Domain</th><td>Event Ticketing</td></tr>' +
      '</table></div>'));
  }

  return sendError(res, pathname, 404, 'Not Found', 'The page "' + pathname + '" does not exist.');
}

const server = http.createServer(async function (req, res) {
  const startTime = Date.now();

  res.on('finish', function () {
    const time = Date.now() - startTime;
    const pathname = req.url.split('?')[0];
    console.log(new Date().toISOString() + ' ' + req.method + ' ' + pathname + ' ' + res.statusCode + ' ' + time + 'ms');
  });

  try {
    await handleRequest(req, res);
  } catch (err) {
    if (res.headersSent) {
      return res.end();
    }
    const pathname = req.url.split('?')[0];
    if (err.statusCode === 413) {
      return sendError(res, pathname, 413, 'Payload Too Large', 'The request body must be smaller than 10 KB.', { Connection: 'close' });
    }
    console.error(err);
    sendError(res, pathname, 500, 'Server Error', 'Something went wrong on the server.');
  }
});

server.listen(PORT, function () {
  console.log('Server is running on http://localhost:' + PORT);
});
