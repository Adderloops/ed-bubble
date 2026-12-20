'use strict';

/**
 * ED BUBBLE · qué programa tiene la ventana en primer plano (solo Windows), para que el overlay solo se vea encima del juego.
 * Un único PowerShell oculto pregunta a Windows cada 0,4 s por la ventana activa y escribe el nombre del proceso solo cuando
 * cambia (consume casi nada). Se arranca al activar el overlay y se para al desactivarlo o al cerrar la app.
 * Si no se puede saber (otro sistema, PowerShell no arranca...), se da por hecho que el juego está delante y el overlay
 * funciona como antes.
 */

const { spawn } = require('child_process');

const SCRIPT = `
$ErrorActionPreference = 'SilentlyContinue'
$ProgressPreference = 'SilentlyContinue'
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class EbFg {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
}
"@
$last = '#'
while ($true) {
  $p = 0; [void][EbFg]::GetWindowThreadProcessId([EbFg]::GetForegroundWindow(), [ref]$p)
  $n = ''; if ($p) { $n = (Get-Process -Id $p).ProcessName }
  if ($n -ne $last) { [Console]::Out.WriteLine('FG:' + $n); [Console]::Out.Flush(); $last = $n }
  Start-Sleep -Milliseconds 400
}
`;

/** Nombres de proceso del juego (cliente de Odyssey/Horizons). */
const GAME = /elitedangerous/i;

function createWatcher({ onChange, logLine, platform = process.platform, spawnFn = spawn }) {
  let child = null;
  let current = null; // nombre del proceso en primer plano (null = no se sabe)
  let stopped = true;

  function start() {
    if (platform !== 'win32' || child) return;
    stopped = false;
    try {
      const enc = Buffer.from(SCRIPT, 'utf16le').toString('base64');
      child = spawnFn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-OutputFormat', 'Text', '-EncodedCommand', enc], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    } catch (e) { logLine(`[overlay] no se puede saber qué ventana está delante: ${e.message}`); child = null; return; }
    const me = child;
    let buf = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 1);
        // solo las líneas «FG:nombre» (PowerShell puede colar otras cosas por la salida, como «#< CLIXML»)
        const m = /FG:([^\r\n<>]*)/.exec(line);
        if (!m) continue;
        const name = m[1].trim();
        if (name !== current) { current = name; onChange(); }
      }
    });
    child.on('error', (e) => { logLine(`[overlay] no se puede saber qué ventana está delante: ${e.message}`); });
    child.on('exit', () => {
      if (child !== me) return; // un proceso viejo que sale tarde no debe tocar al nuevo
      child = null; current = null; onChange();
      if (!stopped) logLine('[overlay] se paró la vigilancia de la ventana activa; el overlay ya no mira si el juego está delante');
    });
  }

  function stop() { stopped = true; if (child) { try { child.kill(); } catch (e) { /* ya cerrado */ } child = null; } current = null; }

  /** true si el juego está delante, o si no se puede saber. */
  function gameInFront() { return current == null || GAME.test(current); }

  return { start, stop, gameInFront, current: () => current };
}

module.exports = { createWatcher, GAME };
