import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try { for (const line of fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)) { const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); } } catch {}
const port = Number(process.env.PORT || 8000), host = process.env.HOST || '127.0.0.1';
const key = process.env.GEMINI_API_KEY || '', model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const base = process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta';
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.json':'application/json','.webmanifest':'application/manifest+json','.txt':'text/plain; charset=utf-8'};
const send = (res, code, body) => { res.writeHead(code, {'Content-Type':'application/json','Cache-Control':'no-store'}); res.end(JSON.stringify(body)); };
const hits = new Map();
const limited = ip => { const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 60000); list.push(now); hits.set(ip, list); return list.length > 15; };

async function doubt(req, res) {
  if (!String(req.headers['content-type']).startsWith('application/json')) return send(res, 415, {error:'JSON only.'});
  if (!key) return send(res, 503, {error:'Quantum AI has no API key yet.', code:'AI_NOT_CONFIGURED'});
  if (limited(req.socket.remoteAddress)) return send(res, 429, {error:'Too many questions. Wait one minute and retry.'});
  let size = 0; const chunks = [];
  for await (const c of req) { size += c.length; if (size > 8e6) return send(res, 413, {error:'Image is too large.'}); chunks.push(c); }
  let b; try { b = JSON.parse(Buffer.concat(chunks)); } catch { return send(res, 400, {error:'Bad request.'}); }
  const question = String(b.question || '').slice(0, 4000), parts = [{text: question || 'Solve the question in this image.'}];
  const img = String(b.image || '').match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);
  if (img) parts.push({inlineData:{mimeType:img[1], data:img[2]}});
  if (!question && !img) return send(res, 400, {error:'Type a question first.'});
  const history = (Array.isArray(b.history) ? b.history : []).slice(-8).map(m => ({role: m.role === 'assistant' ? 'model' : 'user', parts:[{text:String(m.content || '').slice(0, 4000)}]}));
  const system = `You are Quantum AI, the study assistant of Quantum Science Academy, for Class XI-XII, JEE and NEET students. Subject: ${String(b.subject).slice(0, 30)}. Task type: ${String(b.intent).slice(0, 20)}. Explain step by step with formulas and units, in plain text without LaTeX. Reply in the language the student uses (English, Hindi, Hinglish or Bengali). Say so when you are not sure. Stay on study topics.`;
  try {
    const r = await fetch(`${base}/models/${model}:generateContent`, {method:'POST', headers:{'Content-Type':'application/json','x-goog-api-key':key}, body:JSON.stringify({systemInstruction:{parts:[{text:system}]}, contents:[...history, {role:'user', parts}]}), signal:AbortSignal.timeout(90000)});
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { console.error('Gemini', r.status, data.error?.message); return send(res, 502, {error:`AI provider error (${r.status}). Check the key and model name.`, code:'AI_PROVIDER_BAD_REQUEST'}); }
    const answer = (data.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
    send(res, 200, {answer});
  } catch (e) { console.error(e.message); send(res, 502, {error:'Could not reach the AI provider.'}); }
}

const server = http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://local').pathname); } catch { res.writeHead(400); return res.end('Bad request'); }
  if (pathname === '/api/health') return send(res, 200, {aiConfigured:!!key, provider:key ? 'Gemini' : ''});
  if (pathname === '/api/doubt' && req.method === 'POST') return void doubt(req, res).catch(() => res.destroy());
  if (pathname === '/') pathname = '/index.html';
  const file = path.resolve(root, '.' + pathname), rel = path.relative(root, file).split(path.sep);
  const hidden = rel.some(s => s.startsWith('.')) || ['scripts','docs'].includes(rel[0].toLowerCase());
  fs.stat(file, (err, st) => {
    if (hidden || err || !st.isFile()) { res.writeHead(404, {'Content-Type':'text/plain'}); return res.end('Not found'); }
    res.writeHead(200, {'Content-Type':types[path.extname(file).toLowerCase()] || 'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});
    fs.createReadStream(file).pipe(res);
  });
});
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy. Set PORT to another number.` : e); process.exit(1); });
server.listen(port, host, () => console.log(`QSA preview: http://127.0.0.1:${port}  |  Quantum AI: ${key ? 'ready (' + model + ')' : 'add GEMINI_API_KEY to .env'}`));
