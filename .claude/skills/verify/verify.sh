#!/usr/bin/env bash
# Comprobación de ED BUBBLE de principio a fin sin lanzar Electron. Ver SKILL.md.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
ANTES="$(git status --porcelain)"
paso() { echo; echo "=== $* ==="; }

paso "1/6 Dependencias de prueba"
(cd app && npm ci --ignore-scripts --no-audit --no-fund >/dev/null)

paso "2/6 Sintaxis de todos los .js"
n=0; while IFS= read -r f; do node --check "$f"; n=$((n+1)); done < <(git ls-files '*.js' | grep -v -e '^android/' -e node_modules)
echo "$n archivos .js con sintaxis correcta"

paso "3/6 npm test (motor + smoke de interfaz)"
npm test

paso "4/6 Empaquetado: los require() existen"
node app/scripts/stage.js >/dev/null
node .claude/skills/verify/comprobar-requires.js app/dist/stage

if [ -z "${VERIFY_RAPIDO:-}" ]; then
  paso "5/6 Desbordes en Chromium (aura y nave-green, ventana)"
  OVERFLOW_SKINS="${OVERFLOW_SKINS:-aura,nave-green}" OVERFLOW_VIEWPORTS="${OVERFLOW_VIEWPORTS:-ventana}" node app/test/overflow-ui.js
else
  paso "5/6 Desbordes: saltado (VERIFY_RAPIDO)"
fi

paso "6/6 Git sin cambios nuevos"
if [ "$(git status --porcelain)" != "$ANTES" ]; then echo "Las pruebas han cambiado archivos del repo:"; git status --short; exit 1; fi
echo "Todo correcto."
