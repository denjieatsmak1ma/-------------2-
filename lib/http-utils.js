const MAX_BODY_SIZE = 10 * 1024;

function sendHtml(res, status, html, extraHeaders) {
  res.writeHead(status, Object.assign({ 'Content-Type': 'text/html; charset=utf-8' }, extraHeaders));
  res.end(html);
}

function sendJson(res, status, data, extraHeaders) {
  res.writeHead(status, Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, extraHeaders));
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise(function (resolve, reject) {
    const chunks = [];
    let size = 0;
    let tooBig = false;

    req.on('data', function (chunk) {
      if (tooBig) return;
      size += chunk.length;
      if (size > MAX_BODY_SIZE) {
        tooBig = true;
        const error = new Error('Body is too large');
        error.statusCode = 413;
        reject(error);
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', function () {
      if (!tooBig) resolve(Buffer.concat(chunks).toString());
    });

    req.on('error', reject);
  });
}

function parseQuery(url) {
  return Object.fromEntries(url.searchParams);
}

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

module.exports = { sendHtml, sendJson, readBody, parseQuery, escapeHtml };
