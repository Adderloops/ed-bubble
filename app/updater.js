'use strict';

/**
 * Actualizador propio de ED BUBBLE: consulta las releases de GitHub (también las pre-release),
 * descarga el instalador .exe adjunto y lo lanza en silencio. Sin dependencias externas.
 * Todo fallo (red, API, descarga) se convierte en estado 'error' o en silencio: la app nunca se rompe por esto.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');

const REPO = 'Adderloops/ed-bubble';
const ASSET_RE = /^ED-BUBBLE-Setup-.+\.exe$/i;

/** Parte "0.7.0-beta.7" (con o sin "v") en { core:[0,7,0], pre:['beta',7] }; null si no es una versión. */
function parseVersion(v) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+.*)?$/.exec(String(v || '').trim());
  if (!m) return null;
  return { core: [Number(m[1]), Number(m[2]), Number(m[3])], pre: m[4] ? m[4].split('.').map((x) => (/^\d+$/.test(x) ? Number(x) : x)) : [] };
}

/** -1 / 0 / 1 como semver: una versión sin pre-release es mayor que la misma con pre-release. */
function compareVersions(a, b) {
  const A = parseVersion(a); const B = parseVersion(b);
  if (!A || !B) return 0;
  for (let i = 0; i < 3; i++) if (A.core[i] !== B.core[i]) return A.core[i] < B.core[i] ? -1 : 1;
  if (!A.pre.length || !B.pre.length) return A.pre.length === B.pre.length ? 0 : A.pre.length ? -1 : 1;
  for (let i = 0; i < Math.max(A.pre.length, B.pre.length); i++) {
    const x = A.pre[i]; const y = B.pre[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (x === y) continue;
    if (typeof x === 'number' && typeof y === 'number') return x < y ? -1 : 1;
    if (typeof x === 'number') return -1; // los numéricos van antes que los textos
    if (typeof y === 'number') return 1;
    return x < y ? -1 : 1;
  }
  return 0;
}

/** Entre las releases de la API elige la más nueva (no borrador) que lleve el instalador adjunto. */
function pickRelease(releases) {
  let best = null;
  for (const r of Array.isArray(releases) ? releases : []) {
    if (!r || r.draft || !parseVersion(r.tag_name)) continue;
    const asset = (r.assets || []).find((a) => a && ASSET_RE.test(a.name || '') && a.browser_download_url);
    if (!asset) continue;
    if (!best || compareVersions(r.tag_name, best.version) > 0) {
      best = { version: String(r.tag_name).replace(/^v/, ''), tag: r.tag_name, name: asset.name, url: asset.browser_download_url, size: Number(asset.size) || 0, page: r.html_url || null };
    }
  }
  return best;
}

class Updater {
  /**
   * @param {object} o  current: versión instalada · fetch: función fetch (net.fetch de Electron) ·
   *   canInstall: true solo en la app instalada de Windows · onState(state) · install(file): lanza el instalador y cierra
   */
  constructor(o) {
    this.current = o.current;
    this.fetch = o.fetch;
    this.canInstall = !!o.canInstall;
    this.onState = o.onState || (() => {});
    this.installFn = o.install;
    this.dir = o.dir || path.join(os.tmpdir(), 'ed-bubble-update');
    this.state = { status: 'idle', current: o.current, canInstall: this.canInstall };
    this.release = null;
    this.abort = null;
    this.busy = false;
  }

  set(patch) { this.state = { ...this.state, ...patch }; this.onState(this.state); }

  /** Consulta GitHub. Devuelve el estado; en silencio si no hay nada nuevo o falla la red. */
  async check() {
    if (this.busy || ['downloading', 'ready'].includes(this.state.status)) return this.state;
    this.busy = true;
    try {
      const res = await this.fetch(`https://api.github.com/repos/${REPO}/releases?per_page=15`, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'ED-BUBBLE-updater' } });
      if (!res.ok) throw new Error(`GitHub ${res.status}`);
      const rel = pickRelease(await res.json());
      if (rel && compareVersions(rel.version, this.current) > 0) {
        this.release = rel;
        this.set({ status: 'available', version: rel.version, page: rel.page, progress: 0, error: undefined });
      } else this.set({ status: 'idle', version: undefined });
    } catch (e) {
      this.state = { ...this.state, status: 'idle', lastError: e.message }; // sin aviso al usuario
    } finally { this.busy = false; }
    return this.state;
  }

  /** Descarga el instalador a la carpeta temporal con progreso. */
  async download() {
    const rel = this.release;
    if (!rel || !this.canInstall || this.state.status === 'downloading') return this.state;
    this.abort = new AbortController();
    this.set({ status: 'downloading', progress: 0, error: undefined });
    const file = path.join(this.dir, rel.name);
    const part = `${file}.part`;
    try {
      fs.mkdirSync(this.dir, { recursive: true });
      const res = await this.fetch(rel.url, { signal: this.abort.signal, headers: { 'User-Agent': 'ED-BUBBLE-updater' } });
      if (!res.ok || !res.body) throw new Error(`Descarga ${res.status}`);
      const total = Number(res.headers.get('content-length')) || rel.size;
      const out = fs.createWriteStream(part);
      let got = 0; let shown = -1;
      try {
        const reader = res.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          got += value.length;
          if (!out.write(value)) await new Promise((r) => out.once('drain', r));
          const pct = total ? Math.min(99, Math.floor((got / total) * 100)) : 0;
          if (pct !== shown) { shown = pct; this.set({ progress: pct }); }
        }
        await new Promise((r, j) => { out.once('error', j); out.end(r); });
      } catch (e) { out.destroy(); throw e; }
      if (rel.size && got !== rel.size) throw new Error('Descarga incompleta');
      fs.renameSync(part, file);
      this.file = file;
      this.set({ status: 'ready', progress: 100 });
    } catch (e) {
      try { fs.rmSync(part, { force: true }); } catch (x) { /* nada */ }
      if (this.abort && this.abort.signal.aborted) this.set({ status: 'available', progress: 0 });
      else this.set({ status: 'error', error: e.message });
    } finally { this.abort = null; }
    return this.state;
  }

  cancel() { if (this.abort) this.abort.abort(); return this.state; }

  /** Lanza el instalador descargado (cierra la app). */
  installNow() {
    if (this.state.status !== 'ready' || !this.file || !fs.existsSync(this.file)) return false;
    this.installFn(this.file);
    return true;
  }
}

module.exports = { Updater, parseVersion, compareVersions, pickRelease, REPO };
