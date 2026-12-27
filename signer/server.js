#!/usr/bin/env node
/**
 * ============================================================
 *  خادم متجر التطبيقات + خدمة توقيع IPA الحقيقية (zsign)
 * ============================================================
 *  - يقدّم ملفات المتجر الثابتة (index.html / admin.html / ...)
 *  - API توقيع حقيقي عبر أداة zsign المرفقة (بدون أي مكتبات خارجية)
 *  - يخزّن شهادة التوقيع المضافة من لوحة التحكم (تبويب الشهادة) محلياً
 *    في signer/cert ويستخدمها تلقائياً لتوقيع أي IPA يثبّته الزوار
 *
 *  التشغيل:  node signer/server.js   أو بالنقر على start-store.bat
 *  متغيرات اختيارية:
 *    PORT=8787  HOST=0.0.0.0  PUBLIC_URL=https://sign.example.com
 *    ZSIGN_PATH=...  MAX_UPLOAD_MB=500  SIGNER_TMP=...  SIGNER_CERT_DIR=...
 *    UPLOAD_TTL_MIN=30  JOB_TTL_HOURS=6  SIGN_TIMEOUT_MIN=10
 *    NO_OPEN=1 (عدم فتح المتصفح تلقائياً)
 * ============================================================
 */
'use strict';

const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const tls = require('tls');
const { spawn, spawnSync } = require('child_process');
const { pipeline } = require('stream/promises');
const { Transform } = require('stream');

// ------------------------------------------------------------
// الإعدادات
// ------------------------------------------------------------
function clampInt(value, def, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, Math.floor(n)));
}
function clampNum(value, def, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, n));
}

const ROOT = path.resolve(__dirname, '..');
const PORT = clampInt(process.env.PORT, 8787, 1, 65535);
const HOST = String(process.env.HOST || '0.0.0.0').trim() || '0.0.0.0';
const PUBLIC_URL = String(process.env.PUBLIC_URL || '').trim().replace(/\/+$/, '');
const IS_WIN = process.platform === 'win32';
const ZSIGN = process.env.ZSIGN_PATH
  ? path.resolve(process.env.ZSIGN_PATH)
  : path.join(__dirname, IS_WIN ? 'zsign.exe' : 'zsign');
const MAX_UPLOAD_MB = clampNum(process.env.MAX_UPLOAD_MB, 500, 1, 2048);
const UPLOAD_LIMITS = {
  ipa: Math.round(MAX_UPLOAD_MB * 1024 * 1024),
  p12: 10 * 1024 * 1024,
  prov: 2 * 1024 * 1024
};
const UPLOAD_TTL_MS = clampNum(process.env.UPLOAD_TTL_MIN, 30, 1, 24 * 60) * 60 * 1000;
const JOB_TTL_MS = clampNum(process.env.JOB_TTL_HOURS, 6, 0.1, 72) * 60 * 60 * 1000;
const SIGN_TIMEOUT_MS = clampNum(process.env.SIGN_TIMEOUT_MIN, 10, 1, 120) * 60 * 1000;
const MAX_CONCURRENT_SIGNS = 2;
const MAX_JSON_BYTES = 64 * 1024;
const MAX_LOG_BYTES = 64 * 1024;
const TMP_ROOT = process.env.SIGNER_TMP
  ? path.resolve(process.env.SIGNER_TMP)
  : path.join(os.tmpdir(), 'appstore-signer');
const DIRS = {
  uploads: path.join(TMP_ROOT, 'uploads'),
  jobs: path.join(TMP_ROOT, 'jobs'),
  work: path.join(TMP_ROOT, 'work')
};
// مجلد شهادة التوقيع المحفوظة من لوحة التحكم (خارج ملفات الواجهة، ولا يُقدَّم عبر الخادم)
const CERT_DIR = process.env.SIGNER_CERT_DIR
  ? path.resolve(process.env.SIGNER_CERT_DIR)
  : path.join(__dirname, 'cert');
const CERT_FILES = {
  p12: 'cert.p12',
  prov: 'profile.mobileprovision',
  meta: 'meta.json'
};
const LAN_BOUND = !['127.0.0.1', 'localhost', '::1', '[::1]'].includes(HOST.toLowerCase());
const NO_OPEN = process.env.NO_OPEN === '1' || process.argv.includes('--no-open');
const SERVICE_VERSION = '1.2.0';

function isLoopbackAddr(addr) {
  const a = String(addr || '').toLowerCase();
  return a === '127.0.0.1' || a === '::1' || a.startsWith('127.') || a.startsWith('::ffff:127.');
}

// ------------------------------------------------------------
// أدوات مساعدة
// ------------------------------------------------------------
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8'
};
const ASSET_EXTS = new Set(['.woff2', '.png', '.jpg', '.jpeg', '.svg', '.ico', '.webp']);

class HttpError extends Error {
  constructor(status, code, message, extra) {
    super(message);
    this.status = status;
    this.code = code;
    if (extra && typeof extra === 'object') Object.assign(this, extra);
  }
}

