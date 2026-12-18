#!/usr/bin/env python3
import json
import re
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "research" / "Alicante Doc.md"
OUTPUT = ROOT / "assets" / "articles.js"

MONTHS = (
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
)

WORD_FIXES = {
    "tbe": "the",
    "tbis": "this",
    "tbat": "that",
    "witb": "with",
    "bave": "have",
    "baid": "said",
    "wben": "when",
    "wbere": "where",
    "bim": "him",
    "bis": "his",
    "bimself": "himself",
    "tbeir": "their",
    "tbey": "they",
    "thia": "this",
    "tiiat": "that",
    "cbarles": "Charles",
    "leadviile": "Leadville",
    "leadvilio": "Leadville",
    "leadvllle": "Leadville",
    "leadvtlle": "Leadville",
    "alicaotc": "Alicante",
    "alicanteand": "Alicante and",
    "alicanteare": "Alicante are",
    "alicantewas": "Alicante was",
    "alicantewill": "Alicante will",
    "alicantewith": "Alicante with",
    "alicantedistrict": "Alicante district",
    "alicantemine": "Alicante mine",
    "alicantestation": "Alicante station",
    "alicanteyesterday": "Alicante yesterday",
    "denvcr": "Denver",
    "bio": "Rio",
    "kail": "Rail",
    "tray": "way",
    "kio": "Rio",
    "grando": "Grande",
    "rio": "Rio",
    "grande": "Grande",
    "kokomo": "Kokomo",
    "breckenridge": "Breckenridge",
    "frisco": "Frisco",
    "fremont": "Fremont",
    "galena": "galena",
    "postoffice": "post office",
    "postofflce": "post office",
    "postofnee": "post office",
    "poHtoflloc": "post office",
    "snowbound": "snow-bound",
}

PHRASE_FIXES = [
    (r"\bDenver and Bio Grande Kail tray\b", "Denver and Rio Grande railway"),
    (r"\bDenver and Klo Grande\b", "Denver and Rio Grande"),
    (r"\bDenver and Kio Grande\b", "Denver and Rio Grande"),
    (r"\bDenver and South Park traiDS\b", "Denver and South Park trains"),
    (r"\bBird's Kye\b", "Bird's Eye"),
    (r"\bBird\u2019s Kye\b", "Bird's Eye"),
    (r"\bRocky mountains dosing\b", "Rocky Mountains during"),
    (r"\bBookies daring\b", "Rockies during"),
    (r"\bhead rills\b", "Leadville"),
    (r"\bAlienate\b", "Alicante"),
    (r"\bAlicante\s*,?\s*Feb\.", "Alicante, Feb."),
    (r"\bWlountatous\b", "mountainous"),
    (r"\bGIANT PowbEK\b", "giant powder"),
    (r"\bHercules powder\b", "Hercules powder"),
    (r"\bLawi\s*\.\s*Orncx\b", "Land Office"),
    (r"\bLEAnvtLut\b", "Leadville"),
    (r"\bBegleter\b", "Register"),
    (r"\bBecelrar\b", "Receiver"),
]

TOPIC_RULES = [
    ("Mining", ("mine", "mining", "galena", "ore", "lode", "shaft", "smelter", "placer", "patent", "claim")),
    ("Railroad & Travel", ("railroad", "railway", "train", "locomotive", "passengers", "travelers", "denver and rio grande", "denver and south park")),
    ("Weather", ("snow", "storm", "blockade", "slide", "frozen", "freeze", "winter")),
    ("Law & Land", ("land office", "deed", "patent", "application", "precinct", "court", "arbitration")),
    ("Crime & Accidents", ("foul play", "murder", "robbery", "explosion", "fatal", "death", "body", "burned")),
    ("Mail & Post Office", ("mail", "post office", "postoffice", "postmaster")),
]


def strip_markdown_links(value: str) -> str:
    value = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", value)
    return value


def parse_header(header: str) -> dict:
    clean = header.replace(" IIIF issue link", "").strip()
    date_match = re.search(rf"({'|'.join(MONTHS)})\s+\d{{1,2}},\s+\d{{4}}", clean)
    date_text = date_match.group(0) if date_match else ""
    date_iso = ""
    if date_text:
      date_iso = datetime.strptime(date_text, "%B %d, %Y").date().isoformat()

    before_date = clean[: date_match.start()].rstrip(" ,") if date_match else clean
    parts = [part.strip() for part in before_date.split(",") if part.strip()]
    newspaper = parts[0] if parts else before_date
    issue_detail = ", ".join(parts[1:])

    return {
        "sourceLabel": clean,
        "newspaper": newspaper,
        "issueDetail": issue_detail,
        "date": date_text,
        "dateIso": date_iso,
    }


def article_text(block: str) -> str:
    text_match = re.search(r"(?ms)^### Text\s*(.*?)^### Persistent Link", block)
    if not text_match:
        return ""
    lines = []
    for line in text_match.group(1).splitlines():
        stripped = line.strip()
        if not stripped:
            lines.append("")
            continue
        if stripped.startswith("[") and "](" in stripped:
            continue
        lines.append(stripped)
    value = "\n".join(lines)
    value = strip_markdown_links(value)
    value = value.replace("\\", "")
    value = re.sub(r"\n{3,}", "\n\n", value)
    return value.strip()


