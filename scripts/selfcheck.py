"""Check static site references from any working directory. No dependencies."""
from collections import Counter
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
from pathlib import Path
import argparse
import os
import re
import json
import shutil
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED


ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--dist", action="store_true", help="Build the static site in dist/")
parser.add_argument("--pack", action="store_true", help="Build dist/ and Yuanhome.zip")
parser.add_argument("--branch", action="store_true", help="Build dist/ and update the local gh/yuanhome branch")
args = parser.parse_args()


class Inventory(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = Counter()
        self.fragments = set()
        self.files = set()
        self.seasons = set()

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if "id" in values:
            self.ids[values["id"]] += 1
        if "data-key" in values:
            self.seasons.add(values["data-key"])
        link = values.get("src") or values.get("href")
        if not link:
            return
        if link.startswith("#"):
            self.fragments.add(link[1:])
        elif ":" not in link:
            self.files.add(link)


inventory = Inventory()
inventory.feed((ROOT / "index.html").read_text(encoding="utf-8-sig"))
app = (ROOT / "app.js").read_text(encoding="utf-8-sig")
errors = []
for name, count in inventory.ids.items():
    if count > 1:
        errors.append(f"Duplicate HTML id {name}")
for name in inventory.fragments - inventory.ids.keys():
    errors.append(f"Missing fragment #{name}")
if inventory.seasons != {"spring", "summer", "autumn", "winter"}:
    errors.append("Expected all four seasons")
life = (ROOT / "life.js").read_text(encoding="utf-8-sig")
views = re.findall(r"view:'([^']+)'", life)
inventory.files.update({"assets/site/views.js", "moments.js"})
textures = (ROOT / "assets/site/prints.js").read_text(encoding="utf-8-sig")
if not views or any(f'"{key}":"data:image/' not in textures for key in views):
    errors.append("Check the journal textures in assets/site/views.js")
for name in inventory.seasons:
    inventory.files.add(f"assets/site/{name}.webp")
tracks = re.findall(r"'([^'\n]+\.mp3)'", app.split("const seasons =")[0])
if not tracks:
    errors.append("Missing local music")
levels = json.loads((ROOT / "scripts/loudness.json").read_text(encoding="utf8"))
if len(tracks) != len(levels):
    errors.append("Playlist and normalized audio count differ")
for i, (song, data) in enumerate(zip(tracks, levels), 1):
    source = "assets/music/BGM/" + song if "/" in song else song
    if data["source"] != source or data["file"] != f"assets/audio/{i:02d}.mp3":
        errors.append(f"Wrong audio mapping for {song}")
    if abs(data["webLUFS"] + 17) > .2 or data["webPeak"] > -1.5:
        errors.append(f"Check loudness or peak of {song}")
    inventory.files.add(data["file"])
inventory.files.update({"index.html", "assets/vendor/three.LICENSE.txt"})
for name in sorted(inventory.files):
    path = ROOT / name
    if not path.resolve().is_relative_to(ROOT) or ".." in Path(name).parts or Path(name).is_absolute():
        errors.append(f"Invalid release path {name}")
        continue
    if not path.is_file() or not path.stat().st_size:
        errors.append(f"Missing or empty file {name}")
node = shutil.which("node")
if node:
    for name in ("app.js", "world.js", "life.js", "moments.js"):
        subprocess.run([node, "--check", str(ROOT / name)], check=True)
if errors:
    raise SystemExit("\n".join(errors))
print(f"OK - {len(inventory.files)} files, {len(views)} journal spreads, {len(tracks)} tracks")

dist = ROOT / "dist"
release = sorted(inventory.files | {".nojekyll"})
if args.dist or args.pack or args.branch:
    if dist.exists():
        if dist.is_symlink() or dist.resolve() != dist or not (dist / ".nojekyll").is_file():
            raise SystemExit("Existing dist is not a generated site. Move it aside first.")
        shutil.rmtree(dist)
    dist.mkdir()
    for name in sorted(inventory.files):
        target = dist / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / name, target)
    # On Pages only the HTML and Three.js need to arrive before the first render.
    html = (dist / "index.html").read_text(encoding="utf8")
    built = datetime.now(timezone(timedelta(hours=8))).replace(microsecond=0)
    html = html.replace('<time id="built"></time>',
                        f'<time id="built" datetime="{built.isoformat()}">构建于 {built:%Y.%m.%d %H:%M:%S}</time>')
    def source(name):
        return (dist / name).read_text(encoding="utf8")
    html = html.replace('<link rel="stylesheet" href="styles.css">', '<style>' + source("styles.css") + '</style>')
    html = html.replace('<link rel="stylesheet" href="assets/site/room.css">', '')
    html = html.replace('<head>', '<head><link rel="preload" as="script" href="assets/vendor/three.min.js">')
    html = html.replace("</head>", "<style>" + source("assets/site/room.css") + "</style></head>")
    scripts = ["assets/site/prints.js", "app.js", "world.js", "life.js"]
    for name in scripts:
        html = html.replace(f'<script defer src="{name}"></script>', '')
    inline = "\n".join(source(name) for name in scripts[:-1])
    inline += "\ndocument.addEventListener('DOMContentLoaded',()=>{\n" + source("life.js") + "\n});"
    if "</script" in inline.lower():
        raise SystemExit("Unsafe inline script terminator")
    html = html.replace("</body>", "<script>" + inline + "</script></body>")
    (dist / "index.html").write_text(html, encoding="utf8")
    (dist / ".nojekyll").touch()
    print(f"Built dist/ ({len(release)} files)")

if args.pack:
    output = ROOT / "Yuanhome.zip"
    with ZipFile(output, "w", ZIP_DEFLATED, compresslevel=2) as archive:
        for name in release:
            archive.write(dist / name, name)
    with ZipFile(output) as archive:
        if archive.testzip():
            raise SystemExit("ZIP integrity check failed")
    print(f"Created {output.name} ({output.stat().st_size / 1024**2:.1f} MiB)")

if args.branch:
    # Use a temporary Git index so releases never touch the working branch or staged files.
    def git(*params):
        return subprocess.check_output(["git", *params], cwd=ROOT, encoding="utf-8").strip()

    ref = "refs/heads/gh/yuanhome"
    if git("branch", "--show-current") != "main":
        raise SystemExit("Run --branch on main.")
    if git("status", "--porcelain"):
        raise SystemExit("Commit source changes on main before creating a release.")
    parent = git("for-each-ref", "--format=%(objectname)", ref)
    with TemporaryDirectory(dir=ROOT, prefix=".dist-") as temp:
        env = dict(os.environ, GIT_INDEX_FILE=str(Path(temp) / "index"))
        command = ["git", "--git-dir=" + git("rev-parse", "--absolute-git-dir"),
                   "--work-tree=" + str(dist), "-c", "core.autocrlf=false"]
        subprocess.run(command + ["add", "-f", "--", "."], cwd=dist, env=env, check=True)
        tree = subprocess.check_output(command + ["write-tree"], cwd=dist, env=env, text=True).strip()
    if sorted(git("ls-tree", "-r", "--name-only", tree).splitlines()) != release:
        raise SystemExit("Unexpected files in release tree")
    if parent and git("rev-parse", parent + "^{tree}") == tree:
        print("gh/yuanhome already matches dist/")
    else:
        parents = ["-p", parent] if parent else []
        commit = git("commit-tree", tree, *parents, "-m", "Publish Yuanhome " + git("rev-parse", "--short", "HEAD"))
        git("update-ref", ref, commit, parent or "0" * len(commit))
        print("Updated local gh/yuanhome at " + commit[:10])
