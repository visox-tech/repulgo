<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
    <img src="docs/images/logo-light.svg" width="240" alt="Repulgo">
  </picture>
</p>
<h1 align="center">Repulgo <a href="https://visox.tech">by Visox</a></h1>
<p align="center">Cada bloque, bien cerrado.</p>
<p align="center"><a href="#inicio">Inicio rápido</a> · <a href="#accion">Capturas</a> · <a href="#desarrollo">Desarrollo</a> · <a href="#english">English</a></p>

![Repulgo recorre un formulario en el navegador y pasa 12 de 12 comprobaciones](docs/images/cover.png)

Repulgo es una skill para agentes de IA que programan. Hace que tu agente trabaje siempre con el mismo ciclo y que todos tus repos compartan la misma portada.

El repulgo es el borde que cierra la empanada para que no se salga el relleno. En muchos lugares su forma también te dice de qué sabor es. Aquí tiene cinco pliegues:

1. **Rama nueva**, una sola a la vez.
2. **PR** con pruebas y, si hay interfaz, el flujo recorrido en un navegador.
3. **Auto-review** publicado antes de fusionar, sobre el commit exacto.
4. **Squash merge** solo si los controles se cumplen.
5. **Borrar la rama**, local y remota, tras comprobar que nada se perdió.

Además pregunta siempre qué licencia quieres y ordena la descripción, los topics y las etiquetas en GitHub.

<a id="inicio"></a>
## Inicio rápido

Necesitas `git`, [GitHub CLI](https://cli.github.com) con sesión iniciada, Python 3.10 o superior y Node 22 o superior. Para revisar interfaces, también Chrome, Edge o Chromium.

```sh
npx skills add visox-tech/repulgo
```

Elige tu agente en el menú. Para Hermes, si lo instalaste en otra carpeta, copia `skills/repulgo` dentro de su carpeta `skills`.

Abre una sesión nueva y pídele algo como:

> Usa Repulgo para agregar el filtro por fecha a este repo.

La primera vez te preguntará qué firma llevan tus repos y la guardará en `.repulgo.json`:

```json
{ "signature": "by Tu Casa", "url": "https://tucasa.dev", "lang": "es" }
```

<a id="accion"></a>
## En acción

### Encuentra lo que la API no ve

![El recorrido falla porque un aviso de cookies tapa el botón Agregar](docs/images/flow-1.png)

La página carga, no hay errores y el diseño pasa en cinco anchos. Pero un aviso tapa el botón y nadie puede pedir. El recorrido usa clics reales, así que lo detecta y el PR no se fusiona.

### Revisa la portada antes de publicarla

![El validador señala campos sin completar, licencia ausente e imágenes que faltan](docs/images/flow-2.png)

El validador lee lo que está en el índice de git, no en tu carpeta. Así encuentra las imágenes que olvidaste agregar y las rutas con mayúsculas cambiadas, que funcionan en Windows y se rompen en GitHub.

<a id="desarrollo"></a>
## Desarrollo

| Ruta | Contenido |
|---|---|
| `skills/repulgo/SKILL.md` | Las reglas que sigue el agente |
| `skills/repulgo/templates/` | README en español e inglés, PR, auto-review y ficha de GitHub |
| `skills/repulgo/scripts/check.py` | Validador de portada, solo biblioteca estándar |
| `skills/repulgo/scripts/flow.mjs` | Recorrido en navegador headless, sin dependencias |
| `examples/pedidos/` | Página de ejemplo con una variante rota a propósito |

Pruebas y validador:

```sh
python -m unittest discover -s tests
python skills/repulgo/scripts/check.py .
```

El ejemplo del navegador necesita dos terminales:

```sh
python -m http.server 8123 -d examples/pedidos
node skills/repulgo/scripts/flow.mjs http://127.0.0.1:8123/ examples/pedidos/flujo.mjs
```

Con `ROTO=1` delante del segundo comando (en PowerShell, `$env:ROTO=1`) verás fallar la variante con el botón tapado.

Los scripts ayudan, pero el ciclo lo sigue el agente leyendo las reglas. Si quieres que GitHub lo haga cumplir, activa también la protección de ramas.

## English

Repulgo is an agent skill that closes every block of work the same way: new branch, PR, self-review, squash merge, delete branch. It walks UI flows in a headless browser before merging, always asks which license you want, and gives all your repos the same README, description, topics and labels. The rules are written in Spanish; the agent answers in your language, and there is an English README template.

Install with `npx skills add visox-tech/repulgo`.

## Licencia y soporte

[MIT](LICENSE). Dudas, errores e ideas: [abre un issue](https://github.com/visox-tech/repulgo/issues) o escribe a [contacto@visox.tech](mailto:contacto@visox.tech).
