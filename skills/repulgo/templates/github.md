# Ficha del repo en GitHub

Lee el destino antes y después de escribir:
`gh repo view OWNER/REPO --json url,visibility,description,homepageUrl,repositoryTopics`

**Descripción:** «Producto FIRMA · Qué hace, para quién y con qué resultado concreto». La firma sale de `.repulgo.json` y va justo después del nombre. Sin firma, queda «Producto · Qué hace…».
`gh repo edit OWNER/REPO --description "Producto by Casa · Beneficio concreto"`

**Homepage:** solo la URL definitiva y comprobada, nunca una vista previa.

**Topics:** el nombre de la casa, la categoría, el caso de uso y las tecnologías principales. En inglés, minúsculas y con guion. Agrega los que falten con `--add-topic TEMA` y conserva los que ya estaban.

**Etiquetas:** revisa `gh label list -R OWNER/REPO --limit 200` y reutiliza equivalentes. Crea solo las que falten, sin `--force`:

| Etiqueta | Color | Uso |
|---|---|---|
| bug | D73A4A | Algo no funciona |
| enhancement | A2EEEF | Función nueva o mejora |
| documentation | 0075CA | Documentación |
| maintenance | 6B7280 | Mantenimiento y dependencias |
| tests | 5319E7 | Pruebas y cobertura |
| design | D4C5F9 | Diseño e identidad visual |

`gh label create NOMBRE -R OWNER/REPO --color HEX --description "TEXTO"`

**Versiones:** los tags de git son para entregas probadas, no para clasificar. Usa un tag anotado `vX.Y.Z` sobre el commit ya fusionado. No muevas tags publicados ni inventes versiones por cambios de README.
