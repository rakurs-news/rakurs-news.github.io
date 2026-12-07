import json
import os
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

TOKEN = os.environ.get("METRIKA_TOKEN", "")
if not TOKEN:
    raise SystemExit("METRIKA_TOKEN is empty: set the secret METRIKA_TOKEN in repo settings")

Q = chr(39)
FILTER = "ym:pv:URL=@" + Q + "/news/" + Q

params = {
    "ids": "114055466",
    "metrics": "ym:pv:pageviews",
    "dimensions": "ym:pv:URL",
    "filters": FILTER,
    "date1": "2025-01-01",
    "date2": "today",
    "limit": "10000",
}

api = "https://api-metrika.yandex.net/stat/v1/data?" + urllib.parse.urlencode(params)

try:
    req = urllib.request.Request(api, headers={"Authorization": "OAuth " + TOKEN})
    with urllib.request.urlopen(req) as resp:
        data = json.load(resp)
except Exception as e:
    body = ""
    if hasattr(e, "read"):
        try:
            body = e.read().decode("utf-8", "ignore")
        except Exception:
            pass
    raise SystemExit("Metrika API error: " + str(e) + " " + body)

if data.get("errors"):
    raise SystemExit("Metrika API error: " + json.dumps(data["errors"], ensure_ascii=False))

out = {}

# Сначала берём ВСЕ страницы из sitemap — с нулями.
# Так новые статьи появляются в списке сразу после публикации.
try:
    SITE = "https://rakurs-news.github.io"
    sm = urllib.request.urlopen(SITE + "/sitemap.xml", timeout=30).read()
    root = ET.fromstring(sm)
    ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    for loc in root.findall(".//s:loc", ns):
        u = (loc.text or "").strip()
        if "/news/" in u:
            path = "/" + u.split("//", 1)[-1].split("/", 1)[-1]
            out.setdefault(path, 0)
    print("Sitemap pages:", len(out))
except Exception as e:
    print("Sitemap warning (продолжаем без него):", e)

# Поверх — реальные просмотры из Метрики
for row in data.get("data", []):
    u = row["dimensions"][0]["name"]
    if "//" in u:
        path = "/" + u.split("//", 1)[-1].split("/", 1)[-1]
    else:
        path = u if u.startswith("/") else "/" + u
    out[path] = out.get(path, 0) + int(float(row["metrics"][0]))

json.dump(out, open("views.json", "w"), ensure_ascii=False, indent=1)
print("Pages:", len(out))
