import sys

tokens = sys.stdin.read().split()
n = int(tokens[0]) if tokens else 0
if n == 0:
    print("EMPTY")
else:
    nums = [int(x) for x in tokens[1 : 1 + n]]
    seen = set()
    out = []
    for x in nums:
        if x not in seen:
            seen.add(x)
            out.append(str(x))
    print(" ".join(out))
