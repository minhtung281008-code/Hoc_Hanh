import re
import sys

line = sys.stdin.readline().rstrip("\r\n").lower()
slug = re.sub(r"[^a-z0-9]+", "-", line).strip("-")
print(slug if slug else "empty")
