# 生成 200 词的示例词库（原有 38 词 + 新增 162 词），音标/释义取自本地 ECDICT，
# 例句为人工编写的简单例句。运行：python scripts/gen-sample-deck.py
import csv
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXAMPLES = {
    "accept": "She decided to accept the job offer.",
    "access": "Students can access the library database from home.",
    "accurate": "Please give me an accurate report of the accident.",
    "adapt": "It takes time to adapt to a new environment.",
    "adjust": "You can adjust the seat to make yourself comfortable.",
    "admire": "I really admire her courage and patience.",
    "advance": "We should book the tickets in advance.",
    "advantage": "Living near the school has a big advantage.",
    "afford": "I can't afford a new car right now.",
    "afraid": "Don't be afraid of making mistakes.",
    "agriculture": "Agriculture is still important in many countries.",
    "allow": "My parents allow me to stay up late on weekends.",
    "analyze": "Scientists analyze the data to find patterns.",
    "ancient": "We visited an ancient city with a long history.",
    "announce": "The school will announce the results next week.",
    "annual": "The company holds an annual meeting every December.",
    "anxious": "She felt anxious before the exam.",
    "apologize": "You should apologize to him for being late.",
    "appeal": "The new policy appeals to young people.",
    "apply": "He plans to apply for a scholarship.",
    "appreciate": "I really appreciate your help.",
    "approach": "We need a new approach to solve this problem.",
    "appropriate": "Wear appropriate clothes for the interview.",
    "approve": "My parents approve of my study plan.",
    "argue": "The two sides argue about the cost.",
    "arrange": "Let's arrange a meeting for tomorrow morning.",
    "assume": "Don't assume that everyone agrees with you.",
    "attach": "Please attach your photo to the application form.",
    "attempt": "He made an attempt to climb the mountain.",
    "attitude": "A positive attitude helps you learn faster.",
    "attract": "The beautiful scenery attracts many tourists.",
    "audience": "The audience clapped loudly at the end of the show.",
    "available": "The book is available in the school library.",
    "avoid": "Try to avoid eating too much sugar.",
    "balance": "It is important to balance work and rest.",
    "behave": "The children behaved well at the party.",
    "belief": "She has a strong belief in herself.",
    "belong": "These books belong to the school library.",
    "brave": "The brave firefighter saved the child.",
    "brief": "He gave a brief introduction to the topic.",
    "calm": "Try to stay calm during the interview.",
    "cancel": "We had to cancel the trip because of the rain.",
    "capable": "She is capable of finishing the task alone.",
    "capture": "The photo captures the beauty of the sunset.",
    "cause": "Careless driving can cause serious accidents.",
    "celebrate": "We celebrate the Spring Festival with our family.",
    "certain": "I am certain that he will keep his promise.",
    "character": "Honesty is an important part of a person's character.",
    "choose": "You can choose any book you like.",
    "claim": "He claims that he saw the whole thing.",
    "client": "The client was satisfied with our service.",
    "climate": "The climate here is warm and wet all year round.",
    "collect": "My brother likes to collect old stamps.",
    "combine": "The course combines theory with practice.",
    "comfort": "Her kind words brought me great comfort.",
    "command": "The officer gave the command to start the march.",
    "communicate": "We can communicate with friends online.",
    "community": "Everyone in the community helped clean the park.",
    "compare": "Compare the two pictures and find the differences.",
    "compete": "Thirty students will compete for the prize.",
    "complete": "Please complete the form before you leave.",
    "complex": "The problem is more complex than it looks.",
    "concentrate": "Turn off your phone so you can concentrate on studying.",
    "concern": "Air pollution is a major concern for the city.",
    "conclude": "The study concluded that exercise improves sleep.",
    "condition": "The old house is still in good condition.",
    "conduct": "The teacher asked us to conduct an experiment.",
    "confirm": "Please confirm your seat by email.",
    "conflict": "They tried to solve the conflict peacefully.",
    "confuse": "The similar spellings often confuse learners.",
    "connect": "This bridge connects the two villages.",
    "conscious": "She was conscious of the danger ahead.",
    "consider": "You should consider your parents' advice.",
    "consist": "The team consists of five students.",
    "constant": "The constant noise made it hard to sleep.",
    "contain": "This box contains old letters and photos.",
    "continue": "Let's continue the discussion after lunch.",
    "contribute": "Everyone can contribute to protecting the environment.",
    "control": "He lost control of the car on the icy road.",
    "convince": "She tried to convince me to join the club.",
    "cooperate": "The two companies agreed to cooperate on the project.",
    "courage": "It takes courage to admit your mistakes.",
    "create": "The artist used paper to create a beautiful bird.",
    "creative": "She is a creative writer with many fresh ideas.",
    "culture": "Food is an important part of Chinese culture.",
    "damage": "The storm caused serious damage to the crops.",
    "debate": "We had a debate about online learning.",
    "decide": "They decided to go hiking this weekend.",
    "declare": "The government declared the area a national park.",
    "decrease": "The number of smokers has decreased in recent years.",
    "define": "It is hard to define happiness in one sentence.",
    "degree": "She received her degree from a famous university.",
    "demand": "The demand for clean energy is growing.",
    "describe": "Can you describe what happened that night?",
    "deserve": "You deserve a rest after all that work.",
    "design": "The building was designed by a young architect.",
    "desire": "He has a strong desire to travel the world.",
    "despite": "Despite the rain, they continued the game.",
    "develop": "Reading helps develop your imagination.",
    "differ": "The two answers differ in the last step.",
    "direct": "There is a direct train to the airport.",
    "discover": "Scientists discovered a new kind of insect.",
    "discuss": "Let's discuss the problem after class.",
    "display": "The museum displays ancient Chinese art.",
    "distance": "The school is within walking distance of my home.",
    "divide": "Please divide the cake into eight equal pieces.",
    "doubt": "I have no doubt that she will succeed.",
    "effort": "Your effort will pay off in the end.",
    "emotion": "Music can express strong emotion.",
    "employ": "The factory employs more than 500 workers.",
    "enable": "The new tool enables us to work faster.",
    "energy": "Solar energy is clean and renewable.",
    "engage": "He strongly engaged the audience in his speech.",
    "enough": "We don't have enough time to finish the project.",
    "ensure": "Please ensure that the door is locked.",
    "environment": "We should protect the environment for future generations.",
    "equal": "Everyone should have equal opportunities in education.",
    "escape": "The bird escaped from the cage.",
    "establish": "The club was established in 1998.",
    "estimate": "Experts estimate that the work will take two weeks.",
    "event": "The sports event attracted thousands of people.",
    "evidence": "There is no evidence that he broke the window.",
    "exact": "Can you tell me the exact time of the meeting?",
    "examine": "The doctor examined the patient carefully.",
    "exist": "Such a custom still exists in some villages.",
    "expand": "The company plans to expand its business overseas.",
    "expect": "We expect the train to arrive at six.",
    "experience": "The trip gave me a new experience of village life.",
    "expert": "She is an expert in computer science.",
    "express": "Words cannot express how grateful I am.",
    "extend": "They plan to extend the library opening hours.",
    "familiar": "I am familiar with this song.",
    "famous": "The city is famous for its beautiful gardens.",
    "favor": "Could you do me a favor and open the window?",
    "feature": "The main feature of the phone is its long battery life.",
    "figure": "The figure in the picture looks like my teacher.",
    "finance": "He studies finance at the university.",
    "flexible": "My working hours are flexible.",
    "force": "The wind was so strong that it forced us to stay inside.",
    "forget": "Don't forget to bring your dictionary.",
    "fortune": "He made a fortune by selling tea.",
    "freedom": "Birds enjoy the freedom of the sky.",
    "frequent": "Frequent practice makes perfect.",
    "function": "The main function of the heart is to pump blood.",
    "gain": "You will gain a lot from reading this book.",
    "gather": "The students gathered in the hall for the lecture.",
    "general": "In general, the plan is practical.",
    "goal": "My goal this term is to improve my English.",
    "gradual": "There has been a gradual change in the weather.",
    "grant": "The school granted him a scholarship.",
    "guard": "The guard at the gate checked our tickets.",
    "habit": "Reading before bed is a good habit.",
    "handle": "She knows how to handle difficult problems.",
    "hesitate": "Don't hesitate to ask me if you have questions.",
    "honest": "He is an honest man who never tells lies.",
    "honor": "It is a great honor to speak at the ceremony.",
    "humor": "He has a good sense of humor.",
    "identify": "Police were able to identify the man from the photo.",
    "ignore": "You shouldn't ignore the teacher's advice.",
    "imagine": "Imagine what life would be like without the internet.",
    "impact": "The internet has a great impact on our daily life.",
    "imply": "Her silence seemed to imply that she disagreed.",
}


