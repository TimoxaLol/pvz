import json, sys, urllib.request, urllib.error, time, os, base64

idx = int(sys.argv[1])
path = sys.argv[2]
b64 = base64.b64encode(open(path, "rb").read()).decode()
prompt = (
    "Ты — строгий арт-директор 3D-анимации для TikTok. Проанализируй этот кадр вертикального ролика "
    "про ночную смену в пункте выдачи ПВЗ. Верни ТОЛЬКО JSON без markdown: "
    '{"frame":IDX,"score":1..10,"defects":["..."],"floating":["..."],"blur":["..."],'
    '"characters":["..."],"camera":"...","light":"...","fix":"..."}. '
    "Проверь конкретно: 1) висят ли в воздухе предметы без опоры/руки; 2) размыты ли лица, персонажи, предметы "
    "из-за глобального depth-of-field или низкого разрешения; 3) однотипность персонажей (одинаковые чёрные волосы, "
    "одинаковая одежда, отсутствие деталей); 4) есть ли за стойкой работник ПВЗ Артём и читается ли он; "
    "5) насколько неподвижна/скучна камера; 6) реалистичность света, теней, материалов; "
    "7) любые некрасивые, мультяшные или нереалистичные артефакты. Будь конкретным, называй объекты. Отвечай по-русски."
)
body = {
    "model": "openai/gpt-4o-mini",
    "messages": [{"role": "user", "content": [
        {"type": "text", "text": prompt.replace("IDX", str(idx))},
        {"type": "image_url", "image_url": {"url": "data:image/jpeg;base64," + b64}},
    ]}],
    "max_tokens": 700,
    "temperature": 0.2,
}
for attempt in range(8):
    try:
        req = urllib.request.Request(
            "https://models.github.ai/inference/chat/completions",
            data=json.dumps(body).encode(),
            headers={"Authorization": "Bearer " + os.environ["TOKEN"], "Content-Type": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read().decode()
            status = r.status
        try:
            d = json.loads(raw)
            txt = d["choices"][0]["message"]["content"]
        except Exception as pe:
            print("retry", idx, attempt, "BADJSON", status, str(pe)[:60], raw[:300], flush=True)
            time.sleep(3 + attempt * 3)
            continue
        open("result.json", "w").write(txt)
        print("OK frame", idx, txt[:200], flush=True)
        break
    except urllib.error.HTTPError as e:
        print("retry", idx, attempt, "HTTP", e.code, e.read().decode()[:200], flush=True)
        time.sleep(2 + attempt * 3)
    except Exception as e:
        print("retry", idx, attempt, str(e)[:160], flush=True)
        time.sleep(2 + attempt * 3)
else:
    open("result.json", "w").write(json.dumps({"frame": idx, "error": "rate_limited"}))
