#!/usr/bin/env python3
"""Build word-timed captions from whisper.cpp token JSON for the spliced narration:
   roger[0:72.40] + jack[0:7.1575] at 72.40 + roger[77.90:end] at 79.5575
Whisper.cpp's -ml 1 emits subword tokens: a leading space starts a new word,
a token without one continues the previous word. Zero-length tokens still carry
a letter (e.g. ' П' 'В' 'З' = ПВЗ), so give them a minimal display window.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JACK_AT = 72.40
JACK_DUR = 7.1575
ROGER_CUT_END = 77.90
ROGER_B_AT = JACK_AT + JACK_DUR
SHIFT = ROGER_B_AT - ROGER_CUT_END  # +1.6575 s


def words_from(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    out = []
    for seg in data["transcription"]:
        for tok in seg["tokens"]:
            raw = tok["text"]
            if not raw or raw.startswith("[_"):
                continue
            s = tok["offsets"]["from"] / 1000.0
            e = tok["offsets"]["to"] / 1000.0
            if out and s < out[-1]["e"]:
                s = out[-1]["e"]
            if e <= s:
                e = s + 0.04
            has_space = raw[0].isspace()
            clean = raw.strip()
            if not clean:
                continue
            if clean in ".,!?:;—-«»()":
                if out:
                    out[-1]["w"] += clean
                    out[-1]["e"] = max(out[-1]["e"], e)
                continue
            if not has_space and out:
                out[-1]["w"] += clean
                out[-1]["e"] = max(out[-1]["e"], e)
            else:
                out.append({"w": clean, "s": round(s, 3), "e": round(e, 3)})
    return out


roger = words_from(ROOT / "audio/roger.json")
jack = words_from(ROOT / "audio/jack.json")

words = [dict(w) for w in roger if w["e"] <= 72.40]
words += [{"w": w["w"], "s": round(w["s"] + JACK_AT, 3), "e": round(w["e"] + JACK_AT, 3)} for w in jack]
words += [{"w": w["w"], "s": round(w["s"] + SHIFT, 3), "e": round(w["e"] + SHIFT, 3)} for w in roger if w["s"] >= ROGER_CUT_END]

# Fix a few whisper.cpp mis-spellings in the displayed captions only
FIX = {
    "Неспередней,": "Не спереди,",
    "куху": "к уху",
    "Доставчик,": "Доставщик,",
    "кот": "код",
    "Кот": "Код",
}
for w in words:
    if w["w"] in FIX:
        w["w"] = FIX[w["w"]]

words.sort(key=lambda w: w["s"])
(ROOT / "src/words.json").write_text(json.dumps(words, ensure_ascii=False, indent=0), encoding="utf-8")
print(f"{len(words)} words -> src/words.json")
print("first:", " ".join(w["w"] for w in words[:20]))
print("whisper:", " ".join(w["w"] for w in words if JACK_AT <= w["s"] < ROGER_B_AT))
print("last:", " ".join(w["w"] for w in words[-20:]))