function sendJson(res, status, obj) {
  if (res.headersSent) { try { res.end(); } catch { /* ignore */ } return; }
  const body = Buffer.from(JSON.stringify(obj), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(body);
}
function fail(res, status, code, message, extra) {
  sendJson(res, status, Object.assign({ ok: false, code, message }, extra || {}));
}
function notFound(res) {
  const body = Buffer.from('404 Not Found', 'utf8');
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': body.length, 'Cache-Control': 'no-store' });
  res.end(body);
}
function forbidden(res) {
  const body = Buffer.from('403 Forbidden', 'utf8');
  res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': body.length, 'Cache-Control': 'no-store' });
  res.end(body);
}
function isId(v) {
  return typeof v === 'string' && /^[a-f0-9]{32}$/.test(v);
}
function sanitizeLog(text) {
  return String(text || '')
    .replace(/\u001b\[[0-9;]*m/g, '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .slice(-2000);
}
function xmlEscape(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
function sanitizeDisplayName(name) {
  return String(name || '').replace(/[\u0000-\u001f\u007f]/g, '').replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}
function asciiFileName(name) {
  let s = String(name || '').replace(/[^\w.\-]+/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '');
  if (!s) s = 'signed';
  if (!s.toLowerCase().endsWith('.ipa')) s += '.ipa';
  return s.slice(0, 80);
}
function lanRank(ip) {
  if (/^192\.168\./.test(ip)) return 0;
  if (/^10\./.test(ip)) return 1;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return 2;
  return 3;
}
function getLanIps() {
  const list = [];
  try {
    const nets = os.networkInterfaces();
    for (const key of Object.keys(nets)) {
      for (const net of nets[key] || []) {
        if (net && net.family === 'IPv4' && !net.internal && net.address && !net.address.startsWith('169.254.')) {
          if (!list.includes(net.address)) list.push(net.address);
        }
      }
    }
  } catch { /* ignore */ }
  // الشبكات المنزلية/المكتبية الشائعة أولاً (192.168 ثم 10 ثم 172.16-31)
  list.sort((a, b) => lanRank(a) - lanRank(b));
  return list;
}
function firstHeader(req, name) {
  const v = req.headers[name];
  if (!v) return '';
  return String(v).split(',')[0].trim();
}
function isLocalHost(host) {
  let h = String(host || '').toLowerCase();
  h = h.replace(/:\d+$/, '');
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1';
}
/** العنوان العام للخادم كما يراه المتصفح/الآيفون (مع تحويل localhost إلى عنوان الشبكة المحلية عند الإمكان) */
function getBaseUrl(req) {
  if (PUBLIC_URL) return PUBLIC_URL;
  const proto = firstHeader(req, 'x-forwarded-proto') || (req.socket && req.socket.encrypted ? 'https' : 'http');
  let host = firstHeader(req, 'x-forwarded-host') || req.headers.host || `localhost:${PORT}`;
  if (!/^[A-Za-z0-9.\-:\[\]]+$/.test(host)) host = `localhost:${PORT}`;
  if (isLocalHost(host) && LAN_BOUND) {
    const ip = getLanIps()[0];
    if (ip) {
      const m = host.match(/:(\d+)$/);
      host = ip + (m ? ':' + m[1] : ':' + PORT);
    }
  }
  return `${proto === 'https' ? 'https' : 'http'}://${host}`;
}
function timestamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
function log(msg) { console.log(`[${timestamp()}] ${msg}`); }

// ------------------------------------------------------------
// zsign
// ------------------------------------------------------------
const zsignInfo = { available: false, version: '', error: '' };

function probeZsign() {
  try {
    const st = fs.statSync(ZSIGN);
    if (!st.isFile()) throw new Error('not a file');
  } catch {
    zsignInfo.available = false;
    zsignInfo.error = `zsign not found at ${ZSIGN}`;
    return;
  }
  const r = spawnSync(ZSIGN, ['-v'], { encoding: 'utf8', timeout: 8000, windowsHide: true });
  const out = `${r.stdout || ''}\n${r.stderr || ''}`;
  const m = out.match(/version:\s*([0-9][0-9A-Za-z.\-]*)/i);
  if (r.error || (r.status !== 0 && !m)) {
    zsignInfo.available = false;
    zsignInfo.error = r.error ? r.error.message : `zsign exited with ${r.status}`;
    return;
  }
  zsignInfo.available = true;
  zsignInfo.version = m ? m[1] : 'unknown';
  zsignInfo.error = '';
}

function interpretZsignFailure(logText) {
  const l = String(logText || '').toLowerCase();
  if (l.includes("can't load p12") || l.includes('pkcs12') || l.includes('mac verify') || l.includes('invalid password')) {
    return { code: 'BAD_PASSWORD', message: 'كلمة مرور الشهادة (P12) غير صحيحة أو أن ملف الشهادة تالف. تحقق من كلمة المرور وحاول مجدداً.' };
  }
  if (l.includes("can't find provision file") || l.includes("can't find teamid") || l.includes('getcmscontent') || l.includes("can't parse provision")) {
    return { code: 'BAD_PROVISION', message: 'ملف التعريف (.mobileprovision) غير صالح أو غير مقروء. تأكد أنه ملف التعريف الصحيح المصدَّر من Apple Developer.' };
  }
  if (l.includes('unknown issuer hash') || l.includes('build cms signature failed') || l.includes('build codesignature failed')) {
    return { code: 'CERT_CHAIN', message: 'تعذر إنشاء التوقيع: تأكد أن شهادة P12 صادرة من Apple Developer وأنها مُصدَّرة مع سلسلة الشهادات الكاملة (شهادة المطور + WWDR).' };
  }
  if (l.includes("can't find paired certificate")) {
    return { code: 'CERT_MISMATCH', message: 'الشهادة في ملف P12 لا تحتوي على مفتاح خاص مطابق، أو لا تتوافق مع ملف التعريف. أعد تصدير الشهادة من Keychain بصيغة P12.' };
  }
  if (l.includes('unzip failed') || l.includes('invalid mach-o') || l.includes("can't find app folder") || l.includes("can't find payload directory") || l.includes('payload directory') || l.includes("can't get bundleid") || l.includes("can't parse bundleexecute") || l.includes("can't find app's info.plist")) {
    return { code: 'INVALID_IPA', message: 'ملف IPA غير صالح أو لا يحتوي على تطبيق iOS قابل للتوقيع. تأكد أن الملف نسخة IPA كاملة غير مشفّرة.' };
  }
  return { code: 'SIGN_FAILED', message: 'فشل توقيع التطبيق. تحقق من صحة ملفاتك (IPA + P12 + ملف التعريف) وكلمة المرور ثم حاول مجدداً.' };
}

function runZsign(args, cwd, timeoutMs) {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let settled = false;
    let timedOut = false;
    let child;
    try {
      child = spawn(ZSIGN, args, { cwd, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (err) {
      return resolve({ code: -1, signal: null, stdout, stderr, timedOut, spawnError: err });
    }
    const append = (cur, chunk) => (cur.length >= MAX_LOG_BYTES ? cur : cur + chunk.toString('utf8'));
    child.stdout.on('data', (c) => { stdout = append(stdout, c); });
    child.stderr.on('data', (c) => { stderr = append(stderr, c); });
    const timer = setTimeout(() => {
      timedOut = true;
      try { child.kill('SIGKILL'); } catch { /* ignore */ }
      setTimeout(() => { try { child.kill('SIGKILL'); } catch { /* ignore */ } }, 1500);
    }, timeoutMs);
    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ code: -1, signal: null, stdout, stderr, timedOut, spawnError: err });
    });
    child.on('close', (code, signal) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ code, signal, stdout, stderr, timedOut });
    });
  });
}

