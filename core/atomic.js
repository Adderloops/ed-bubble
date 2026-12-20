'use strict';

const fs = require('fs');

/** Escribe un fichero sin dejarlo cortado si la app se cierra a mitad: primero a un .tmp y luego se renombra encima. */
function writeAtomic(file, data) {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}

module.exports = { writeAtomic };
