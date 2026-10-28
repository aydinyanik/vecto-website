"""Generate scenes/03-splash/splash.vecto: the Vecto wordmark letters and colorful
primitives thrown into a liquid that a Cloner draws as dots.

Run: python3 scenes/tools/make_splash.py [--out PATH]

Builds on tools/demos/vecto_builder.py from the Vecto repo; fluid, point-cloud and
physics records come from fluid_templates.json (captured from a document the app saved).
"""
from __future__ import annotations

import argparse
import copy
import json
import math
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
VECTO = Path.home() / "Projects" / "Vecto"
sys.path.insert(0, str(VECTO / "tools" / "demos"))
import vecto_builder as vb  # noqa: E402

FT = json.loads((HERE / "fluid_templates.json").read_text())
CUR = FT["current"]


def _current_node(template):
    node = copy.deepcopy(template)
    props = node["properties"]
    for key in [k for k in props if k.startswith(("primitive.", "transform.affine"))]:
        del props[key]
    if "contours" in node:
        node["contours"] = []
    return node


# Swap builder templates for ones the current app saved. 
vb.TEMPLATES = dict(vb.TEMPLATES, primitive=_current_node(CUR["circle"]), path=_current_node(CUR["path"]),
                    fill_entry=CUR["fill_entry"], stroke_entry=CUR["stroke_entry"])

SIZE = 1080
FPS = 30
FRAMES = 180
UNITS_PER_METER = 100

PALETTE = {
    "ink": "#16120E", "vermilion": "#FF4A1C", "cobalt": "#2E4BFF", "magenta": "#F0287E",
    "teal": "#00A896", "violet": "#7B3FF2", "sun": "#FFB000", "lime": "#C4F000",
}

WORDMARK = {
    "V": "M0 0H23L46 57L69 0H91L60 74Q58 80 52 80H40Q34 80 32 74Z",
    "E": "M113 0H174V18H117Q113 18 113 22V31H170V49H113V58Q113 62 117 62H174V80H113Q94 80 94 61V19Q94 0 113 0Z",
    "C": "M198 0H260V18H201Q197 18 197 22V58Q197 62 201 62H260V80H198Q178 80 178 60V20Q178 0 198 0Z",
    "T": "M264 0H343V19H314V80H293V19H264Z",
    "O": "M367 0H410Q430 0 430 20V60Q430 80 410 80H367Q347 80 347 60V20Q347 0 367 0Z"
         "M372 18Q368 18 368 22V58Q368 62 372 62H405Q409 62 409 58V22Q409 18 405 18Z",
}


def letter_contours(d: str, scale: float):
    """Wordmark path -> builder contours centred on the letter's bounding box.
    Quadratic segments become cubic handles (anchor-relative)."""
    tokens = re.findall(r"[MHVLQZ]|-?\d*\.?\d+", d)
    contours, anchors = [], []
    pen = (0.0, 0.0)
    i = 0

    def num():
        nonlocal i
        i += 1
        return float(tokens[i - 1])

    while i < len(tokens):
        cmd = tokens[i]
        i += 1
        if cmd == "M":
            pen = (num(), num())
            anchors = [[pen, None, None]]
        elif cmd in "HVL":
            pen = (num(), pen[1]) if cmd == "H" else (pen[0], num()) if cmd == "V" else (num(), num())
            anchors.append([pen, None, None])
        elif cmd == "Q":
            c = (num(), num())
            end = (num(), num())
            p0 = anchors[-1][0]
            anchors[-1][2] = ((c[0] - p0[0]) * 2 / 3, (c[1] - p0[1]) * 2 / 3)
            anchors.append([end, ((c[0] - end[0]) * 2 / 3, (c[1] - end[1]) * 2 / 3), None])
            pen = end
        elif cmd == "Z":
            if len(anchors) > 1 and anchors[-1][0] == anchors[0][0]:
                anchors[0][1] = anchors[-1][1]
                anchors.pop()
            contours.append(anchors)
    xs = [a[0][0] for c in contours for a in c]
    ys = [a[0][1] for c in contours for a in c]
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    out = []
    for c in contours:
        pts = []
        for (x, y), hin, hout in c:
            sc = lambda h: (h[0] * scale, h[1] * scale) if h else None  # noqa: E731
            pts.append(((x - cx) * scale, (y - cy) * scale, sc(hin), sc(hout)))
        out.append((True, pts))
    return out


def upgrade(value):
    """Bring older builder-template records up to the current format."""
    if isinstance(value, dict):
        if {"position", "value", "in.x", "out.x"} <= value.keys():
            value.setdefault("tangents_linked", True)
        for child in value.values():
            upgrade(child)
    elif isinstance(value, list):
        for child in value:
            upgrade(child)


