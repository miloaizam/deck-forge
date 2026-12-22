"""Arma el tablero de coherencia visual con lo que dejo `pnpm run capturas`.

Escribe en capturas/salida/tablero/ la pagina y sus archivos: dos laminas con
los recortes (una por tema), las capturas en un paquete por tema y tamano, y
datos.json con las diferencias, las variantes de cada pieza y donde se usa cada
componente. Se ve con `python3 -m http.server --directory capturas/salida/tablero`.
"""

import base64
import collections
import io
import json
import os
import re
import shutil
from concurrent.futures import ThreadPoolExecutor
from functools import cache
from pathlib import Path

from PIL import Image

from diferencias import DIFERENCIAS

AQUI = Path(__file__).parent
FOTOS = AQUI.parent / "salida"
SALIDA = FOTOS / "tablero"
SRC = AQUI.parent.parent / "src"
# Las capturas van a 1,5 px por px de la pagina (deviceScaleFactor).
ESCALA = 1.5
ANCHO_FOTO = {"escritorio": 1440, "telefono": 618}

FAMILIAS = {
    "boton": "Botones",
    "campo": "Campos de texto",
    "titulo": "Títulos",
    "caja": "Tarjetas, paneles y cajas",
    "pastilla": "Pastillas y contadores",
    "carta": "Cartas",
}

# Los tokens del tema oscuro, para que una firma diga «panel» y no tres numeros.
COLORES = {
    "42, 35, 66": "line", "27, 23, 48": "panel", "21, 18, 31": "surface",
    "237, 233, 247": "ink", "154, 147, 181": "muted", "167, 139, 250": "accent",
    "124, 58, 237": "violeta", "36, 27, 69": "accent-soft", "248, 113, 113": "danger",
    "251, 191, 36": "warning", "52, 211, 153": "success", "255, 255, 255": "blanco",
    "217, 165, 32": "dorado", "220, 38, 38": "rojo", "252, 211, 77": "errata",
    "139, 92, 246": "violeta claro",
}


@cache
def imagen(nombre):
    return Image.open(FOTOS / f"{nombre}.png").convert("RGB")


@cache
def medidas(nombre):
    return json.loads((FOTOS / f"{nombre}.json").read_text())


def con_margen(e, margen, minimo, maximo, alto):
    ancho = min(max(e["w"] + 2 * margen, minimo), maximo)
    return [e["x"] - margen, e["y"] - margen, ancho, min(e["h"] + 2 * margen, alto)]


class Lamina:
    """Los recortes en una sola imagen por tema, en la misma posicion en las dos."""

    def __init__(self):
        self.piezas = []

    def suma(self, nombre, caja):
        x, y, w, h = caja
        x, y, i = max(0, x), max(0, y), imagen(nombre)
        w, h = min(w, i.width / ESCALA - x), min(h, i.height / ESCALA - y)
        assert w > 0 and h > 0, f"recorte fuera de {nombre}: {caja}"
        self.piezas.append((nombre, [round(v * ESCALA) for v in (x, y, w, h)]))
        return len(self.piezas) - 1

    def guarda(self):
        ancho = max([1900, *(c[2] for _, c in self.piezas)])
        x = y = fila = 0
        pos = []
        for _, (_, _, w, h) in self.piezas:
            if x + w > ancho:
                x, y, fila = 0, y + fila + 6, 0
            pos.append([x, y, w, h])
            x, fila = x + w + 6, max(fila, h)
        for tema in ("dark", "light"):
            o = Image.new("RGB", (ancho, y + fila))
            for (nombre, (a, b, w, h)), (px, py, _, _) in zip(self.piezas, pos):
                foto = imagen(nombre.replace("--dark--", f"--{tema}--"))
                o.paste(foto.crop((a, b, a + w, b + h)), (px, py))
            o.save(SALIDA / f"piezas-{tema}.webp", quality=86, method=4)
        return dict(W=ancho, H=y + fila, pos=pos)


def recorte(lamina, vista, ancho, donde):
    nombre = f"{vista}--dark--{ancho}"
    if isinstance(donde, tuple):
        familia, texto, cual, *resto = donde
        hallados = [
            e for e in medidas(nombre)["elementos"]
            if e["familia"] == familia and re.search(texto, e["texto"])
        ]
        assert hallados, f"{vista}: no hay {familia} «{texto}». ¿Cambio la vista?"
        donde = con_margen(hallados[cual], *resto)
    return lamina.suma(nombre, donde)


def legible(firma):
    firma = re.sub(r"rgb\((\d+, \d+, \d+)\)", lambda m: COLORES.get(m[1], m[1]), firma)
    firma = re.sub(r"(oklab|rgba)\([^)]*\)", "tinte", firma)
    firma = firma.replace("radio 33554400", "redondo").replace("radio 999", "redondo")
    firma = re.sub(r"(\d+\.\d)\d+px", r"\1px", firma)
    return firma.replace(" · normal", "").replace(" · none", "").replace("nada", "sin fondo")


