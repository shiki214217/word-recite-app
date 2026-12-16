# 把《2025四级词汇闪过》PDF（左半页单词、右半页释义的双栏表格）提取为 App 可导入的 JSON 词库。
# 用法：python scripts/extract-pdf-vocab.py <input.pdf> <output.json>
import csv
import json
import re
import sys
import unicodedata
from pathlib import Path

import pdfplumber

ROOT = Path(__file__).resolve().parent.parent

# PDF 字体把部分简体字映射成 CJK 部首补充区字符，而 NFKC 不处理这些字符；逐一还原
RADICAL_FIX = {
    "⻋": "车", "⻓": "长", "⻛": "风", "⻅": "见", "⺠": "民",
    "⻝": "食", "⻜": "飞", "⻔": "门", "⻢": "马", "⻆": "角",
    "⻥": "鱼", "⻘": "青", "⻩": "黄", "⻣": "骨", "⻤": "鬼",
    "⻦": "鸟", "⻚": "页", "⻬": "齐", "⻮": "齿", "⻨": "麦",
    "⻉": "贝", "⻰": "龙", "㬵": "胶",
}


def clean_text(s: str) -> str:
    # PDF 字体编码把部分汉字映射到康熙部首/兼容汉字（如 ⽐→比、⼈→人），逐字做 NFKC 还原
    out = []
    for ch in str(s or ""):
        o = ord(ch)
        if 0x2E80 <= o <= 0x2FDF:
            ch = unicodedata.normalize("NFKC", ch)
        ch = RADICAL_FIX.get(ch, ch)
        if ch in ("\u00a0", "\u3000"):
            ch = " "
        out.append(ch)
    text = "".join(out)
    text = re.sub(r"[ \t]+", " ", text)
    return text.strip()


def extract_pdf(pdf_path: Path):
    entries = []  # (num, word, meaning)
    problems = []
    with pdfplumber.open(str(pdf_path)) as pdf:
        total_pages = len(pdf.pages)
        for pi, page in enumerate(pdf.pages, 1):
            words = page.extract_words(keep_blank_chars=False, use_text_flow=False)
            if not words:
                continue
            height = page.height or 842
            words = [w for w in words if 95 <= w["top"] <= height - 60]

            def is_num(w):
                return re.fullmatch(r"\d+", w["text"]) is not None

            # 左栏：序号 + 单词
            left_nums = [w for w in words if w["x0"] < 60 and is_num(w)]
            left_words = [w for w in words if 60 <= w["x0"] <= 270]
            page_entries = {}
            for nw in left_nums:
                n = int(nw["text"])
                ny = (nw["top"] + nw["bottom"]) / 2
                near = [
                    w
                    for w in left_words
                    if abs((w["top"] + w["bottom"]) / 2 - ny) <= 14
                ]
                near.sort(key=lambda w: w["x0"])
                word = clean_text(" ".join(w["text"] for w in near))
                # 跨行断词（air- conditioning）去掉连字符后的空格
                word = re.sub(r"-\s+", "-", word)
                page_entries[n] = {"word": word, "meaning": ""}
                if not word:
                    problems.append(f"p{pi} #{n}: 左侧单词为空")

            # 右栏：序号 + 释义行
            right_nums = [w for w in words if 280 <= w["x0"] < 340 and is_num(w)]
            meaning_words = [w for w in words if w["x0"] >= 390]
            # 按 y 聚合成视觉行
            lines = []
            for w in sorted(meaning_words, key=lambda w: (round(w["top"], 0), w["x0"])):
                cy = (w["top"] + w["bottom"]) / 2
                if lines and abs(cy - lines[-1]["cy"]) <= 4:
                    lines[-1]["tokens"].append(w)
                else:
                    lines.append({"cy": cy, "tokens": [w]})
            num_centers = [
                (int(nw["text"]), (nw["top"] + nw["bottom"]) / 2) for nw in right_nums
            ]
            meanings = {n: [] for n, _ in num_centers}
            for ln in lines:
                if not num_centers:
                    continue
                n, _ = min(num_centers, key=lambda t: abs(t[1] - ln["cy"]))
                toks = sorted(ln["tokens"], key=lambda w: w["x0"])
                text = clean_text(" ".join(t["text"] for t in toks))
                if text:
                    meanings[n].append((ln["cy"], text))
            for n, parts in meanings.items():
                parts.sort(key=lambda t: t[0])
                text = "\n".join(p[1] for p in parts).strip()
                if n not in page_entries:
                    problems.append(f"p{pi} #{n}: 右侧序号没有对应左侧单词")
                    continue
                page_entries[n]["meaning"] = text
                if not text:
                    problems.append(f"p{pi} #{n}: 右侧释义为空")

            # 合并左/右栏中出现的编号
            for n in sorted(set(page_entries) | set(meanings)):
                if n not in page_entries:
                    page_entries[n] = {"word": "", "meaning": "\n".join(p[1] for p in sorted(meanings[n]))}
            for n in sorted(page_entries):
                entries.append((n, page_entries[n]["word"], page_entries[n]["meaning"]))
        return entries, problems, total_pages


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
    out, seen = [], set()
    for part in str(exchange or "").split("/"):
        if ":" not in part:
            continue
        code, val = part.split(":", 1)
        label = EXCHANGE_LABELS.get(code.strip())
        val = val.strip()
        if not label or not val or val.lower() == word.lower():
            continue
        key = (label, val.lower())
        if key in seen:
            continue
        seen.add(key)
        out.append(f"{label} {val}")
    return " · ".join(out)


