# Gemelo de la gestoría · Edición Firebase

Web del Gemelo con los datos en Firebase, publicada con GitHub Pages, y APK de Android que la abre.

## Qué hay aquí
- `index.html`, `firebase-shim.js`, `firebase-config.js`, `*.json`: la web que publica GitHub Pages.
- `firestore.rules`: reglas de seguridad. Solo entran los correos de la lista.
- `herramientas/build.py`: regenera `index.html` a partir del Gemelo original de Claude.
- `android/`: código del APK (la clave de firma NO se sube al repositorio).
- `CHANGELOG-FIREBASE.md`: historial de versiones de esta edición.

## Actualizar la web cuando cambia el Gemelo
    python3 herramientas/build.py <index.html del Gemelo> .
Después sube los cambios. GitHub Pages publica solo en un minuto.

## Dar acceso a otra persona
1. Firebase > Authentication > Usuarios > Añadir usuario (correo y contraseña).
2. Firebase > Firestore > Reglas: añade su correo a la lista y pulsa Publicar.
3. Dentro del Gemelo, el administrador le crea su usuario y rol (por ejemplo «Solo insertar datos»).
