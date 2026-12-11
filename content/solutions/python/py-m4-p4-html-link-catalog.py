from html.parser import HTMLParser
from urllib.parse import urldefrag, urljoin, urlparse


class _LinkExtractor(HTMLParser):
    def __init__(self, base_url: str):
        super().__init__()
        self._base_url = base_url
        self._seen = set()
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() != "a":
            return
        href = None
        for k, v in attrs:
            if k.lower() == "href":
                href = v
                break
        if not href or not href.strip():
            return
        resolved = urljoin(self._base_url, href.strip())
        clean_url, _ = urldefrag(resolved)
        parsed = urlparse(clean_url)
        if parsed.scheme in ("http", "https") and clean_url not in self._seen:
            self._seen.add(clean_url)
            self.links.append(clean_url)


def extract_valid_links(html: str, base_url: str):
    parser = _LinkExtractor(base_url)
    parser.feed(html)
    return parser.links