// ------------------------------------------------------------
// إدارة الملفات المؤقتة
// ------------------------------------------------------------
async function ensureDirs() {
  for (const dir of Object.values(DIRS)) {
    await fsp.mkdir(dir, { recursive: true });
  }
}
async function readJsonFile(file) {
  try {
    const raw = await fsp.readFile(file, 'utf8');
    return JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
}
async function removeDirSafe(dir) {
  try { await fsp.rm(dir, { recursive: true, force: true }); } catch { /* ignore */ }
}
async function cleanupExpired() {
  const now = Date.now();
  // uploads
  try {
    for (const id of await fsp.readdir(DIRS.uploads)) {
      const dir = path.join(DIRS.uploads, id);
      const meta = await readJsonFile(path.join(dir, 'meta.json'));
      if (!meta || !meta.expiresAt || now > meta.expiresAt) await removeDirSafe(dir);
    }
  } catch { /* ignore */ }
  // jobs
  try {
    for (const id of await fsp.readdir(DIRS.jobs)) {
      const dir = path.join(DIRS.jobs, id);
      const info = await readJsonFile(path.join(dir, 'info.json'));
      if (!info || !info.expiresAt || now > info.expiresAt) await removeDirSafe(dir);
    }
  } catch { /* ignore */ }
  // work dirs (stale after crashes)
  try {
    for (const id of await fsp.readdir(DIRS.work)) {
      const dir = path.join(DIRS.work, id);
      try {
        const st = await fsp.stat(dir);
        if (now - st.mtimeMs > 2 * 60 * 60 * 1000) await removeDirSafe(dir);
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
}

// ------------------------------------------------------------
// قراءة الجسم + الرفع
// ------------------------------------------------------------
function readJsonBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new HttpError(413, 'BODY_TOO_LARGE', 'الطلب كبير جداً.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        resolve(parsed && typeof parsed === 'object' ? parsed : {});
      } catch {
        reject(new HttpError(400, 'BAD_JSON', 'صيغة الطلب غير صحيحة.'));
      }
    });
    req.on('error', () => reject(new HttpError(400, 'BAD_REQUEST', 'تعذر قراءة الطلب.')));
  });
}

async function checkFileMagic(filePath, kind) {
  try {
    const st = await fsp.stat(filePath);
    if (!st.isFile() || st.size <= 0) return false;
    const want = kind === 'ipa' ? 4 : Math.min(65536, st.size);
    const buf = Buffer.alloc(want);
    const fh = await fsp.open(filePath, 'r');
    try { await fh.read(buf, 0, want, 0); } finally { await fh.close(); }
    if (kind === 'ipa') {
      // ZIP: PK\x03\x04 / PK\x05\x06 / PK\x07\x08
      return buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && [3, 5, 7].includes(buf[2]) && [4, 6, 8].includes(buf[3]);
    }
    if (kind === 'p12') {
      if (buf[0] === 0x30) return true; // DER PKCS#12
      const s = buf.toString('latin1');
      return s.includes('-----BEGIN');
    }
    if (kind === 'prov') {
      if (buf[0] !== 0x30) return false;
      const s = buf.toString('latin1');
      return s.includes('<?xml') || s.includes('bplist') || s.includes('<plist');
    }
    return false;
  } catch {
    return false;
  }
}

async function handleUpload(req, res, url) {
  if (req.method !== 'POST') throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'طريقة الطلب غير مدعومة.');
  if (!zsignInfo.available) {
    throw new HttpError(503, 'NO_ZSIGN', 'أداة zsign غير متوفرة على الخادم، تعذّر تفعيل التوقيع الحقيقي.');
  }
  const kind = String(url.searchParams.get('kind') || '').toLowerCase();
  if (!['ipa', 'p12', 'prov'].includes(kind)) {
    throw new HttpError(400, 'BAD_KIND', 'نوع الملف غير معروف.');
  }
  // ملفات شهادة التوقيع (P12 / mobileprovision) تُرفع فقط من نفس الجهاز الذي يشغّل الخادم
  if ((kind === 'p12' || kind === 'prov') && !isLoopbackAddr(req.socket && req.socket.remoteAddress)) {
    throw new HttpError(403, 'LOCAL_ONLY', 'رفع ملفات شهادة التوقيع مسموح فقط من الجهاز الذي يشغّل الخادم عبر http://127.0.0.1:' + PORT + '/admin.html');
  }
  const ext = kind === 'ipa' ? '.ipa' : kind === 'p12' ? '.p12' : '.mobileprovision';
  const rawName = sanitizeDisplayName(url.searchParams.get('name') || '') || `file${ext}`;
  if (!rawName.toLowerCase().endsWith(ext)) {
    throw new HttpError(400, 'BAD_EXT', `صيغة الملف يجب أن تكون ${ext}.`);
  }
  const limit = UPLOAD_LIMITS[kind];
  const declared = Number(req.headers['content-length']);
  if (Number.isFinite(declared) && declared > limit) {
    throw new HttpError(413, 'FILE_TOO_LARGE', kind === 'ipa'
      ? `حجم ملف IPA يتجاوز الحد المسموح (${MAX_UPLOAD_MB} ميجابايت).`
      : 'حجم الملف يتجاوز الحد المسموح.');
  }
  if (Number.isFinite(declared) && declared <= 0) {
    throw new HttpError(400, 'EMPTY_FILE', 'الملف فارغ.');
  }

  const id = crypto.randomBytes(16).toString('hex');
  const dir = path.join(DIRS.uploads, id);
  const filePath = path.join(dir, `input${ext}`);
  await fsp.mkdir(dir, { recursive: true });

  let size = 0;
  const limiter = new Transform({
    transform(chunk, _enc, cb) {
      size += chunk.length;
      if (size > limit) {
        const err = new Error('too_large');
        err.code = 'FILE_TOO_LARGE';
        return cb(err);
      }
      cb(null, chunk);
    }
  });

  try {
    await pipeline(req, limiter, fs.createWriteStream(filePath));
  } catch (err) {
    await removeDirSafe(dir);
    if (err && err.code === 'FILE_TOO_LARGE') {
      throw new HttpError(413, 'FILE_TOO_LARGE', kind === 'ipa'
        ? `حجم ملف IPA يتجاوز الحد المسموح (${MAX_UPLOAD_MB} ميجابايت).`
        : 'حجم الملف يتجاوز الحد المسموح.');
    }
    throw new HttpError(400, 'UPLOAD_FAILED', 'انقطع رفع الملف. حاول مرة أخرى.');
  }

  if (size <= 0) {
    await removeDirSafe(dir);
    throw new HttpError(400, 'EMPTY_FILE', 'الملف فارغ.');
  }
  const valid = await checkFileMagic(filePath, kind);
  if (!valid) {
    await removeDirSafe(dir);
    if (kind === 'ipa') throw new HttpError(400, 'INVALID_IPA', 'الملف المرفوع ليس ملف IPA صالحاً. تأكد من اختيار ملف بامتداد .ipa.');
    if (kind === 'p12') throw new HttpError(400, 'INVALID_P12', 'الملف المرفوع ليس شهادة P12 صالحة.');
    throw new HttpError(400, 'INVALID_PROV', 'الملف المرفوع ليس ملف تعريف (.mobileprovision) صالحاً.');
  }

  const meta = {
    id, kind, name: rawName, size, file: `input${ext}`,
    createdAt: Date.now(), expiresAt: Date.now() + UPLOAD_TTL_MS
  };
  await fsp.writeFile(path.join(dir, 'meta.json'), JSON.stringify(meta), 'utf8');
  log(`رفع ${kind}: ${rawName} (${(size / 1048576).toFixed(2)} MB)`);
  sendJson(res, 201, { ok: true, id, kind, name: rawName, size });
}

