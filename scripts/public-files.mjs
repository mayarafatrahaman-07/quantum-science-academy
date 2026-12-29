/* What visitors may open, and what a page may load. The preview server and "npm run public" both use these rules. */
import crypto from 'node:crypto';

/* The pages, the assets folder and a few well-known files are public. Everything else stays private, and so do hidden files,
   second spellings of a name (Windows opens "ENV~1" and "a.js::$DATA") and names with unseen letters. */
const ROOT = /^([\w-]+\.html|manifest\.webmanifest|service-worker\.js|robots\.txt|sitemap\.xml|favicon\.ico)$/;
const NAME = /^[^.:\\\u0000-\u001f\u007f](?:[^:\\\u0000-\u001f\u007f]*[^.\s:\\\u0000-\u001f\u007f])?$/;
const DRAFT = /^(admin-console\.|firebase$)/; // an old draft of an admin page, and the login that is switched off (my-material/login-when-ready): no need to show them to anybody
export const isPublic = parts => parts[0] === 'assets' || parts[0] === '.well-known' ? parts.length > 1 && parts.slice(1).every(p => NAME.test(p) && !DRAFT.test(p)) : parts.length === 1 && ROOT.test(parts[0]);

/* Sent with every page. COOP lets the Google sign-in window talk to the page that opened it, and nobody else. */
export const guard = {
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()', 'Cross-Origin-Opener-Policy': 'same-origin-allow-popups'
};

/* Content Security Policy: a page loads only its own files and what Student Login needs from Google. Scripts written inside
   a page run only if their fingerprint is in this list, so a script that somebody smuggles in does nothing.
   "pages" are the pages as text, "api" is the address of the Quantum AI server if it has its own. */
const print = text => `'sha256-${crypto.createHash('sha256').update(text.replace(/\r\n?/g, '\n')).digest('base64')}'`;
export const policy = (pages, api = '') => {
  const scripts = new Set(), styles = new Set(), handlers = new Set();
  for (const html of pages) {
    for (const [, tag, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) if (!/\ssrc=|ld\+json/i.test(tag)) scripts.add(print(code));
    for (const [, code] of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) styles.add(print(code));
    for (const [, code] of html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '').matchAll(/\son[a-z]+="([^"]*)"/gi)) handlers.add(print(code));
  }
  return [
    "default-src 'self'",
    ["script-src 'self'", ...scripts, ...(handlers.size ? ["'unsafe-hashes'", ...handlers] : []), 'https://www.gstatic.com/firebasejs/ https://apis.google.com https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/'].join(' '),
    ["style-src 'self'", ...styles].join(' '), "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.googleusercontent.com https://firebasestorage.googleapis.com",
    ["connect-src 'self' https://*.googleapis.com", api].filter(Boolean).join(' '),
    "media-src 'self' blob:", 'frame-src https://*.firebaseapp.com https://www.google.com/recaptcha/',
    "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'self'"
  ].join('; ');
};
/* The address in assets/js/qsa-config.js, if Quantum AI runs on a server of its own. */
export const apiAddress = config => { try { return new URL(config.match(/QSA_API_BASE_URL\s*=\s*["']([^"']*)["']/)[1]).origin; } catch { return ''; } };