def clean_text(value: str) -> str:
    value = value.replace("\u2014", "-")
    value = value.replace("\u2013", "-")
    value = value.replace("\u2018", "'").replace("\u2019", "'")
    value = value.replace("\u201c", '"').replace("\u201d", '"')
    value = value.replace("\u2022", "-")
    value = value.replace("\u00a6", " ")
    value = value.replace("_", "")
    value = value.replace("\\", "")
    value = value.replace("|", " ")
    value = re.sub(r"([A-Za-z])-\\s+([a-z])", r"\1\2", value)
    value = re.sub(r"([a-z])([A-Z])", r"\1 \2", value)
    value = re.sub(r"\s+([,.;:!?])", r"\1", value)
    value = re.sub(r"([,.;:!?])([A-Za-z])", r"\1 \2", value)
    value = re.sub(r"\s{2,}", " ", value)
    value = re.sub(r"\s*\n\s*", "\n\n", value)

    for pattern, replacement in PHRASE_FIXES:
        value = re.sub(pattern, replacement, value, flags=re.IGNORECASE)

    def fix_word(match):
        word = match.group(0)
        replacement = WORD_FIXES.get(word.lower())
        if not replacement:
            return word
        if word.isupper():
            return replacement.upper()
        if word[:1].isupper():
            return replacement[:1].upper() + replacement[1:]
        return replacement

    value = re.sub(r"\b[A-Za-z][A-Za-z']*\b", fix_word, value)
    value = re.sub(r"\bRio Grande Rail way\b", "Rio Grande Railway", value)
    value = re.sub(r"\bLeadville smelters\b", "Leadville smelters", value)
    value = re.sub(r"\bAlicante\s+(district|mine|station)\b", lambda m: "Alicante " + m.group(1), value, flags=re.IGNORECASE)
    value = re.sub(r"\n{3,}", "\n\n", value)
    return value.strip()


def clean_title(value: str) -> str:
    value = value.replace("\\", "").replace("_", "").strip(" .")
    value = re.sub(r"\s+", " ", value)
    replacements = {
        "OUll MINGS": "OUR MINES",
        "ALIO . VNTE MINING DISTRICT": "ALICANTE MINING DISTRICT",
        "liAHD OFFICE": "LAND OFFICE",
        "COUKTTPRECINCTS": "COUNTY PRECINCTS",
        "C 0 U 3 TY PRECINCTS": "COUNTY PRECINCTS",
        "DEEDS FILED YESTEBDAY": "DEEDS FILED YESTERDAY",
        "Stiimiir Ai >| tlicaUoi& Ko . <> 57": "Mining Application No. 557",
    }
    for bad, good in replacements.items():
        value = value.replace(bad, good)
    value = re.sub(r"\bALIO\s*\.\s*VNTE\b", "ALICANTE", value, flags=re.IGNORECASE)
    value = re.sub(r"\bMINGS\b", "MINES", value, flags=re.IGNORECASE)
    value = re.sub(r"\s+([,.;:!?])", r"\1", value)
    return value or "Untitled"


def summarize(value: str) -> str:
    one_line = re.sub(r"\s+", " ", value).strip()
    lower = one_line.lower()
    if "alicante" in lower:
        hit = lower.index("alicante")
        start = max(0, hit - 110)
        end = min(len(one_line), hit + 260)
        if start:
            start = one_line.find(" ", start)
        summary = one_line[start:end].strip(" ,.;:-")
        if start:
            summary = "... " + summary
        if end < len(one_line):
            summary = summary.rstrip(" ,.;:-") + "..."
    else:
        sentences = re.split(r"(?<=[.!?])\s+", one_line)
        summary = " ".join(sentences[:2]).strip()
    if len(summary) > 270:
        summary = summary[:267].rsplit(" ", 1)[0] + "..."
    return summary


def topics_for(title: str, text: str) -> list[str]:
    haystack = f"{title} {text}".lower()
    topics = [name for name, needles in TOPIC_RULES if any(needle in haystack for needle in needles)]
    return topics or ["Town Record"]


def parse() -> list[dict]:
    source = SOURCE.read_text()
    blocks = [block for block in re.split(r"(?m)^# ", source) if block.strip()]
    articles = []
    for index, block in enumerate(blocks, start=1):
        lines = block.splitlines()
        metadata = parse_header(lines[0])
        title_match = re.search(r"(?m)^##\s+(.+?)\s*$", block)
        title = clean_title(title_match.group(1).strip() if title_match else "Untitled")
        persistent = re.search(r"https://www\.coloradohistoricnewspapers\.org/\?a=d\\?&d=([A-Za-z0-9.-]+)", block)
        issue_pdf = re.search(r"\[PDF of this issue \(([^)]+)\)\]\((https://www\.coloradohistoricnewspapers\.org/[^)]+)\)", block)
        raw = article_text(block)
        cleaned = clean_text(raw)
        article_id = persistent.group(1) if persistent else f"article-{index}"
        url = f"https://www.coloradohistoricnewspapers.org/?a=d&d={article_id}" if persistent else ""
        articles.append({
            "id": article_id,
            "index": index,
            "title": title,
            **metadata,
            "url": url,
            "issuePdfUrl": issue_pdf.group(2) if issue_pdf else "",
            "issuePdfSize": issue_pdf.group(1) if issue_pdf else "",
            "topics": topics_for(title, cleaned),
            "summary": summarize(cleaned),
            "cleanText": cleaned,
            "rawOcr": raw,
        })
    return sorted(articles, key=lambda item: (item["dateIso"], item["newspaper"], item["title"]))


def main() -> None:
    articles = parse()
    payload = json.dumps(articles, indent=2, ensure_ascii=True)
    OUTPUT.write_text("window.ALICANTE_ARTICLES = " + payload + ";\n")
    print(f"Wrote {len(articles)} articles to {OUTPUT}")


if __name__ == "__main__":
    main()
