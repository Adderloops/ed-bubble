'use strict';
/**
 * Qué direcciones IPv4 del PC ofrecer a la tablet (la primera sale en el QR). Función pura: recibe lo que da
 * os.networkInterfaces() y devuelve [{ name, address }] con la wifi o el cable de casa primero y las redes
 * virtuales (VPN, máquinas virtuales, Bluetooth, hotspot de Windows…) al final. Nunca descarta nada: si la
 * red buena es la que parece virtual, sigue en la lista y se puede elegir.
 */

// nombre del adaptador que delata una red virtual o de VPN (en inglés y en español, como lo nombra Windows)
const VIRTUAL_NAME = new RegExp([
  'vethernet', 'virtual', 'vmware', 'vmnet', 'vbox', 'hyper-v', 'wsl', 'docker', 'loopback', 'parallels', 'kvm',
  'tailscale', 'zerotier', 'hamachi', 'radmin', 'openvpn', 'wireguard', 'nordlynx', 'proton', 'mullvad', 'surfshark', 'expressvpn',
  'anyconnect', 'fortinet', 'globalprotect', 'pangp', 'vpn', 'bluetooth', 'tap-windows',
  '(?:^|[ _-])(?:tap|tun|utun|ppp)(?:[0-9]|[ _-]|$)', // «TAP-Windows», «tun0», «ppp0»
  '(?:conexi[oó]n de [aá]rea local|local area connection) *[*]', // adaptadores «Wi-Fi Direct» de Windows: «Conexión de área local* 10» (sin asterisco es una red real)
].join('|'), 'i');
const HOTSPOT = /^192[.]168[.]137[.]/; // zona wifi compartida de Windows (el PC hace de router, no es tu LAN de casa)
const CGNAT = /^100[.](6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])[.]/; // 100.64.0.0/10: Tailscale y similares

function isVirtual(name, address) { return VIRTUAL_NAME.test(String(name || '')) || HOTSPOT.test(address) || CGNAT.test(address); }
function rank(ip) { return /^192[.]168[.]/.test(ip) ? 0 : /^10[.]/.test(ip) ? 1 : /^172[.](1[6-9]|2[0-9]|3[01])[.]/.test(ip) ? 2 : 3; }

/** @param {Object} ifaces lo que devuelve os.networkInterfaces() */
function rankAddresses(ifaces) {
  const out = [];
  for (const [name, list] of Object.entries(ifaces || {})) {
    for (const a of list || []) {
      if (a.family !== 'IPv4' && a.family !== 4) continue;
      if (a.internal || String(a.address).startsWith('169.254.')) continue;
      out.push({ name, address: a.address });
    }
  }
  const v = (x) => (isVirtual(x.name, x.address) ? 1 : 0);
  return out.sort((a, b) => v(a) - v(b) || rank(a.address) - rank(b.address));
}

module.exports = { rankAddresses, isVirtual };
