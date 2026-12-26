# Control de Tareas PRO

## Estructura
index.html, style.css, app.js, manifest.json, service-worker.js, icons/ (se publican). Code.gs (va en Google).

## 1. Base de datos (Google Sheets, gratis)
1. Crea una hoja de cálculo y abre Extensiones > Apps Script. Pega Code.gs.
2. Configuración del proyecto > Propiedades del script: CLAVE = una clave larga.
3. Implementar > Nueva implementación > Aplicación web. Ejecutar como: tú. Acceso: cualquier usuario.
4. Copia la URL /exec en `API` de app.js. Ajusta ESCUELA y PROFE.

## 2. Publicar
Sube la carpeta (sin Code.gs) a GitHub Pages o Netlify. Requiere HTTPS.

## 3. Instalar en Android
Abre la URL en Chrome > menú > Instalar aplicación.

## 4. APK
Entra a pwabuilder.com, pega la URL, elige Android y descarga el paquete. Guarda la llave de firma.

## Uso
Alumnos > Tareas > Entregas > Resumen. Entrega a cada alumno su PIN en privado. ASIG (asignatura) se cambia en app.js.
Al cambiar archivos, sube el número de V en service-worker.js. Si cambias Code.gs, publica una nueva versión de la implementación.

## Privacidad
Son datos de menores: no compartas la hoja, pide autorización para publicar pósters.
