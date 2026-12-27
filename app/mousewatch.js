'use strict';

/**
 * ED BUBBLE · botón del ratón para marcar taladros desde el juego (solo Windows), como el plugin Skull Mining:
 * mantenerlo 1 s = «taladro aquí», doble clic = deshacer. Un PowerShell oculto mira el botón cada 40 ms y avisa solo
 * cuando cambia, y solo lo da por pulsado con el juego delante. Se arranca al ir en el Rhino y se para al bajar.
 */

const { spawn } = require('child_process');

const BUTTONS = { middle: 0x04, back: 0x05, forward: 0x06, off: 0 };
const HOLD_MS = 1000;
const DOUBLE_MS = 450;
const SHORT_MS = 350;

const script = (vk) => `
$ErrorActionPreference = 'SilentlyContinue'
$ProgressPreference = 'SilentlyContinue'
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class EbMouse {
  [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int vk);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
}
"@
$last = 0
while ($true) {
  $d = 0
  if ([EbMouse]::GetAsyncKeyState(${vk}) -band 0x8000) {
    $p = 0; [void][EbMouse]::GetWindowThreadProcessId([EbMouse]::GetForegroundWindow(), [ref]$p)
    if ($p -and (Get-Process -Id $p).ProcessName -match 'elitedangerous') { $d = 1 }
  }
  if ($d -ne $last) { [Console]::Out.WriteLine('MB:' + $d); [Console]::Out.Flush(); $last = $d }
  Start-Sleep -Milliseconds 40
}
`;

/** Convierte pulsar/soltar en gestos: onGesture('hold') al segundo de mantener, onGesture('double') con dos clics cortos. */
function detector(onGesture, { now = Date.now, later = setTimeout, cancel = clearTimeout } = {}) {
  let downAt = null; let fired = false; let lastShort = null; let timer = null;
  return (pressed) => {
    if (pressed) {
      if (downAt != null) return;
      downAt = now(); fired = false;
      timer = later(() => { fired = true; lastShort = null; onGesture('hold'); }, HOLD_MS);
      return;
    }
    if (downAt == null) return;
    const dur = now() - downAt; downAt = null; cancel(timer);
    if (fired || dur > SHORT_MS) { lastShort = null; return; }
    if (lastShort != null && now() - lastShort <= DOUBLE_MS) { lastShort = null; onGesture('double'); return; }
    lastShort = now();
  };
}

function createMouseWatch({ onGesture, logLine, platform = process.platform, spawnFn = spawn }) {
  let child = null; let button = 'off';
  function stop() { if (child) { try { child.kill(); } catch (e) { /* ya cerrado */ } child = null; } button = 'off'; }
  /** want: 'middle' | 'back' | 'forward' | 'off'. Se puede llamar en cada actualización. */
  function set(want) {
    const b = BUTTONS[want] ? want : 'off';
    if (b === button) return;
    stop();
    button = b;
    if (b === 'off' || platform !== 'win32') return;
    const feed = detector(onGesture);
    try {
      const enc = Buffer.from(script(BUTTONS[b]), 'utf16le').toString('base64');
      child = spawnFn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-OutputFormat', 'Text', '-EncodedCommand', enc], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    } catch (e) { logLine(`[ratón] no se puede leer el botón: ${e.message}`); child = null; return; }
    let buf = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) { const m = /MB:([01])/.exec(buf.slice(0, i)); buf = buf.slice(i + 1); if (m) feed(m[1] === '1'); }
    });
    child.on('error', (e) => { logLine(`[ratón] no se puede leer el botón: ${e.message}`); });
  }
  return { set, stop };
}

module.exports = { createMouseWatch, detector, BUTTONS };