def fmt_phonetic(raw: str) -> str:
    p = raw.strip().replace("ә", "ə").replace("'", "ˈ").replace(":", "ː")
    if not p:
        return ""
    if p.startswith("/") and p.endswith("/"):
        return p
    return f"/{p}/"


def fmt_meaning(translation: str) -> str:
    lines = [ln.strip() for ln in re.split(r"\\n|\n", translation) if ln.strip()]
    # 只取第一条释义行（去掉 [网络]/[经] 等专业或网络释义行）
    first = ""
    for ln in lines:
        if ln.startswith("[") and "]" in ln:
            continue
        first = ln
        break
    if not first:
        first = lines[0] if lines else ""
    # 最多保留前 3 个义项
    parts = [p.strip() for p in re.split(r"[,，]", first) if p.strip()]
    if len(parts) > 3:
        head = parts[0]
        m = re.match(r"^([a-zA-Z]+\.?)\s+(.*)$", head)
        if m:
            parts = [m.group(1) + " " + m.group(2)] + parts[1:3]
        else:
            parts = parts[:3]
    text = "；".join(parts)
    text = re.sub(r"^a\.\s+", "adj. ", text)
    text = re.sub(r"^ad\.\s+", "adv. ", text)
    return text.strip().rstrip("；,，")