async function loadUpload(id, expectedKind) {
  if (!isId(id)) {
    throw new HttpError(400, 'UPLOAD_NOT_FOUND', 'الملفات المرفوعة غير موجودة. أعد المحاولة لرفع الملفات من جديد.');
  }
  const dir = path.join(DIRS.uploads, id);
  const meta = await readJsonFile(path.join(dir, 'meta.json'));
  if (!meta || meta.kind !== expectedKind || !meta.file || path.basename(meta.file) !== meta.file) {
    throw new HttpError(400, 'UPLOAD_NOT_FOUND', 'الملفات المرفوعة غير موجودة. أعد المحاولة لرفع الملفات من جديد.');
  }
  if (!meta.expiresAt || Date.now() > meta.expiresAt) {
    await removeDirSafe(dir);
    throw new HttpError(410, 'UPLOAD_EXPIRED', 'انتهت صلاحية الملفات المرفوعة. أعد المحاولة لرفعها من جديد.');
  }
  const filePath = path.join(dir, meta.file);
  try {
    const st = await fsp.stat(filePath);
    if (!st.isFile() || st.size <= 0) throw new Error('missing');
  } catch {
    throw new HttpError(400, 'UPLOAD_NOT_FOUND', 'الملفات المرفوعة غير موجودة. أعد المحاولة لرفع الملفات من جديد.');
  }
  return { meta, dir, filePath };
}

// ------------------------------------------------------------
// شهادة التوقيع المحفوظة (تبويب «الشهادة» في لوحة التحكم)
// ------------------------------------------------------------
function extractProfileInfo(buf) {
  const info = { teamId: '', profileName: '', expiresAt: '' };
  try {
    const raw = buf.toString('latin1');
    const start = raw.indexOf('<?xml');
    const end = raw.indexOf('</plist>');
    if (start === -1 || end === -1 || end <= start) return info;
    const xml = buf.subarray(start, end + 8).toString('utf8');
    const pick = (re) => {
      const m = xml.match(re);
      return m ? m[1].trim() : '';
    };
    info.teamId = pick(/<key>TeamIdentifier<\/key>\s*<array>\s*<string>([^<]+)<\/string>/);
    info.profileName = pick(/<key>Name<\/key>\s*<string>([^<]*)<\/string>/);
    info.expiresAt = pick(/<key>ExpirationDate<\/key>\s*<date>([^<]+)<\/date>/);
  } catch { /* تجاهل */ }
  return info;
}

function isProfileExpired(expiresAt) {
  if (!expiresAt) return false;
  const t = Date.parse(expiresAt);
  return Number.isFinite(t) && t < Date.now();
}

/** التحقق المسبق من كلمة مرور P12 عبر OpenSSL المدمج في Node (بدون أدوات خارجية) */
function verifyP12Password(filePath, password) {
  try {
    const pfx = fs.readFileSync(filePath);
    tls.createSecureContext({ pfx, passphrase: password });
    return { verified: true, badPassword: false, warning: false };
  } catch (err) {
    const msg = String((err && err.message) || '');
    if (/mac verify|bad decrypt|invalid password|wrong password/i.test(msg)) {
      return { verified: false, badPassword: true, warning: false };
    }
    // بعض ملفات P12 القديمة قد لا يقرأها OpenSSL الخاص بـ Node بينما يتولاها zsign؛ لا نمنع الحفظ
    return { verified: false, badPassword: false, warning: true };
  }
}

async function readCertMeta() {
  const meta = await readJsonFile(path.join(CERT_DIR, CERT_FILES.meta));
  return meta && typeof meta === 'object' ? meta : null;
}

async function buildCertStatus() {
  const meta = await readCertMeta();
  const p12Path = path.join(CERT_DIR, CERT_FILES.p12);
  const provPath = path.join(CERT_DIR, CERT_FILES.prov);
  let p12Stat = null;
  let provStat = null;
  try { p12Stat = await fsp.stat(p12Path); } catch { p12Stat = null; }
  try { provStat = await fsp.stat(provPath); } catch { provStat = null; }
  const configured = !!(meta && meta.password && p12Stat && p12Stat.isFile() && provStat && provStat.isFile());
  if (!configured) return { configured: false };
  return {
    configured: true,
    expired: isProfileExpired(meta.expiresAt),
    updatedAt: meta.updatedAt || meta.createdAt || null,
    createdAt: meta.createdAt || null,
    teamId: meta.teamId || '',
    profileName: meta.profileName || '',
    expiresAt: meta.expiresAt || '',
    p12Name: meta.p12Name || CERT_FILES.p12,
    provName: meta.provName || CERT_FILES.prov,
    p12Size: p12Stat.size,
    provSize: provStat.size
  };
}

async function handleCertStatus(req, res) {
  if (req.method !== 'GET') throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'طريقة الطلب غير مدعومة.');
  const status = await buildCertStatus();
  sendJson(res, 200, Object.assign({
    ok: true,
    service: 'appstore-signer',
    zsign: zsignInfo.available,
    zsignVersion: zsignInfo.version || null
  }, status));
}

