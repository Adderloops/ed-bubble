'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { Updater, compareVersions, pickRelease, verifyInstaller } = require('../updater');
assert.strictEqual(compareVersions('0.7.0-beta.8', '0.7.0-beta.7'), 1);
assert.strictEqual(compareVersions('0.7.0-beta.10', '0.7.0-beta.9'), 1);
assert.strictEqual(compareVersions('v0.7.0', '0.7.0-beta.9'), 1);
assert.strictEqual(compareVersions('0.7.0-beta.7', '0.7.0-beta.7'), 0);
assert.strictEqual(compareVersions('0.8.0-beta.1', '0.7.9'), 1);
const a = (n) => [{ name: `ED-BUBBLE-Setup-${n}.exe`, browser_download_url: `u${n}`, size: 5 }];
const r = pickRelease([
  { tag_name: 'v0.7.0-beta.6', assets: a('0.7.0-beta.6') },
  { tag_name: 'v0.7.0-beta.8', assets: [] },
  { tag_name: 'v0.7.0-beta.7', assets: a('0.7.0-beta.7') },
  { tag_name: 'v0.7.0-beta.9', draft: true, assets: a('0.7.0-beta.9') },
]);
assert.strictEqual(r.version, '0.7.0-beta.7');
assert.strictEqual(pickRelease([]), null);

(async () => {
  const hex = (b) => crypto.createHash('sha256').update(b).digest('hex');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edb-upd-'));
  const good = Buffer.concat([Buffer.from('MZ'), Buffer.from('instalador de prueba')]);
  // la huella sale de la API de GitHub («digest»)
  const rel = pickRelease([{ tag_name: 'v0.7.0-beta.9', assets: [{ name: 'ED-BUBBLE-Setup-0.7.0-beta.9.exe', browser_download_url: 'u', size: good.length, digest: 'sha256:' + hex(good).toUpperCase() }] }]);
  assert.strictEqual(rel.sha256, hex(good));
  assert.strictEqual(pickRelease([{ tag_name: 'v0.7.0-beta.9', assets: [{ name: 'ED-BUBBLE-Setup-x.exe', browser_download_url: 'u', digest: 'md5:abc' }] }]).sha256, null);
  const f = path.join(dir, 'a.exe'); fs.writeFileSync(f, good);
  await verifyInstaller(f, hex(good));
  await assert.rejects(verifyInstaller(f, hex(Buffer.from('otra cosa'))), /no coincide/);
  await assert.rejects(verifyInstaller(f, null), /no da la huella/);
  const nomz = path.join(dir, 'b.exe'); fs.writeFileSync(nomz, 'XXinstalador'); await assert.rejects(verifyInstaller(nomz, hex('XXinstalador')), /no es un instalador/);
  // flujo completo con un fetch simulado
  const run = async (body, sha) => {
    let installed = null;
    const u = new Updater({ current: '0.7.0-beta.8', canInstall: true, dir: path.join(dir, 'u' + Math.random()), install: (x) => { installed = x; },
      fetch: async () => ({ ok: true, headers: { get: () => String(body.length) }, body: { getReader: () => { let d = false; return { read: async () => (d ? { done: true } : ((d = true), { done: false, value: new Uint8Array(body) })) }; } } }) });
    u.release = { name: 'ED-BUBBLE-Setup-0.7.0-beta.9.exe', url: 'u', size: body.length, sha256: sha };
    await u.download();
    const ok = u.state.status === 'ready' ? await u.installNow() : false;
    return { st: u.state, installed, ok, left: fs.existsSync(u.dir) ? fs.readdirSync(u.dir) : [] };
  };
  let r1 = await run(good, hex(good)); assert.ok(r1.ok && r1.installed, 'huella buena: instala');
  const bad = Buffer.concat([Buffer.from('MZ'), Buffer.from('instalador ALTERADO!')]); assert.strictEqual(bad.length, good.length);
  let r2 = await run(bad, hex(good)); assert.ok(!r2.installed && r2.st.status === 'error' && /no coincide/.test(r2.st.error) && !r2.left.length, 'huella mala: no instala ni deja archivos');
  let r3 = await run(good, null); assert.ok(!r3.installed && r3.st.status === 'error', 'sin huella: no instala');
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('updater: ok');
})().catch((e) => { console.error(e); process.exit(1); });
