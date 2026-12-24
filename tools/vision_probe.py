import json, os, urllib.request, urllib.error, base64, sys

path = sys.argv[1]
b64 = base64.b64encode(open(path, "rb").read()).decode()
print("image bytes", len(base64.b64decode(b64)))
for model in ["openai/gpt-4o-mini", "openai/gpt-4o", "microsoft/phi-4-multimodal-instruct", "meta/llama-3.2-11b-vision-instruct"]:
    body = {
        "model": model,
        "messages": [{"role": "user", "content": [
            {"type": "text", "text": "Назови 3 предмета на этом кадре, коротко."},
            {"type": "image_url", "image_url": {"url": "data:image/jpeg;base64," + b64}},
        ]}],
        "max_tokens": 150,
    }
    req = urllib.request.Request(
        "https://models.github.ai/inference/chat/completions",
        data=json.dumps(body).encode(),
        headers={"Authorization": "Bearer " + os.environ["TOKEN"], "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            print(model, "HTTP", r.status, r.read().decode()[:400], flush=True)
    except urllib.error.HTTPError as e:
        print(model, "HTTP", e.code, e.read().decode()[:400], flush=True)
    except Exception as e:
        print(model, "ERR", repr(e)[:300], flush=True)