async function handleSaveCert(req, res) {
  if (req.method !== 'POST') throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'طريقة الطلب غير مدعومة.');
  const body = await readJsonBody(req, MAX_JSON_BYTES);
  const password = typeof body.password === 'string' ? body.password : '';
  let p12Up = null;
  let provUp = null;
  const removeUploads = () => Promise.all(
    [p12Up && p12Up.dir, provUp && provUp.dir].filter(Boolean).map((d) => removeDirSafe(d))
  ).catch(() => {});
  try {
    p12Up = await loadUpload(body.p12Id, 'p12');
    provUp = await loadUpload(body.provId, 'prov');
    if (!password.trim()) throw new HttpError(400, 'PASSWORD_REQUIRED', 'أدخل كلمة مرور شهادة P12.');
    const provBuf = await fsp.readFile(provUp.filePath);
    const profile = extractProfileInfo(provBuf);
    if (!profile.teamId) {
      throw new HttpError(422, 'BAD_PROVISION', 'ملف التعريف (.mobileprovision) غير صالح أو لا يحتوي على TeamIdentifier. تأكد أنه ملف التعريف الصحيح المصدَّر من Apple Developer.');
    }
    if (isProfileExpired(profile.expiresAt)) {
      throw new HttpError(422, 'PROFILE_EXPIRED', `ملف التعريف منتهي الصلاحية (${profile.expiresAt}). أنشئ ملف تعريف جديداً من Apple Developer ثم أعد المحاولة.`);
    }
    const pwCheck = verifyP12Password(p12Up.filePath, password);
    if (pwCheck.badPassword) {
      throw new HttpError(422, 'BAD_PASSWORD', 'كلمة مرور الشهادة (P12) غير صحيحة. تحقق منها وأعد المحاولة.');
    }

    const oldMeta = await readCertMeta();
    const metaPath = path.join(CERT_DIR, CERT_FILES.meta);
    let oldMetaRaw = null;
    try { oldMetaRaw = await fsp.readFile(metaPath, 'utf8'); } catch { oldMetaRaw = null; }
    await fsp.mkdir(CERT_DIR, { recursive: true });
    // إزالة meta أولاً حتى لا تبقى حالة «مهيأة» أثناء الاستبدال
    await fsp.rm(metaPath, { force: true });
    const rand = crypto.randomBytes(4).toString('hex');
    const p12Dest = path.join(CERT_DIR, CERT_FILES.p12);
    const provDest = path.join(CERT_DIR, CERT_FILES.prov);
    const p12Tmp = p12Dest + '.tmp-' + rand;
    const provTmp = provDest + '.tmp-' + rand;
    const p12Backup = p12Dest + '.bak-' + rand;
    const provBackup = provDest + '.bak-' + rand;
    let p12BackedUp = false;
    let provBackedUp = false;
    let p12Installed = false;
    let provInstalled = false;
    try {
      await fsp.copyFile(p12Up.filePath, p12Tmp);
      await fsp.copyFile(provUp.filePath, provTmp);
      const p12Exists = await fsp.stat(p12Dest).then(() => true).catch(() => false);
      const provExists = await fsp.stat(provDest).then(() => true).catch(() => false);
      if (p12Exists) { await fsp.rename(p12Dest, p12Backup); p12BackedUp = true; }
      if (provExists) { await fsp.rename(provDest, provBackup); provBackedUp = true; }
      await fsp.rename(p12Tmp, p12Dest); p12Installed = true;
      await fsp.rename(provTmp, provDest); provInstalled = true;
      const now = Date.now();
      const meta = {
        password,
        p12Name: p12Up.meta.name,
        provName: provUp.meta.name,
        teamId: profile.teamId,
        profileName: profile.profileName,
        expiresAt: profile.expiresAt,
        createdAt: (oldMeta && oldMeta.createdAt) || now,
        updatedAt: now
      };
      await fsp.writeFile(metaPath, JSON.stringify(meta, null, 2), { encoding: 'utf8', mode: 0o600 });
      // نجح الاستبدال: احذف النسخ الاحتياطية القديمة
      await Promise.all([p12Backup, provBackup].map((f) => fsp.rm(f, { force: true }).catch(() => {})));
      const status = await buildCertStatus();
      log(`حفظ شهادة التوقيع: ${meta.p12Name} + ${meta.provName} — Team ${meta.teamId}`);
      sendJson(res, 200, Object.assign({
        ok: true,
        service: 'appstore-signer',
        warning: pwCheck.warning ? 'لم نتمكن من التحقق من كلمة المرور مسبقاً (تنسيق P12 قديم)؛ سيتم التحقق منها عند أول توقيع.' : ''
      }, status));
    } catch (err) {
      // فشل الحفظ: أعد الشهادة السابقة كما كانت إن وُجدت
      try {
        if (p12Installed) await fsp.rm(p12Dest, { force: true });
        if (provInstalled) await fsp.rm(provDest, { force: true });
        if (p12BackedUp) await fsp.rename(p12Backup, p12Dest);
        if (provBackedUp) await fsp.rename(provBackup, provDest);
        await Promise.all([p12Tmp, provTmp].map((f) => fsp.rm(f, { force: true }).catch(() => {})));
        if (oldMetaRaw !== null) await fsp.writeFile(metaPath, oldMetaRaw, { encoding: 'utf8', mode: 0o600 });
      } catch { /* تجاهل أخطاء الاسترجاع */ }
      throw err;
    }
  } finally {
    await removeUploads();
  }
}

async function handleDeleteCert(req, res) {
  if (req.method !== 'DELETE') throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'طريقة الطلب غير مدعومة.');
  await removeDirSafe(CERT_DIR);
  log('إزالة شهادة التوقيع المحفوظة');
  sendJson(res, 200, { ok: true, service: 'appstore-signer', configured: false });
}

// ------------------------------------------------------------
// التوقيع
// ------------------------------------------------------------
let activeSigns = 0;

