from html.parser import HTMLParser


class _FirstTableParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self._in_table = False
        self._done_table = False
        self._cell_tag = None
        self._buf = []
        self._row_cells = []
        self._row_is_header = False
        self.headers = []
        self.rows = []

    def handle_starttag(self, tag, attrs):
        t = tag.lower()
        if t == "table" and not self._done_table:
            self._in_table = True
        elif self._in_table:
            if t == "tr":
                self._row_cells = []
                self._row_is_header = False
            elif t in ("th", "td"):
                self._cell_tag = t
                self._buf = []
                if t == "th":
                    self._row_is_header = True

    def handle_data(self, data):
        if self._in_table and self._cell_tag is not None:
            self._buf.append(data)

    def handle_endtag(self, tag):
        t = tag.lower()
        if not self._in_table:
            return
        if t in ("th", "td") and self._cell_tag == t:
            self._row_cells.append("".join(self._buf).strip())
            self._cell_tag = None
            self._buf = []
        elif t == "tr":
            if self._row_cells:
                if self._row_is_header and not self.headers:
                    self.headers = self._row_cells
                elif not self._row_is_header and self.headers:
                    row_dict = {
                        h: (self._row_cells[i] if i < len(self._row_cells) else "")
                        for i, h in enumerate(self.headers)
                    }
                    self.rows.append(row_dict)
            self._row_cells = []
        elif t == "table":
            self._in_table = False
            self._done_table = True


def parse_html_table(html: str):
    parser = _FirstTableParser()
    parser.feed(html)
    return parser.rows