def fmt_phonetic(raw: str) -> str:
    p = str(raw or "").strip().replace("ә", "ə").replace("'", "ˈ").replace(":", "ː")
    if not p:
        return ""
    if p.startswith("/") and p.endswith("/"):
        return p
    return f"/{p}/"


def load_ecdict():
    cache = ROOT / ".cache" / "ecdict.csv"
    db = {}
    if not cache.exists():
        return db
    with open(cache, newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            db.setdefault(r["word"].strip().lower(), r)
    return db


def main():
    if len(sys.argv) < 3:
        raise SystemExit("用法：python scripts/extract-pdf-vocab.py <input.pdf> <output.json>")
    pdf_path = Path(sys.argv[1])
    out_path = Path(sys.argv[2])
    entries, problems, total_pages = extract_pdf(pdf_path)
    print(f"pages={total_pages} entries={len(entries)}")
    if problems:
        print("problems:", len(problems))
        for p in problems[:20]:
            print(" ", p)
    # 检查编号与重复
    nums = [n for n, _, _ in entries]
    print("num range:", min(nums), max(nums), "unique:", len(set(nums)))
    seen = {}
    dupes = []
    for n, w, m in entries:
        k = w.lower()
        if k in seen:
            dupes.append((n, w, seen[k]))
        else:
            seen[k] = n
    print("duplicate words:", len(dupes), dupes[:10])

    db = load_ecdict()
    # 合并重复单词（PDF 里 march/March、may/May 等重复出现）：释义合并去重，保留首条拼写
    merged = {}
    order = []
    for n, w, m in sorted(entries, key=lambda x: x[0]):
        if not w:
            continue
        key = w.lower()
        if key not in merged:
            merged[key] = {"word": w, "meaning": m, "nums": [n]}
            order.append(key)
        else:
            old = merged[key]
            lines = old["meaning"].split("\n")
            for line in m.split("\n"):
                if line.strip() and line.strip() not in [x.strip() for x in lines]:
                    lines.append(line)
            old["meaning"] = "\n".join(x for x in lines if x.strip())
            old["nums"].append(n)
    print("merged unique words:", len(order))

    words = []
    no_dict = 0
    for key in order:
        item = merged[key]
        w, m = item["word"], item["meaning"]
        r = db.get(w.lower())
        phonetic = fmt_phonetic(r.get("phonetic", "")) if r else ""
        if not r:
            no_dict += 1
        forms = fmt_forms(r.get("exchange", ""), w) if r else ""
        words.append(
            {
                "word": w,
                "phonetic": phonetic,
                "meaning": m,
                "example": "",
                "forms": forms,
                "synonyms": "",
            }
        )
    print(f"out words={len(words)} not_in_ecdict={no_dict}")
    data = {"name": "2025四级词汇闪过", "words": words}
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print("wrote", out_path)


if __name__ == "__main__":
    main()