async function handleSign(req, res) {
  if (req.method !== 'POST') throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'طريقة الطلب غير مدعومة.');
  if (!zsignInfo.available) {
    throw new HttpError(503, 'NO_ZSIGN', 'أداة zsign غير متوفرة على الخادم، تعذّر تفعيل التوقيع الحقيقي.');
  }
  if (activeSigns >= MAX_CONCURRENT_SIGNS) {
    throw new HttpError(429, 'SERVER_BUSY', 'الخادم مشغول بتوقيع آخر حالياً. انتظر قليلاً ثم أعد المحاولة.');
  }
  const body = await readJsonBody(req, MAX_JSON_BYTES);
  const bundleId = String(body.bundleId || '').trim();
  if (bundleId && (!/^[A-Za-z0-9][A-Za-z0-9-]*(\.[A-Za-z0-9][A-Za-z0-9-]*)+$/.test(bundleId) || bundleId.length > 155)) {
    throw new HttpError(400, 'INVALID_BUNDLE_ID', 'معرّف الحزمة غير صالح. استخدم أحرفاً لاتينية وأرقاماً ونقاطاً وشرطات فقط (مثال: com.example.app).');
  }
  const customName = sanitizeDisplayName(body.customName || '');

  // الوضع الافتراضي (المتجر): يكفي ipaId — تُستخدم الشهادة المحفوظة من لوحة التحكم.
  // الوضع اليدوي (API فقط): يتطلب رفع p12 + mobileprovision + كلمة المرور مع الطلب.
  const manualMode = !!(body.p12Id || body.provId || body.password);
  let password = '';
  let certP12Path = '';
  let certProvPath = '';
  let ipaUp = null;
  let p12Up = null;
  let provUp = null;
  let uploadsRemoved = false;
  const removeUploads = () => {
    if (uploadsRemoved) return Promise.resolve();
    uploadsRemoved = true;
    const dirs = [ipaUp, p12Up, provUp].filter(Boolean).map((u) => u.dir);
    return Promise.all(dirs.map((d) => removeDirSafe(d))).catch(() => {});
  };

  try {
    if (manualMode) {
      password = typeof body.password === 'string' ? body.password : '';
      if (!password) throw new HttpError(400, 'PASSWORD_REQUIRED', 'أدخل كلمة مرور شهادة P12.');
      ipaUp = await loadUpload(body.ipaId, 'ipa');
      p12Up = await loadUpload(body.p12Id, 'p12');
      provUp = await loadUpload(body.provId, 'prov');
      certP12Path = p12Up.filePath;
      certProvPath = provUp.filePath;
    } else {
      const certStatus = await buildCertStatus();
      if (!certStatus.configured) {
        throw new HttpError(409, 'CERT_NOT_CONFIGURED', 'خدمة تثبيت التطبيقات غير مفعّلة بعد: لم تُضف شهادة التوقيع من لوحة التحكم (تبويب «الشهادة»).');
      }
      if (certStatus.expired) {
        throw new HttpError(409, 'CERT_EXPIRED', 'ملف التعريف المحفوظ في لوحة التحكم منتهي الصلاحية. حدّث الشهادة من تبويب «الشهادة» ثم أعد المحاولة.');
      }
      const certMeta = await readCertMeta();
      if (!certMeta || !certMeta.password) {
        throw new HttpError(409, 'CERT_NOT_CONFIGURED', 'خدمة تثبيت التطبيقات غير مفعّلة بعد: لم تُضف شهادة التوقيع من لوحة التحكم (تبويب «الشهادة»).');
      }
      password = certMeta.password;
      certP12Path = path.join(CERT_DIR, CERT_FILES.p12);
      certProvPath = path.join(CERT_DIR, CERT_FILES.prov);
      ipaUp = await loadUpload(body.ipaId, 'ipa');
    }

    // إعادة الفحص بعد الانتظار (قد يكون طلب آخر بدأ التوقيع أثناء قراءة الملفات)
    if (activeSigns >= MAX_CONCURRENT_SIGNS) {
      throw new HttpError(429, 'SERVER_BUSY', 'الخادم مشغول بتوقيع آخر حالياً. انتظر قليلاً ثم أعد المحاولة.');
    }
    activeSigns++;
    const jobId = crypto.randomBytes(16).toString('hex');
    const workDir = path.join(DIRS.work, jobId);
    const started = Date.now();
    let jobSaved = false;
    try {
    const metaDir = path.join(workDir, 'meta');
    const zTmp = path.join(workDir, 'ztmp');
    const outIpa = path.join(workDir, 'signed.ipa');
    await fsp.mkdir(metaDir, { recursive: true });
    await fsp.mkdir(zTmp, { recursive: true });

    const args = ['-z', '6', '-k', certP12Path, '-p', password, '-m', certProvPath, '-o', outIpa, '-x', metaDir, '-t', zTmp];
    if (bundleId) args.push('-b', bundleId);
    if (customName) args.push('-n', customName);
    args.push(ipaUp.filePath);

    const result = await runZsign(args, workDir, SIGN_TIMEOUT_MS);
    const logText = sanitizeLog(`${result.stdout || ''}\n${result.stderr || ''}`);
    const elapsed = ((Date.now() - started) / 1000).toFixed(1);

    if (result.timedOut) {
      log(`توقيع ${jobId.slice(0, 8)}: انتهت المهلة (${elapsed}s)`);
      throw new HttpError(504, 'SIGN_TIMEOUT', 'استغرقت عملية التوقيع وقتاً طويلاً وتم إيقافها. جرّب ملف IPA أصغر أو أعد المحاولة.');
    }
    if (result.spawnError || result.code !== 0) {
      const mapped = interpretZsignFailure(logText);
      if (!manualMode) mapped.message += ' راجع الشهادة المحفوظة في لوحة التحكم (تبويب «الشهادة»).';
      log(`توقيع ${jobId.slice(0, 8)}: فشل (${mapped.code}) خلال ${elapsed}s`);
      if (process.env.SIGNER_DEBUG === '1') console.error('[zsign log]\n' + logText);
      throw new HttpError(422, mapped.code, mapped.message);
    }

    let outStat = null;
    try { outStat = await fsp.stat(outIpa); } catch { outStat = null; }
    if (!outStat || !outStat.isFile() || outStat.size <= 0) {
      const mapped = interpretZsignFailure(logText);
      if (!manualMode) mapped.message += ' راجع الشهادة المحفوظة في لوحة التحكم (تبويب «الشهادة»).';
      if (process.env.SIGNER_DEBUG === '1') console.error('[zsign log]\n' + logText);
      throw new HttpError(422, mapped.code === 'SIGN_FAILED' ? 'SIGN_FAILED' : mapped.code, mapped.message);
    }

    // بيانات التطبيق من metadata.json التي ينتجها zsign
    const metaJson = await readJsonFile(path.join(metaDir, 'metadata.json'));
    const fallbackName = (ipaUp.meta.name || 'app').replace(/\.ipa$/i, '');
    let appName = sanitizeDisplayName((metaJson && metaJson.AppName) || customName || fallbackName) || 'Signed App';
    let appVersion = sanitizeDisplayName((metaJson && metaJson.AppVersion) || '') || '1.0';
    let realBundleId = sanitizeDisplayName((metaJson && metaJson.AppBundleIdentifier) || '');
    if (!realBundleId) {
      const m = (result.stdout || '').match(/BundleId:\s*([A-Za-z0-9.\-]+)/);
      if (m) realBundleId = m[1];
    }
    if (!realBundleId) realBundleId = bundleId || 'com.example.app';

    // نقل الحزمة الموقّعة إلى مجلد المهمة
    const jobDir = path.join(DIRS.jobs, jobId);
    await fsp.mkdir(jobDir, { recursive: true });
    const finalIpa = path.join(jobDir, 'signed.ipa');
    try {
      await fsp.rename(outIpa, finalIpa);
    } catch (err) {
      if (err && err.code === 'EXDEV') {
        await fsp.copyFile(outIpa, finalIpa);
        await fsp.rm(outIpa, { force: true });
      } else {
        throw err;
      }
    }
    const finalStat = await fsp.stat(finalIpa);
    const info = {
      id: jobId,
      appName,
      appVersion,
      bundleId: realBundleId,
      size: finalStat.size,
      originalName: ipaUp.meta.name,
      createdAt: Date.now(),
      expiresAt: Date.now() + JOB_TTL_MS
    };
    await fsp.writeFile(path.join(jobDir, 'info.json'), JSON.stringify(info), 'utf8');
    jobSaved = true;

    // حذف الملفات المرفوعة بعد نجاح التوقيع (تحتوي شهادة P12)
    await removeUploads();

    const base = getBaseUrl(req);
    const manifestUrl = `${base}/install/${jobId}/manifest.plist`;
    const installUrl = 'itms-services://?action=download-manifest&url=' + encodeURIComponent(manifestUrl);
    log(`توقيع ${jobId.slice(0, 8)}: تم بنجاح — ${appName} (${realBundleId}) ${(finalStat.size / 1048576).toFixed(2)} MB خلال ${elapsed}s`);

    sendJson(res, 200, {
      ok: true,
      job: {
        id: jobId,
        appName,
        appVersion,
        bundleId: realBundleId,
        size: finalStat.size,
        downloadUrl: `/api/jobs/${jobId}/ipa`,
        manifestUrl,
        installUrl,
        expiresAt: info.expiresAt
      }
    });
  } catch (err) {
    if (!jobSaved) await removeDirSafe(path.join(DIRS.jobs, jobId));
    await removeUploads();
    throw err;
  } finally {
    await removeDirSafe(workDir);
    activeSigns--;
  }
  } catch (err) {
    throw err;
  } finally {
    await removeUploads();
  }
}

