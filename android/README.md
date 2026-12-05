# ED BUBBLE · app de Android para tablet

App pequeña (una sola pantalla en Java, sin librerías externas) que abre el cliente web de ED BUBBLE a pantalla completa:

- **Encuentra sola el PC** en la wifi (búsqueda UDP en el puerto 8742; el PC contesta si tiene *Tablet* activado en Ajustes › Pantalla). Si hay un único PC, entra directamente; si hay varios, los lista. También se puede escribir la IP a mano.
- Pantalla completa inmersiva, en horizontal, y **pantalla siempre encendida** (se puede desactivar en Ajustes de la tablet).
- Vibración nativa al pulsar botones que envían teclas al juego.
- Recuerda el último PC y la **sesión** (un token que le da el PC tras acertar el PIN; el PIN no se guarda). **Atrás** no cierra la app (la manda al fondo). *Ajustes › Pantalla de esta tablet › Cambiar de PC* vuelve a buscar.
- La interfaz es la misma página que sirve ED BUBBLE: al actualizar ED BUBBLE en el PC, la tablet se actualiza sola. La APK solo hay que reinstalarla si cambia esta carpeta.

Requisitos: Android 7.0 o superior. La tablet y el PC en la misma red.

## Compilar

### Opción A · GitHub Actions (sin instalar nada)

1. La receta está en `android/android-apk.yml`. Para que GitHub la use, cópiala a `.github/workflows/android-apk.yml` en la raíz del repositorio (hoy esa carpeta no existe); una vez allí se lanza sola cada vez que cambia `android/`.
2. En GitHub: **Actions › APK Android › Run workflow**.
3. Al terminar, descarga el artefacto **ED-BUBBLE-tablet-apk** (un zip con `ED-BUBBLE-tablet.apk`).
4. Con una etiqueta `apk-v0.1.0` la APK se publica además en Releases (prerelease).

Sin secretos sale una APK *de depuración*: funciona igual, pero cada compilación lleva otra firma y para instalar una nueva hay que desinstalar la anterior. Para firmar siempre con la misma clave, crea una vez el almacén de claves (en el PC, con el `keytool` que trae Java o Android Studio):

```
keytool -genkeypair -v -keystore edbubble.jks -alias edbubble -keyalg RSA -keysize 2048 -validity 10000
```

y añade en GitHub (Settings › Secrets and variables › Actions):

| Secreto | Valor |
| --- | --- |
| `EDB_KEYSTORE_BASE64` | el archivo en base64 (PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("edbubble.jks"))`) |
| `EDB_KEYSTORE_PASSWORD` | la contraseña |
| `EDB_KEY_ALIAS` | `edbubble` |

Guarda `edbubble.jks` fuera del repo (está en `.gitignore`): sin él no se pueden publicar actualizaciones con la misma firma.

### Opción B · Android Studio en el PC

1. *File › Open* y elige esta carpeta `android/`. Si pregunta por el Gradle Wrapper, acepta que lo cree.
2. *Build › Build App Bundle(s) / APK(s) › Build APK(s)*. La APK queda en `app/build/outputs/apk/debug/`.

## Instalar en la tablet

1. Copia la APK a la tablet (cable, Drive, Discord…) y ábrela.
2. Android pedirá permitir *instalar apps desconocidas* para esa app (Archivos, Chrome…): acéptalo solo para eso.
3. Abre **ED BUBBLE**, deja que encuentre el PC y escribe el PIN de 8 cifras de Ajustes › Pantalla › Tablet. Solo hace falta la primera vez: después la app reconecta con la sesión.

## Cómo encaja con ED BUBBLE

- `MainActivity.java`: WebView + búsqueda del PC + puente `window.EDBubbleAndroid` (`vibrate`, `keepAwake`, `changeServer`).
- `app/renderer/web/shim.js` detecta el puente: deja la pantalla completa y la pantalla encendida a la app y usa su vibración.
- `app/webserver.js` contesta a la búsqueda: al texto `EDBUBBLE?` por UDP (puerto 8742) responde `{ app, name, port, version }`. No envía datos del juego, ni el PIN ni ninguna sesión.
- La conexión es `http` en la red local (`usesCleartextTraffic`): no sale a internet.

## Seguridad (PIN, sesión y wifi)

- La página pide el PIN de 8 cifras, el PC contesta con un token de sesión aleatorio y la app (a través del WebView, en `localStorage`) guarda **solo el token**. Caduca a los 30 días sin usarse (se renueva mientras la tablet se conecta), y *Nuevo PIN* en el PC o *Cerrar sesión* en la tablet lo anulan. El PC guarda solo el hash del token.
- **Tablets ya emparejadas con la versión anterior** (que guardaban el PIN de 6 cifras): al abrir la app siguen entrando solas; la primera vez el PIN guardado se cambia por un token y se borra. No hay que reinstalar la APK: `MainActivity.java` no lee ni valida el PIN (solo cambiaron sus comentarios), y la página la sirve el PC.
- **El tráfico va sin cifrar** (HTTP y WebSocket, `usesCleartextTraffic`). El PIN viaja así solo en el primer emparejamiento (y cada vez que lo escribas); después viaja el token, que también iría a la vista de alguien que espíe tu wifi. Usa la app solo en tu wifi de confianza o por VPN. No se impone HTTPS: un certificado autofirmado haría que el WebView diera error y la app no conectase, y para evitarlo habría que desactivar la comprobación de certificados en la APK, que es peor.
- El PC no limita las conexiones a IP privadas, a propósito: así funciona también por VPN (Tailscale, ZeroTier…).
