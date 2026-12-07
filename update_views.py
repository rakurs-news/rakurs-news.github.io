import json
import os
import urllib.parse
import urllib.request

# Токен берём из секрета репозитория
TOKEN = os.environ.get("METRIKA_TOKEN", "")
if not TOKEN:
    raise SystemExit("METRIKA_TOKEN is empty: set the secret METRIKA_TOKEN in repo settings")

# Одинарные кавычки для фильтра собираем через chr(39),
# чтобы в файле не было ни одного символа апострофа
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
for row in data.get("data", []):
    u = row["dimensions"][0]["name"]
    # из полного адреса вида https://site.ru/news/xxx.html достаём путь /news/xxx.html
    if "//" in u:
        path = "/" + u.split("//", 1)[-1].split("/", 1)[-1]
    else:
        path = u if u.startswith("/") else "/" + u
    out[path] = out.get(path, 0) + int(float(row["metrics"][0]))

json.dump(out, open("views.json", "w"), ensure_ascii=False, indent=1)
print("Pages:", len(out))