// ------------------------------------------------------------
// خدمة الملفات الموقّعة + مانيفست OTA
// ------------------------------------------------------------
async function readJob(id) {
  if (!isId(id)) return null;
  const dir = path.join(DIRS.jobs, id);
  const info = await readJsonFile(path.join(dir, 'info.json'));
  if (!info || !info.expiresAt || Date.now() > info.expiresAt) {
    if (info) await removeDirSafe(dir);
    return null;
  }
  const ipaPath = path.join(dir, 'signed.ipa');
  try {
    const st = await fsp.stat(ipaPath);
    if (!st.isFile()) return null;
  } catch {
    return null;
  }
  return { info, dir, ipaPath };
}

async function serveJobIpa(req, res, id, asAttachment) {
  if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'طريقة الطلب غير مدعومة.');
  const job = await readJob(id);
  if (!job) {
    if (req.url && req.url.includes('/install/')) return sendPlistText(res, 404, 'انتهت صلاحية رابط التثبيت. أعد توقيع التطبيق من المتجر.');
    throw new HttpError(404, 'JOB_NOT_FOUND', 'الملف الموقّع غير موجود أو انتهت صلاحيته. أعد توقيع التطبيق.');
  }
  const st = await fsp.stat(job.ipaPath);
  const headers = {
    'Content-Type': 'application/octet-stream',
    'Content-Length': st.size,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  };
  if (asAttachment) {
    const display = `${sanitizeDisplayName(job.info.appName || 'app') || 'app'}-signed.ipa`;
    headers['Content-Disposition'] = `attachment; filename="${asciiFileName(job.info.appName || 'signed')}"; filename*=UTF-8''${encodeURIComponent(display)}`;
  }
  res.writeHead(200, headers);
  if (req.method === 'HEAD') { res.end(); return; }
  try { await pipeline(fs.createReadStream(job.ipaPath), res); } catch { /* client aborted */ }
}

function sendPlistText(res, status, text) {
  const body = Buffer.from(text, 'utf8');
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': body.length, 'Cache-Control': 'no-store' });
  res.end(body);
}

