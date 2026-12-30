# Contribuir

1. Necesitas Node.js 20 o superior. No hay dependencias que instalar.
2. Ejecuta `npm test` antes de enviar cambios.
3. Si el extractor falla con una línea del changelog, añade esa línea a `test/extraer.test.js` y otra parecida que no deba coincidir.
4. Lo que el changelog no dice queda como desconocido. No se adivina una versión de origen.
5. Si cambian los datos, repite `npm run estudio`, revisa a mano las regresiones nuevas, añádelas a `estudio/revision.json` y actualiza las cifras y ejemplos de los README. Las pruebas avisan si no coinciden.
6. `estudio/metodo-regla.md` se escribió antes de medir. No lo cambies para que encaje con un resultado: escribe un método nuevo.
7. No publiques «esta versión es segura» ni compares épocas sin decir que ahora se etiquetan más regresiones.
