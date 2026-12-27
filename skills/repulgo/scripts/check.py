#!/usr/bin/env python3
"""Comprueba en el índice de git que el README sigue la portada de la casa.

Uso: python check.py [REPO]
No mira los píxeles: las imágenes hay que abrirlas.
"""
import json
import re
import subprocess
import sys
from urllib.parse import unquote

SECTIONS = {
    "es": ["## Inicio rápido", "## En acción", "## Desarrollo", "## Licencia y soporte"],
    "en": ["## Quick start", "## In action", "## Development", "## License and support"],
}


def git(repo, *args):
    return subprocess.run(["git", "-C", repo, *args], capture_output=True, check=True).stdout.decode("utf-8")


def check(repo):
    """Devuelve (errores, cantidad de imágenes locales)."""
    files = set(git(repo, "ls-files", "-z").split("\0")) - {""}
    if "README.md" not in files:
        return ["README.md no está en el índice de git"], 0
    text = git(repo, "show", ":README.md")
    errors = []

    config = {}
    if ".repulgo.json" in files:
        try:
            config = json.loads(git(repo, "show", ":.repulgo.json"))
        except ValueError as error:
            errors.append(f".repulgo.json no es JSON válido: {error}")
    lang = config.get("lang", "es")
    if lang not in SECTIONS:
        errors.append(f"Idioma no soportado en .repulgo.json: {lang}")
        lang = "es"

    lines = text.splitlines()
    errors += [f"Falta la sección «{s[3:]}»" for s in SECTIONS[lang] if s not in lines]
    if "prefers-color-scheme: dark" not in text:
        errors.append("Falta el logo para tema oscuro")
    signature = config.get("signature")
    if signature and signature not in text:
        errors.append(f"Falta la firma «{signature}»")
    if fields := sorted(set(re.findall(r"\{\{[^{}]+\}\}", text))):
        errors.append("Campos sin completar: " + ", ".join(fields))
    if not any(f.upper().startswith(("LICENSE", "LICENCE", "COPYING")) for f in files):
        errors.append("Falta el archivo LICENSE")

    found = re.findall(r"!\[[^\]]*\]\(<?([^)>\s]+)[^)]*\)|(?:src|srcset)=\"([^\"\s]+)", text)
    images = {unquote(a or b).removeprefix("./") for a, b in found}
    images = {i for i in images if not re.match(r"(?:https?:)?//|data:", i)}
    for image in sorted(images):
        if image not in files:
            errors.append(f"Imagen fuera del índice (revisa mayúsculas): {image}")
        elif int(git(repo, "cat-file", "-s", f":{image}")) == 0:
            errors.append(f"Imagen vacía: {image}")
    if len(images) < 5:
        errors.append(f"Hay {len(images)} imágenes locales; se esperan dos logos, portada y dos capturas")
    return errors, len(images)


def main():
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8")
    repo = sys.argv[1] if len(sys.argv) > 1 else "."
    try:
        errors, images = check(repo)
    except subprocess.CalledProcessError as error:
        sys.exit("git falló: " + error.stderr.decode("utf-8", "replace").strip())
    if errors:
        print(f"Portada incompleta · {len(errors)} por corregir")
        for error in errors:
            print("  ✗ " + error)
        sys.exit(1)
    print(f"Portada completa · {images} imágenes en el índice. Ahora ábrelas y míralas.")


if __name__ == "__main__":
    main()
