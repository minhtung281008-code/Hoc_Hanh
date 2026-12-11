import re


def top_k_words(text: str, k: int):
    if k <= 0:
        return []
    words = re.findall(r"[a-zA-Z]+", text.lower())
    counts = {}
    for w in words:
        counts[w] = counts.get(w, 0) + 1
    ranked = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
    return [[w, c] for w, c in ranked[:k]]