function buildManifest(base, info) {
  const ipaUrl = `${base}/install/${info.id}/app.ipa`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
\t<key>items</key>
\t<array>
\t\t<dict>
\t\t\t<key>assets</key>
\t\t\t<array>
\t\t\t\t<dict>
\t\t\t\t\t<key>kind</key>
\t\t\t\t\t<string>software-package</string>
\t\t\t\t\t<key>url</key>
\t\t\t\t\t<string>${xmlEscape(ipaUrl)}</string>
\t\t\t\t</dict>
\t\t\t</array>
\t\t\t<key>metadata</key>
\t\t\t<dict>
\t\t\t\t<key>bundle-identifier</key>
\t\t\t\t<string>${xmlEscape(info.bundleId || 'com.example.app')}</string>
\t\t\t\t<key>bundle-version</key>
\t\t\t\t<string>${xmlEscape(info.appVersion || '1.0')}</string>
\t\t\t\t<key>kind</key>
\t\t\t\t<string>software</string>
\t\t\t\t<key>title</key>
\t\t\t\t<string>${xmlEscape(info.appName || 'Signed App')}</string>
\t\t\t</dict>
\t\t</dict>
\t</array>
</dict>
</plist>
`;
}

async function serveManifest(req, res, id) {
  if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'طريقة الطلب غير مدعومة.');
  const job = await readJob(id);
  if (!job) return sendPlistText(res, 404, 'انتهت صلاحية رابط التثبيت. أعد توقيع التطبيق من المتجر.');
  const xml = buildManifest(getBaseUrl(req), job.info);
  const body = Buffer.from(xml, 'utf8');
  res.writeHead(200, {
    'Content-Type': 'text/xml; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store'
  });
  if (req.method === 'HEAD') { res.end(); return; }
  res.end(body);
}

// ------------------------------------------------------------
// الملفات الثابتة
// ------------------------------------------------------------
async function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return notFound(res);
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return notFound(res); }
  if (decoded.includes('\0')) return notFound(res);
  let rel = decoded.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!rel) rel = 'index.html';
  if (rel.endsWith('/')) rel += 'index.html';
  const segs = rel.split('/');
  if (segs.some((s) => s === '' || s === '.' || s === '..')) return forbidden(res);
  if (segs[0].toLowerCase() === 'signer') return forbidden(res);
  if (segs.some((s) => s.startsWith('.'))) return forbidden(res);
  const ext = path.extname(rel).toLowerCase();
  const mime = MIME[ext];
  if (!mime) return notFound(res);
  const full = path.resolve(ROOT, rel);
  if (full !== ROOT && !full.startsWith(ROOT + path.sep)) return forbidden(res);
  // منع تقديم ملفات شهادة التوقيع المحفوظة حتى لو غُيّر مجلدها ليكون داخل جذر المتجر
  const certRoot = path.resolve(CERT_DIR);
  if (full === certRoot || full.startsWith(certRoot + path.sep)) return forbidden(res);
  let st;
  try { st = await fsp.stat(full); } catch { return notFound(res); }
  if (!st.isFile()) return notFound(res);
  const headers = {
    'Content-Type': mime,
    'Content-Length': st.size,
    'Cache-Control': ASSET_EXTS.has(ext) ? 'public, max-age=604800' : 'no-store',
    'X-Content-Type-Options': 'nosniff'
  };
  res.writeHead(200, headers);
  if (req.method === 'HEAD') { res.end(); return; }
  try { await pipeline(fs.createReadStream(full), res); } catch { /* client aborted */ }
}

// ------------------------------------------------------------
// الموجّه الرئيسي
// ------------------------------------------------------------
async function handleRequest(req, res) {
  const started = Date.now();
  let url;
  try {
    url = new URL(req.url || '/', 'http://localhost');
  } catch {
    return notFound(res);
  }
  const pathname = url.pathname;
  const isApi = pathname.startsWith('/api/');
  res.on('finish', () => {
    if (isApi || res.statusCode >= 400) {
      const ms = Date.now() - started;
      const label = pathname.replace(/[a-f0-9]{32}/g, ':id');
      log(`${req.method} ${label} → ${res.statusCode} (${ms}ms)`);
    }
  });

  try {
    // حماية بسيطة من استدعاء الـ API من مواقع أخرى (CSRF): نسمح فقط بنفس الأصل أو الطلبات بدون Origin
    if (isApi && req.headers.origin) {
      let originHost = '';
      try { originHost = new URL(req.headers.origin).host; } catch { originHost = ''; }
      if (!originHost || originHost !== String(req.headers.host || '')) {
        throw new HttpError(403, 'BAD_ORIGIN', 'غير مسموح باستدعاء خدمة التوقيع من موقع آخر.');
      }
    }
    if (pathname === '/api/health') {
      if (req.method !== 'GET') throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'طريقة الطلب غير مدعومة.');
      const cert = await buildCertStatus();
      return sendJson(res, 200, {
        ok: true,
        service: 'appstore-signer',
        version: SERVICE_VERSION,
        zsign: zsignInfo.available,
        zsignVersion: zsignInfo.version || null,
        zsignError: zsignInfo.available ? undefined : zsignInfo.error,
        maxUploadMB: MAX_UPLOAD_MB,
        uploadTtlMinutes: Math.round(UPLOAD_TTL_MS / 60000),
        ota: true,
        certConfigured: !!cert.configured,
        certExpired: !!cert.expired
      });
    }
    if (pathname === '/api/cert') {
      // إدارة الشهادة (رفع/استبدال/حذف) محلية فقط: من نفس الجهاز الذي يشغّل الخادم
      if (!isLoopbackAddr(req.socket && req.socket.remoteAddress)) {
        throw new HttpError(403, 'LOCAL_ONLY', 'إدارة شهادة التوقيع مسموحة فقط من الجهاز الذي يشغّل الخادم عبر http://127.0.0.1:' + PORT + '/admin.html');
      }
      if (req.method === 'GET') return await handleCertStatus(req, res);
      if (req.method === 'POST') return await handleSaveCert(req, res);
      if (req.method === 'DELETE') return await handleDeleteCert(req, res);
      throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'طريقة الطلب غير مدعومة.');
    }
    if (pathname === '/api/upload') return await handleUpload(req, res, url);
    if (pathname === '/api/sign') return await handleSign(req, res);

    let m = pathname.match(/^\/api\/jobs\/([a-f0-9]{32})\/ipa$/);
    if (m) return await serveJobIpa(req, res, m[1], true);

    m = pathname.match(/^\/install\/([a-f0-9]{32})\/manifest\.plist$/);
    if (m) return await serveManifest(req, res, m[1]);

    m = pathname.match(/^\/install\/([a-f0-9]{32})\/app\.ipa$/);
    if (m) return await serveJobIpa(req, res, m[1], false);

    if (pathname.startsWith('/api/')) throw new HttpError(404, 'NOT_FOUND', 'المسار المطلوب غير موجود.');

    return await serveStatic(req, res, pathname);
  } catch (err) {
    if (err instanceof HttpError) {
      return sendJson(res, err.status, { ok: false, code: err.code, message: err.message });
    }
    console.error('[server] unexpected error:', err);
    if (!res.headersSent) return sendJson(res, 500, { ok: false, code: 'SERVER_ERROR', message: 'خطأ غير متوقع في الخادم.' });
    try { res.destroy(); } catch { /* ignore */ }
  }
}

// ------------------------------------------------------------
// الإقلاع
// ------------------------------------------------------------
function openBrowser(url) {
  if (NO_OPEN) return;
  try {
    let cmd;
    let args;
    if (IS_WIN) { cmd = 'cmd'; args = ['/c', 'start', '', url]; }
    else if (process.platform === 'darwin') { cmd = 'open'; args = [url]; }
    else { cmd = 'xdg-open'; args = [url]; }
    const p = spawn(cmd, args, { detached: true, stdio: 'ignore', windowsHide: true });
    p.on('error', () => {});
    p.unref();
  } catch { /* ignore */ }
}

async function main() {
  await ensureDirs();
  probeZsign();
  await cleanupExpired();
  setInterval(() => { cleanupExpired().catch(() => {}); }, 5 * 60 * 1000).unref();

  const server = http.createServer((req, res) => {
    handleRequest(req, res).catch((err) => {
      console.error('[server] fatal handler error:', err);
      try {
        if (!res.headersSent) fail(res, 500, 'SERVER_ERROR', 'خطأ غير متوقع في الخادم.');
        else res.destroy();
      } catch { /* ignore */ }
    });
  });

  server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
      console.error(`\n[خطأ] المنفذ ${PORT} مستخدم بالفعل. أغلق النسخة الأخرى من الخادم أو شغّل المنفذ على رقم آخر: PORT=8788\n`);
    } else {
      console.error('[خطأ] تعذر تشغيل الخادم:', err);
    }
    process.exit(1);
  });

  server.listen(PORT, HOST, async () => {
    const localUrl = `http://127.0.0.1:${PORT}/`;
    const lanIps = getLanIps();
    console.log('');
    console.log('============================================================');
    console.log('  متجر التطبيقات — الخادم والتوقيع الحقيقي (zsign)');
    console.log('============================================================');
    console.log(`  المتجر:        ${localUrl}`);
    console.log(`  لوحة التحكم:  ${localUrl}admin.html`);
    console.log(`  أداة التوقيع:  ${localUrl}#signer`);
    if (LAN_BOUND && lanIps.length) {
      for (const ip of lanIps) console.log(`  عبر الشبكة:    http://${ip}:${PORT}/   (لتثبيت OTA من الآيفون على نفس الواي فاي)`);
    } else if (!LAN_BOUND) {
      console.log('  (الخادم محلي فقط HOST=' + HOST + ' — لتثبيت OTA من الآيفون اجعل HOST=0.0.0.0 أو استخدم PUBLIC_URL)');
    }
    if (PUBLIC_URL) console.log(`  العنوان العام:  ${PUBLIC_URL}`);
    if (zsignInfo.available) {
      console.log(`  zsign:         مفعّل — الإصدار ${zsignInfo.version}`);
    } else {
      console.log(`  zsign:         غير متوفر! ${zsignInfo.error || ''}`);
      console.log('                 تأكد من وجود signer/zsign.exe أو اضبط ZSIGN_PATH (التوقيع الحقيقي معطّل حالياً).');
    }
    const certNow = await buildCertStatus();
    if (certNow.configured) {
      console.log(`  الشهادة:       محفوظة (${certNow.profileName || '—'} — فريق ${certNow.teamId || '—'})${certNow.expired ? '  [منتهية الصلاحية!]' : ''}`);
    } else {
      console.log('  الشهادة:       غير مهيأة — أضفها من لوحة التحكم ← تبويب «الشهادة»');
    }
    console.log(`  حد الرفع:      ${MAX_UPLOAD_MB} MB  |  مدة الاحتفاظ بالملف الموقّع: ${Math.round(JOB_TTL_MS / 3600000)} ساعة`);
    console.log('  للإيقاف اضغط Ctrl+C');
    console.log('============================================================');
    console.log('');
    if (!NO_OPEN) setTimeout(() => openBrowser(`${localUrl}#signer`), 500);
  });

  const shutdown = () => {
    log('إيقاف الخادم...');
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1200).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[server] failed to start:', err);
  process.exit(1);
});