class SplashDocument(vb.Document):
    def __init__(self):
        super().__init__(seed=0x5A1A, width=SIZE, height=SIZE, fps=FPS, frames=FRAMES)
        self.world = self.uuid()
        self.rigid_bodies: list[dict] = []
        self.fluids: list[dict] = []

    def primitive144(self, name, kind, x, y, fill, props, rotation=0.0):
        node_id = self.uuid()
        node = _current_node(CUR["polygon"])
        p = node["properties"]
        for key in [k for k in p if k.startswith("primitive.")]:
            del p[key]
        p.update(vb.IDENTITY)
        p.update({"transform.position.x": x, "transform.position.y": y,
                  "transform.rotation": rotation, "primitive.kind": kind})
        p.update(props)
        node.update({"id": node_id, "name": name, "parent": None, "children": []})
        node.pop("base_fill", None)
        self.nodes.append(node)
        self.by_id[node_id] = node
        self.roots.append(node_id)
        self.appearances.append({"owner": node_id, "base_entries": [], "style_tags": []})
        self._paint(node_id, fill, None, 0)
        return node_id

    def point_cloud(self, name, x, y, points, fill):
        node_id = self.uuid()
        node = copy.deepcopy(FT["point_cloud"])
        props = node["properties"]
        for key in [k for k in props if k.startswith(("node.clip_children", "generate.output.", "output.geometry"))]:
            del props[key]
        props.update({"transform.position.x": x, "transform.position.y": y})
        encoded = []
        for n, (px, py) in enumerate(points, start=1):
            pt = copy.deepcopy(FT["point"])
            pt.update({"id": self.uuid(), "point_id": n, "position": [px, py]})
            encoded.append(pt)
        node.update({"id": node_id, "name": name, "parent": None, "children": [], "points": encoded})
        self.nodes.append(node)
        self.by_id[node_id] = node
        self.roots.append(node_id)
        self.appearances.append({"owner": node_id, "base_entries": [], "style_tags": []})
        self._paint(node_id, fill, None, 0)
        return node_id

    def body(self, owner, mode="dynamic", density=1.0, friction=0.4, restitution=0.3,
             vx=0.0, vy=0.0, spin=0.0, damping=0.05, tolerance=0.25):
        record = copy.deepcopy(FT["rigid_body"])
        record.update({"id": self.uuid(), "owner": owner, "mode": mode,
                       "physics.density": density, "physics.friction": friction,
                       "physics.restitution": restitution, "physics.velocity_x": vx,
                       "physics.velocity_y": vy, "physics.angular_velocity": spin,
                       "physics.linear_damping": damping, "physics.angular_damping": damping,
                       "physics.collision_tolerance": tolerance,
                       "physics.collision_category": 1, "physics.collision_mask": 65535})
        self.rigid_bodies.append(record)

    def fluid(self, owner, seed_radius, cell_size):
        record = copy.deepcopy(FT["fluid"])
        record.update({"id": self.uuid(), "owner": owner, "display": "particles",
                       "seed_radius": seed_radius, "cell_size": cell_size,
                       "surface_smoothing": 1})
        self.fluids.append(record)

    def to_json(self) -> str:
        doc = json.loads(super().to_json())
        artboard = copy.deepcopy(CUR["artboard"])
        artboard.update({"id": self.artboard, "name": "Splash", "width": SIZE, "height": SIZE,
                         "transparent_background": True, "children": self.roots,
                         "timeline": {"fps": FPS, "start": 0, "end": FRAMES - 1, "shutter_angle": 180}})
        preset = artboard["output_preset"]
        preset["version"] = 6
        preset.setdefault("ffmpeg", {"encoder": "rawvideo", "codec": "rawvideo",
                                     "container": "nut", "bitrate_kbps": 4000})
        for setting in artboard.get("render_settings", []):
            if "request" in setting and "end" in setting["request"]:
                setting["request"]["end"] = FRAMES - 1
        world = copy.deepcopy(FT["world"])
        world.update({"id": self.world, "artboard": self.artboard, "origin_x": SIZE / 2,
                      "origin_y": SIZE / 2, "units_per_meter": UNITS_PER_METER,
                      "gravity_y": 9.81, "start_frame": 0, "tick_rate": 60, "substeps": 4})
        upgrade(doc)
        doc.update({**CUR["top_level"], "schema_version": CUR["schema_version"],
                    "artboards": [artboard], "physics_worlds": [world],
                    "rigid_bodies": self.rigid_bodies, "fluids": self.fluids})
        return json.dumps(doc, separators=(",", ":"), ensure_ascii=False) + "\n"