EXCHANGE_LABELS = {
    "p": "过去式",
    "d": "过去分词",
    "i": "现在分词",
    "3": "第三人称单数",
    "s": "复数",
    "r": "比较级",
    "t": "最高级",
    "0": "原形",
}


def fmt_forms(exchange: str, word: str) -> str:
    out = []
    seen = set()
    for part in str(exchange or "").split("/"):
        if ":" not in part:
            continue
        code, val = part.split(":", 1)
        label = EXCHANGE_LABELS.get(code.strip())
        val = val.strip()
        if not label or not val:
            continue
        if val.lower() == word.lower():
            continue
        key = (label, val.lower())
        if key in seen:
            continue
        seen.add(key)
        out.append(f"{label} {val}")
    return " · ".join(out)


def fetch_synonyms(word: str) -> str:
    out = []
    try:
        url = "https://api.datamuse.com/words?rel_syn=" + urllib.parse.quote(word) + "&max=10"
        req = urllib.request.Request(url, headers={"User-Agent": "word-app-build/1.0"})
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        for item in data if isinstance(data, list) else []:
            s = str(item.get("word") or "").strip()
            if not s or s.lower() == word.lower():
                continue
            if s not in out:
                out.append(s)
            if len(out) >= 6:
                break
    except Exception as e:  # 离线时留空，App 运行时可联网再补
        print(f"  synonyms {word}: {e}")
    if not out:
        try:
            url = "https://api.dictionaryapi.dev/api/v2/entries/en/" + urllib.parse.quote(word)
            req = urllib.request.Request(url, headers={"User-Agent": "word-app-build/1.0"})
            with urllib.request.urlopen(req, timeout=8) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            for entry in data if isinstance(data, list) else []:
                for m in entry.get("meanings") or []:
                    for s in m.get("synonyms") or []:
                        if s and s.lower() != word.lower() and s not in out:
                            out.append(s)
                    for d in m.get("definitions") or []:
                        for s in d.get("synonyms") or []:
                            if s and s.lower() != word.lower() and s not in out:
                                out.append(s)
            out = out[:6]
        except Exception as e:
            print(f"  synonyms(fallback) {word}: {e}")
    return ", ".join(out)


def main():
    src = ROOT / "src" / "sample-deck.json"
    data = json.loads(src.read_text(encoding="utf-8"))
    existing = {w["word"].lower(): w for w in data["words"]}
    missing = [w for w in EXAMPLES if w not in existing]
    with open(ROOT / ".cache" / "ecdict.csv", newline="", encoding="utf-8") as f:
        db = {r["word"]: r for r in csv.DictReader(f)}
    for w in missing:
        r = db.get(w)
        if not r:
            raise SystemExit(f"ECDICT 缺少单词: {w}")
        phonetic = fmt_phonetic(r["phonetic"])
        meaning = fmt_meaning(r["translation"])
        if not phonetic or not meaning:
            raise SystemExit(f"词条字段不完整: {w} {phonetic!r} {meaning!r}")
        existing[w] = {
            "word": w,
            "phonetic": phonetic,
            "meaning": meaning,
            "example": EXAMPLES[w],
        }
    for key, w in existing.items():
        r = db.get(w["word"])
        if r is not None:
            w["forms"] = fmt_forms(r.get("exchange", ""), w["word"])
        else:
            w.setdefault("forms", "")
        if not w.get("synonyms"):
            w["synonyms"] = fetch_synonyms(w["word"])
            print(f"  synonyms {w['word']}: {w['synonyms'] or '（无）'}")
    words = [existing[k] for k in sorted(existing)]
    if len(words) != 200:
        raise SystemExit(f"期望 200 词，实际 {len(words)}")
    lines = ["{", f'  "name": {json.dumps(data["name"], ensure_ascii=False)},', '  "words": [']
    for i, w in enumerate(words):
        comma = "," if i < len(words) - 1 else ""
        lines.append("    " + json.dumps(w, ensure_ascii=False) + comma)
    lines.append("  ]")
    lines.append("}")
    src.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"wrote {len(words)} words, added {len(missing)}")


if __name__ == "__main__":
    main()