def variantes(lamina):
    """Cada forma distinta de una pieza, cuantas veces sale y en que vistas."""
    fotos = [medidas(f.stem) for f in sorted(FOTOS.glob("*--dark--escritorio.json"))]
    salida = []
    for familia, titulo in FAMILIAS.items():
        grupos = {}
        for d in fotos:
            tope = imagen(f"{d['vista']}--dark--escritorio").height / ESCALA
            for e in d["elementos"]:
                if e["familia"] != familia:
                    continue
                g = grupos.setdefault(
                    e["firma"], dict(vistas=[], piezas=collections.Counter(), foto=None)
                )
                g["piezas"][e["pieza"]] += 1
                if d["vista"] not in g["vistas"]:
                    g["vistas"].append(d["vista"])
                if g["foto"] is None and e["y"] >= 0 and e["y"] + min(e["h"], 200) < tope:
                    g["foto"] = (d["vista"], e)
        lista = []
        for firma, g in sorted(grupos.items(), key=lambda x: -x[1]["piezas"].total()):
            if g["foto"] is None:
                continue
            vista, e = g["foto"]
            caja = con_margen(e, 8, 60, 400, 190)
            lista.append(dict(
                f=legible(firma), n=g["piezas"].total(), v=g["vistas"],
                p=[p for p, _ in g["piezas"].most_common(3) if p],
                m=g["piezas"][None] > 0,
                r=lamina.suma(f"{vista}--dark--escritorio", caja),
            ))
        salida.append(dict(t=titulo, l=lista))
    return salida


def usos():
    """Que paginas alcanzan a cada componente, siguiendo los imports."""
    archivos = [f for f in SRC.rglob("*.ts*") if ".test." not in f.name]

    def resuelve(f, modulo):
        if modulo.startswith("@/"):
            base = SRC / modulo[2:]
        elif modulo.startswith("."):
            base = Path(os.path.normpath(f.parent / modulo))
        else:
            return None
        for fin in (".tsx", ".ts", "/index.ts"):
            if (p := Path(f"{base}{fin}")).exists():
                return p
        return None

    grafo = {}
    for f in archivos:
        s = f.read_text()
        # Los `import type` no pintan nada.
        modulos = [
            m for tipo, m in re.findall(r'import\s+(type\s)?[^;]*?from\s+"([^"]+)"', s) if not tipo
        ] + re.findall(r'import\("([^"]+)"\)', s)
        grafo[f] = {r for m in modulos if (r := resuelve(f, m))}

    def alcanza(*desde):
        vistos, pila = set(), list(desde)
        while pila:
            for y in grafo.get(pila.pop(), ()):
                if y not in vistos:
                    vistos.add(y)
                    pila.append(y)
        return vistos

    app = SRC / "app"
    rutas = {
        "/" + str(f.parent.relative_to(app)).replace("(app)/", "").strip("."): alcanza(f)
        for f in archivos if f.name == "page.tsx"
    }
    rutas["todas (layout)"] = alcanza(app / "layout.tsx", app / "(app)/layout.tsx")
    rutas["errores"] = alcanza(app / "not-found.tsx", app / "error.tsx")
    return [
        dict(
            n=c.stem, f=f"src/{c.relative_to(SRC)}",
            r=sorted(r for r, a in rutas.items() if c in a),
            d=sorted(str(f.relative_to(SRC)) for f in archivos if c in grafo[f]),
        )
        for c in sorted((SRC / "components").rglob("*.tsx"))
    ]


def capturas():
    """Un paquete JSON por tema y tamano: el artifact no admite tantos archivos."""
    vistas, paquetes = {}, collections.defaultdict(dict)

    def convierte(f):
        vista, tema, ancho = f.stem.split("--")
        i = Image.open(f).convert("RGB")
        w = ANCHO_FOTO[ancho]
        i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS)
        b = io.BytesIO()
        i.save(b, "webp", quality=74, method=4)
        return vista, tema, ancho, i.size, base64.b64encode(b.getvalue()).decode()

    with ThreadPoolExecutor(8) as hilos:
        for vista, tema, ancho, medida, dato in hilos.map(convierte, sorted(FOTOS.glob("*.png"))):
            vistas.setdefault(vista, {})[ancho] = medida
            paquetes[f"v-{tema}-{ancho}.json"][vista] = dato
    for nombre, paquete in paquetes.items():
        (SALIDA / nombre).write_text(json.dumps(paquete))
    return vistas


def main():
    if not any(FOTOS.glob("*.png")):
        raise SystemExit("No hay capturas: corre antes `pnpm run capturas`.")
    SALIDA.mkdir(exist_ok=True)
    lamina = Lamina()
    difs = [
        {**d, "recortes": [[r, recorte(lamina, *q)] for r, *q in d.get("recortes", [])]}
        for d in DIFERENCIAS
    ]
    var = variantes(lamina)
    datos = dict(**lamina.guarda(), dif=difs, var=var, vistas=capturas(), uso=usos())
    (SALIDA / "datos.json").write_text(json.dumps(datos, ensure_ascii=False))
    shutil.copy(AQUI / "index.html", SALIDA)
    print(f"{len(difs)} diferencias, {len(datos['vistas'])} vistas -> {SALIDA}")


if __name__ == "__main__":
    main()