def build() -> SplashDocument:
    doc = SplashDocument()
    C = PALETTE

    # Invisible static walls just outside the square; the fluid tank is the artboard itself.
    for name, x, y, w, h in (("Floor", SIZE / 2, SIZE + 60, SIZE + 400, 120),
                             ("Wall Left", -60, SIZE / 2 - 600, 120, SIZE + 1400),
                             ("Wall Right", SIZE + 60, SIZE / 2 - 600, 120, SIZE + 1400)):
        wall = doc.rect(name, None, x, y, w, h, fill=None)
        doc.body(wall, mode="static", restitution=0.2)

    # Liquid: a pool across the bottom third. Points closer than seed_radius fill it solid.
    seed = 46.0
    pool = [(x - SIZE / 2, y - SIZE / 2)
            for y in range(int(SIZE * 0.70), SIZE - 20, 60)
            for x in range(50, SIZE - 30, 60)]
    cloud = doc.point_cloud("Liquid", SIZE / 2, SIZE / 2, pool, C["cobalt"])
    doc.fluid(cloud, seed_radius=seed, cell_size=40)

    # Dots: a Cloner places one circle on every fluid particle.
    dots = doc._node("generate", "Liquid Dots", None,
                     {"generate.kind": "cloner", "cloner.distribution": 3,
                      "cloner.point_cloud.reference": cloud, "cloner.point_cloud.density": 1},
                     effector_assignments=[], modifier_field_assignments=[], component_resources=[])
    doc.primitive("Dot", dots, "Circle", 0, 0, 22, 22, fill=C["cobalt"])

    # Letters, thrown in from the upper left and right with a little spin.
    letters = [("V", 170, 150, 2.4, -1.5, 90), ("E", 380, 60, 1.2, -0.5, -60),
               ("C", 560, 210, 0.0, -2.5, 120), ("T", 760, 90, -1.4, -0.8, -80),
               ("O", 930, 180, -2.6, -1.8, 140)]
    for ch, x, y, vx, vy, spin in letters:
        node = doc.path(f"Letter {ch}", None, letter_contours(WORDMARK[ch], 1.6),
                        fill=C["ink"], even_odd=(ch == "O"), x=x, y=y)
        doc.body(node, density=380, vx=vx, vy=vy, spin=spin, tolerance=2.0)

    # Colorful primitives: some float, some sink.
    shapes = [
        ("Ball Sun", "Circle", 90, 380, C["sun"], {"primitive.width": 96, "primitive.height": 96}, 200, 2.0, -3.0, 0),
        ("Star", "Star", 300, 300, C["vermilion"], {"primitive.radius": 70, "primitive.inner_radius": 34,
                                                     "primitive.point_count": 5, "primitive.corner_radius": 6,
                                                     "primitive.inner_corner_radius": 4}, 300, 1.5, -2.0, 160),
        ("Triangle", "Polygon", 640, 40, C["teal"], {"primitive.radius": 62, "primitive.point_count": 3,
                                                       "primitive.corner_radius": 10}, 1600, 0.6, 0.0, -90),
        ("Ball Magenta", "Circle", 860, 330, C["magenta"], {"primitive.width": 70, "primitive.height": 70}, 1800, -2.2, -2.6, 0),
        ("Hexagon", "Polygon", 470, 380, C["violet"], {"primitive.radius": 52, "primitive.point_count": 6,
                                                        "primitive.corner_radius": 8}, 700, 0.3, -3.2, 60),
        ("Pill", "Circle", 1000, 420, C["lime"], {"primitive.width": 120, "primitive.height": 54}, 250, -2.8, -1.0, -120),
    ]
    for name, kind, x, y, fill, props, density, vx, vy, spin in shapes:
        if kind == "Circle":
            node = doc.primitive(name, None, kind, x, y, props["primitive.width"],
                                 props["primitive.height"], fill=fill)
        else:
            node = doc.primitive144(name, kind, x, y, fill, props)
        doc.body(node, density=density, vx=vx, vy=vy, spin=spin)

    rounded = doc.rect("Block", None, 720, 330, 92, 92, fill=C["sun"], radius=18, rotation=20)
    doc.body(rounded, density=500, vx=-0.8, vy=-2.0, spin=90)
    return doc


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default=str(HERE.parent / "03-splash" / "splash.vecto"))
    args = parser.parse_args()
    Path(args.out).write_text(build().to_json(), encoding="utf-8")
    print(args.out)


if __name__ == "__main__":
    main()
