# Historial de cambios · Edición Firebase del Gemelo de la gestoría

La versión del Gemelo (2.19, 2.20…) es la de la propia aplicación y sigue su propio historial dentro de la app.
Aquí se registra la versión de la **edición Firebase** (el adaptador, la web en GitHub y el APK).

## Edición Firebase 1.1 · 01/12/2026
- Aviso «Actualización disponible» cuando se publica una versión nueva en GitHub: botón Actualizar que guarda antes los datos en curso y recarga.
- Si el APK instalado es más antiguo que el publicado, avisa y permite descargar el nuevo.
- Se publica version.json con las versiones del Gemelo, de la edición Firebase y del APK. El número de versión sigue siempre visible en la cabecera.

## Edición Firebase 1.0 · 01/12/2026
- El Gemelo funciona fuera de Claude: los datos se guardan en Firebase (Firestore) en lugar del espacio privado de Claude.
- Pantalla de acceso con correo y contraseña (Firebase Authentication) y botón «He olvidado la contraseña».
- Solo entran los correos autorizados en las reglas de Firestore.
- Las descargas (copias de seguridad, informes) funcionan en el navegador y en el APK.
- La versión visible muestra «Versión 2.x · Firebase 1.0».
- Limitación: la lectura de fotos con IA (pestaña Ejemplos) no está disponible fuera de Claude.

## APK Android 2.0 · 01/12/2026
- El APK abre la web del Gemelo alojada en GitHub Pages dentro de la propia app (ya no necesita Chrome ni cuenta de Claude).
- Permite subir archivos y descargar copias desde la app.
- Se instala encima del APK 1.1: misma firma.
