import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent / "skills" / "repulgo"
CHECK = SKILL / "scripts" / "check.py"
IMAGES = ["logo-light.svg", "logo-dark.svg", "cover.png", "flow-1.png", "flow-2.png"]


class CheckTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.repo = Path(tmp.name)
        self.git("init", "-q")
        (self.repo / "docs/images").mkdir(parents=True)
        for name in IMAGES:
            (self.repo / "docs/images" / name).write_bytes(b"x")
        self.write("LICENSE", "MIT")
        self.config(signature="by Casa", lang="es")
        self.readme = self.fill("es")

    def git(self, *args):
        subprocess.run(["git", "-C", str(self.repo), *args], check=True, capture_output=True)

    def write(self, path, text):
        (self.repo / path).write_text(text, encoding="utf-8")

    def config(self, **values):
        self.write(".repulgo.json", json.dumps(values))

    def fill(self, lang):
        text = (SKILL / f"templates/README.{lang}.md").read_text(encoding="utf-8")
        return text.replace("{{signature}}", "by Casa").replace("{{", "").replace("}}", "")

    def run_check(self, readme=None):
        self.write("README.md", self.readme if readme is None else readme)
        self.git("add", "--", ".")
        result = subprocess.run([sys.executable, str(CHECK), str(self.repo)], capture_output=True)
        return result.returncode, (result.stdout + result.stderr).decode("utf-8")

    def assertFails(self, message, readme=None):
        code, output = self.run_check(readme)
        self.assertEqual(code, 1, output)
        self.assertIn(message, output)

    def test_plantilla_completa(self):
        code, output = self.run_check()
        self.assertEqual(code, 0, output)
        self.assertIn("5 imágenes", output)

    def test_plantilla_en_ingles(self):
        self.config(signature="by Casa", lang="en")
        code, output = self.run_check(self.fill("en"))
        self.assertEqual(code, 0, output)

    def test_sin_firma_configurada(self):
        self.config(lang="es")
        self.assertEqual(self.run_check(self.readme.replace("by Casa", ""))[0], 0)

    def test_campos_sin_completar(self):
        self.assertFails("{{producto}}", self.readme + "{{producto}}")

    def test_falta_la_firma(self):
        self.assertFails("by Casa", self.readme.replace("by Casa", ""))

    def test_falta_una_seccion(self):
        self.assertFails("En acción", self.readme.replace("## En acción", "## Otra"))

    def test_mayusculas_en_la_ruta(self):
        self.assertFails("Cover.png", self.readme.replace("cover.png", "Cover.png"))

    def test_imagen_vacia(self):
        (self.repo / "docs/images/cover.png").write_bytes(b"")
        self.assertFails("Imagen vacía")

    def test_falta_licencia(self):
        (self.repo / "LICENSE").unlink()
        self.assertFails("LICENSE")

    def test_configuracion_invalida(self):
        self.write(".repulgo.json", "{")
        self.assertFails("JSON")

    def test_sin_readme(self):
        self.git("add", "--", "LICENSE")
        result = subprocess.run([sys.executable, str(CHECK), str(self.repo)], capture_output=True)
        self.assertEqual(result.returncode, 1)


class SkillTest(unittest.TestCase):
    def test_archivos_citados_existen(self):
        import re
        text = (SKILL / "SKILL.md").read_text(encoding="utf-8")
        cited = set(re.findall(r"(?:templates|scripts)/[\w.-]+\w", text))
        self.assertGreaterEqual(len(cited), 6)
        self.assertEqual([c for c in cited if not (SKILL / c).is_file()], [])


if __name__ == "__main__":
    unittest.main()
