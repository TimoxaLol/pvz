import json, os, sys, urllib.request, urllib.error, base64, time

path, frame_no = sys.argv[1], sys.argv[2]
b64 = base64.b64encode(open(path, "rb").read()).decode()
prompt = (
    "Ты — строгий арт-директор 3D-анимации. Проанализируй этот кадр вертикального ролика про ночную смену в ПВЗ. "
    "Отвечай по-русски, коротко и конкретно по пунктам: "
    "1) Оценка реалистичности 1–10; 2) Есть ли висящие в воздухе предметы без опоры (назови их); "
    "3) Размыты ли лица/объекты; 4) Детализация персонажей и одежды, разные ли они; "
    "5) Есть ли за стойкой работник в синем жилете и читается ли он; "
    "6) Качество света/теней/материалов; 7) Главные визуальные дефекты, что исправить."
)
body = {
    "model": "openai/gpt-4o",
    "messages": [{"role": "user", "content": [
        {"type": "text", "text": prompt},
        {"type": "image_url", "image_url": {"url": "data:image/jpeg;base64," + b64}},
    ]}],
    "max_tokens": 550,
    "temperature": 0.2,
}
for attempt in range(6):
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
            print("FRAME", frame_no, "HTTP", status, flush=True)
            print(d["choices"][0]["message"]["content"], flush=True)
            break
        except Exception as pe:
            print("retry", attempt, "BADJSON", status, str(pe)[:60], repr(raw[:160]), flush=True)
    except urllib.error.HTTPError as e:
        print("retry", attempt, "HTTP", e.code, e.read().decode()[:160], flush=True)
    except Exception as e:
        print("retry", attempt, repr(e)[:160], flush=True)
    time.sleep(4 + attempt * 5)
