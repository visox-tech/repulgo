---
name: repulgo
description: Use when creating, changing or delivering a GitHub repo. Runs one closed cycle per block of work (new branch, PR, self-review, squash merge, delete branch), checks UI flows in a headless browser before merging, asks for the license, and gives every repo the same README, description, topics and labels.
license: MIT
metadata:
  author: Visox
  version: "1.0.0"
---

# Repulgo

Cada bloque de trabajo se cierra completo antes de empezar el siguiente, y todos los repos de una misma casa se reconocen por su portada. Responde en el idioma del usuario.

Actívala al crear, cambiar o entregar un repositorio propio del usuario. En una auditoría solo informa. No la apliques a repos de terceros, a marcas de clientes ni a otros repos cercanos sin permiso.

## Configuración
Busca `.repulgo.json` en la raíz del repo:

```json
{ "signature": "by Visox", "url": "https://visox.tech", "lang": "es" }
```

- `signature` y `url`: la firma de la casa. Si el archivo no existe, pregunta una vez qué firma usar, o si va sin firma, y créalo.
- `lang`: `es` o `en`. Decide la plantilla del README.

## Licencia: pregunta siempre
Al crear o estandarizar un repo pregunta la licencia, aunque ya haya un `LICENSE`. Ofrece opciones cerradas: conservar la actual, MIT, Apache-2.0, GPL, AGPL, propietaria u otra. En GPL y AGPL confirma la versión y si es `only` u `or-later`. Sin respuesta, no elijas ni publiques. Licencia y visibilidad son dos preguntas distintas. Conserva los avisos de terceros y comprueba que `LICENSE`, README y manifiestos digan lo mismo. No repitas la pregunta dentro de una entrega ya aprobada.

## Antes de editar
1. Lee instrucciones del repo, estado de git, ramas, worktrees, PR abiertos, visibilidad, rama base real y CI.
2. Escribe el objetivo y cómo se sabrá que está cumplido.
3. Conserva los cambios ajenos. Si retomas un bloque interrumpido, recupera primero su PR y su SHA para no repetir acciones.
4. En un repo vacío sube solo una base mínima; el producto entra por PR.

## El ciclo: cinco pliegues
**1. Rama nueva.** Actualiza la base con fast-forward y crea `feat/`, `fix/`, `docs/` o `chore/`. Una sola rama propia activa.

**2. PR.** Ejecuta pruebas y build. Si hay interfaz, recorre el flujo en el navegador (siguiente sección). Revisa el diff y busca secretos. Agrega archivos por ruta con `git add -- <rutas>`, nunca `git add -A` ni `git add .`. Commit convencional, push y PR con `templates/PR.md` y su etiqueta. Comprueba que el SHA remoto sea el tuyo.

**3. Auto-review.** Lee el diff remoto del SHA exacto y el estado del CI. Que no haya CI no significa que esté en verde. Corrige lo que encuentres y publica `templates/review.md` como comentario antes de fusionar. Si cambia el SHA, repite pruebas y revisión. No es una aprobación independiente: si el repo exige otra persona, espera.

**4. Merge.** Solo con los controles cumplidos: `gh pr merge NUM --squash --match-head-commit SHA`. Verifica que quedó `MERGED`. No te saltes protecciones.

**5. Borrar la rama.** Actualiza la base y comprueba que el squash tenga el mismo contenido que revisaste (`git diff --quiet SHA_REVISADO SHA_DEL_MERGE`). Borra la rama remota con `--force-with-lease=refs/heads/RAMA:SHA_REVISADO` y luego la local. Si algo no coincide, para, conserva el trabajo y avisa.

Al terminar informa con enlaces al repo y al PR, qué se probó de verdad y qué quedó pendiente. Un merge no es un despliegue.

## Verificación en navegador: bloquea el merge
Si el proyecto tiene interfaz web, probar la API no basta: puede responder bien mientras un botón está tapado o el dato no se muestra. Aplica también cuando el cambio es de backend y alimenta una pantalla.

- Levanta el build real del SHA que se va a revisar, con datos de prueba aislados. Nunca escribas en producción.
- Entra por la pantalla inicial y usa los controles visibles con clic, teclado o toque reales. Llamar al endpoint, usar `.click()` por JavaScript o tomar una captura no cuenta como flujo probado.
- Cubre el camino feliz, un error con su recuperación y los estados vacío y de carga afectados. Recarga y confirma que el dato sigue ahí.
- Repite con cada rol afectado: lo que puede hacer y lo que se le debe negar, también por URL directa.
- Prueba en 320, 390, 768, 1024 y 1440 px, y en tema claro y oscuro si existen.
- Abre y mira las capturas. Un script en verde no sustituye la inspección visual.
- Si el navegador falla, reintenta con un perfil limpio. Si sigue sin poder probarse, deja el PR en borrador y dilo.

Parte de `scripts/flow.mjs`: abre Chrome, Edge o Chromium sin dependencias y trae clic con detección de elementos tapados, teclado, capturas, desbordes y errores de consola. Si no hay interfaz, escribe «No aplica» y el motivo.

## Portada de la casa
En repos nuevos completa `templates/README.es.md` o `templates/README.en.md`. En existentes integra la estructura sin perder comandos, avisos, idiomas ni enlaces. En cada bloque actualiza solo lo afectado.

- La estructura y la firma son de la casa; el logo y los colores son del producto.
- Logo para fondo claro y oscuro, beneficio en una frase, captura principal antes de instalar y de dos a cuatro capturas de uso.
- Capturas del producto funcionando, con datos de prueba. Para una CLI, la salida de una ejecución real. Nada de maquetas, secretos, perfiles personales ni datos de clientes. Si falta algo, dilo; no lo inventes.
- Prueba cada comando que escribas.
- Después de agregar los archivos ejecuta `python <skill>/scripts/check.py <repo>`. Revisa estructura y rutas en el índice de git; las imágenes las miras tú.

## Ficha en GitHub
Al crear o estandarizar un repo sigue `templates/github.md`: descripción, topics, etiquetas y versiones. No la reescribas en cada arreglo.
