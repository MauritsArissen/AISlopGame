"""Pass native joint palettes through the same four-weight skinning as WGSL.
Contacts during movement are for review (skin folding, grips, clothing).
Intersections at rest in the undeformed control surface are hard failures.
"""
from collections import Counter
import json
from pathlib import Path
import sys
import numpy as np
from mathutils.bvhtree import BVHTree


def audit(source, mount=None):
    data = json.loads(source.read_text())
    points = np.column_stack((data["positions"], np.ones(len(data["positions"]))))
    bind = np.array(data["bind"]).reshape(-1, 4, 4).transpose(0, 2, 1)
    indices, raw = np.array(data["bone"], dtype=np.int64).T
    joints = np.column_stack([(indices >> (5 * j)) & 31 for j in range(4)])
    coded = np.column_stack([((-1 - raw) >> (8 * j)) & 255 for j in range(3)])
    weights = np.column_stack((coded, 255 - coded.sum(axis=1))) / 255.0
    assert np.min(weights) >= 0
    triangles = [(q[0], q[j], q[j + 1]) for q in data["faces"] for j in (1, 2)]
    sets = list(map(set, triangles))
    names = data["groups"]

    # Retain only the BVH for the horse. Compare mounted bodies to the
    # matching frame in the same gait, in actual world units.
    clips = {"ride": "run", "trot": "walk", "fence": "jump"}
    standing_mount = source.stem == "horse"
    active_mount = mount is not None

    def contacts(vertices):
        tree = BVHTree.FromPolygons(vertices.tolist(), triangles, all_triangles=True)
        touched = {}
        for a, b in tree.overlap(tree):
            if a < b and sets[a].isdisjoint(sets[b]):
                pair = "/".join(sorted((names[a // 2], names[b // 2])))
                touched.setdefault(pair, []).append((a, b))
        return touched, tree

    rest, _ = contacts(points[:, :3])
    if rest:
        raise ValueError(f"{source.stem} intersects at bind {list(rest)[:6]}")
    membership = [[] for _ in data["positions"]]
    for name, face in zip(names, data["faces"]):
        for v in face:
            if name not in membership[v]:
                membership[v].append(name)
    totals = {}
    groups = {}
    low = {}
    report = {}
    for key, palette in data["poses"].items():
        matrices = np.array(palette[:len(bind)]).reshape(-1, 4, 4).transpose(0, 2, 1) @ bind
        skin = np.einsum("ni,nijk->njk", weights, matrices[joints])
        vertices = np.einsum("ijk,ik->ij", skin[:, :3], points)
        assert np.isfinite(vertices).all()
        overlap, tree = contacts(vertices)
        hits = Counter({g: len(pairs) for g, pairs in overlap.items()})
        clip = key[:-2]
        if active_mount:
            if standing_mount:
                mount[key] = (tree, names)
            elif clip in clips:
                pair = clips[clip] + key[-2:]
                if pair in mount:
                    horse, coat = mount[pair]
                    ridden = tree.overlap(horse)
                    for a, b in ridden:
                        tag = names[a // 2] + "/horse:" + coat[b // 2]
                        overlap.setdefault(tag, []).append((a, a))
                        hits[tag] += 1
        low[clip] = min(low.get(clip, np.inf), vertices[:, 1].min())
        groups.setdefault(clip, Counter()).update(hits)
        bottom = vertices[:, 1].argmin()
        report[key] = {
            "contacts": dict(hits), "floor": float(vertices[bottom, 1]),
            "low": membership[bottom], "at": vertices[bottom].round(4).tolist(),
            "bounds": {},
        }
        for g, pairs in overlap.items():
            idx = [j for pair in pairs for i in pair for j in triangles[i]]
            limits = points[idx, :3]
            report[key]["bounds"][g] = [limits.min(axis=0).round(3).tolist(), limits.max(axis=0).round(3).tolist()]
        totals[clip] = max(totals.get(clip, (0, "")), (sum(hits.values()), key))
    details = []
    for clip, (n, frame) in sorted(totals.items()):
        group = groups[clip].most_common(1)[0][0] if n else ""
        details.append(f"{frame} {n} {group} {low[clip]:.3f}")
    lowest = min(report, key=lambda k: report[k]["floor"])
    print(source.stem, " | ".join(details), "low", lowest, *report[lowest]["low"], flush=True)
    return report


if __name__ == "__main__":
    folder, *actors = sys.argv[sys.argv.index("--") + 1:]
    mount = {} if "horse" in actors and any(id.startswith(("hero", "armed")) for id in actors) else None
    actors.sort(key=lambda actor: actor != "horse")
    result = {actor: audit(Path(folder) / (actor + ".json"), mount) for actor in actors}
    Path("tmp/motion-report.json").write_text(json.dumps(result, indent=2))
