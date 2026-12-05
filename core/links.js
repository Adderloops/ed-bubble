'use strict';

/**
 * Accesos directos del comandante (webs y programas): validación pura, sin Electron ni disco.
 * Regla de seguridad: la tablet (cliente web, protegido solo con PIN) nunca puede crear ni modificar
 * accesos de tipo «file» (se abren con shell.openPath: ejecutarían cualquier programa del PC).
 * Solo desde la ventana del PC se pueden elegir programas.
 */

/** Deja el id en [a-z0-9], máximo 24 caracteres; '' si no es una cadena válida. */
function cleanId(id) {
  if (typeof id !== 'string' && typeof id !== 'number') return '';
  return String(id).replace(/[^a-z0-9]/gi, '').slice(0, 24);
}

/**
 * Normaliza una dirección web: solo http/https. Sin esquema se añade https://.
 * Devuelve null si no es una dirección válida (javascript:, file:, ms-msdt:, mailto:…).
 */
function cleanUrl(raw) {
  let t = String(raw == null ? '' : raw).trim().slice(0, 500);
  if (!t || /[\s\u0000-\u001f]/.test(t)) return null;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(t)) { /* con esquema explícito */ }
  else if (/^[a-z][a-z0-9+.-]*:(?!\d+([/?#]|$))/i.test(t)) return null; // «javascript:…», «mailto:…» (pero «localhost:8080» sí)
  else t = `https://${t}`;
  let u;
  try { u = new URL(t); } catch (e) { return null; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  if (!u.hostname) return null;
  return t;
}

/** Icono: solo el nombre de un PNG guardado en la carpeta de iconos (sin rutas). */
function cleanIcon(icon) {
  if (!icon) return null;
  const f = String(icon).split(/[\\/]/).pop();
  return /^[a-z0-9]{1,24}\.png$/i.test(f) ? f : null;
}

/**
 * Decide si se guarda un acceso.
 * @param {object} link lo que envía la ventana o la tablet
 * @param {Array} list accesos guardados
 * @param {{web?: boolean, now?: () => string}} [ctx] web=true si la llamada viene de la tablet
 * @returns {{ok: true, link: object}|{ok: false, error: string}}
 */
function planSave(link, list, ctx = {}) {
  const web = !!ctx.web;
  const x = link && typeof link === 'object' ? link : {};
  const id = cleanId(x.id) || (ctx.now ? ctx.now() : Date.now().toString(36));
  const prev = (Array.isArray(list) ? list : []).find((l) => l && l.id === id);
  const kind = x.kind === 'file' ? 'file' : 'url';
  const name = String(x.name == null ? '' : x.name).trim().slice(0, 40);
  if (web && (kind === 'file' || (prev && prev.kind === 'file'))) {
    return { ok: false, error: 'Los programas y archivos solo se pueden añadir o cambiar desde el PC' };
  }
  let target;
  if (kind === 'url') {
    target = cleanUrl(x.target);
    if (!target) return { ok: false, error: String(x.target || '').trim() ? 'Solo se admiten direcciones http o https' : 'Falta la dirección o el programa' };
  } else {
    target = String(x.target == null ? '' : x.target).trim().slice(0, 500);
    if (!target) return { ok: false, error: 'Falta la dirección o el programa' };
  }
  return { ok: true, link: { id, name, kind, target, icon: cleanIcon(x.icon) } };
}

module.exports = { cleanId, cleanUrl, cleanIcon, planSave };
