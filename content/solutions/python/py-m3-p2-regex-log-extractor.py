import re

LOG_PATTERN = re.compile(
    r"^\[(?P<timestamp>\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\]\s+"
    r"(?P<level>ERROR|CRITICAL)\s+"
    r"\(code=(?P<code>\d+)\):\s+(?P<message>.+)$"
)


def extract_error_logs(log_text: str):
    results = []
    for raw_line in log_text.splitlines():
        m = LOG_PATTERN.match(raw_line.strip())
        if m:
            results.append(
                {
                    "timestamp": m.group("timestamp"),
                    "level": m.group("level"),
                    "code": int(m.group("code")),
                    "message": m.group("message").strip(),
                }
            )
    return results
