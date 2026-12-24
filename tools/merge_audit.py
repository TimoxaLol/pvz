import glob, json, collections

rows = []
for p in sorted(glob.glob("parts/*/result.json")):
    s = open(p).read().strip()
    try:
        d = json.loads(s[s.find("{"):s.rfind("}") + 1])
    except Exception:
        d = {"error": "parse", "file": p}
    rows.append(d)
rows.sort(key=lambda x: x.get("frame", 0) if isinstance(x.get("frame"), int) else -1)
open("vision-report.json", "w").write(json.dumps(rows, ensure_ascii=False, indent=1))
c = collections.Counter()
for r in rows:
    for k in ("defects", "floating", "blur", "characters"):
        for v in r.get(k, []) or []:
            c[str(v)] += 1
with open("vision-report.md", "w") as f:
    f.write("# Покадровый разбор v2 (GitHub Actions, %d кадров)\n\n" % len(rows))
    f.write("## Частые дефекты\n\n")
    for k, v in c.most_common(45):
        f.write("- %d× %s\n" % (v, k))
    f.write("\n## По кадрам\n\n")
    for r in rows:
        f.write("### %s (score %s)\n%s\n\n" % (r.get("frame"), r.get("score"), json.dumps(r, ensure_ascii=False)))
print("rows", len(rows))
