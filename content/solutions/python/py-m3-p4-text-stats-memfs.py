def analyze_text_file(txt_path: str) -> dict:
    with open(txt_path, "r", encoding="utf-8") as f:
        text = f.read().replace("\r", "")
    lines = text.splitlines()
    return {
        "lines": len(lines),
        "non_empty_lines": sum(1 for ln in lines if ln.strip()),
        "words": len(text.split()),
        "chars": len(text),
    }
