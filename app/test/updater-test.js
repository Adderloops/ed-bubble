'use strict';
const assert = require('assert');
const { compareVersions, pickRelease } = require('../updater');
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
console.log('updater: ok');
