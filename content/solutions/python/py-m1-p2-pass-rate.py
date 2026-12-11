import sys

tokens = sys.stdin.read().split()
if not tokens:
    print("0.00")
else:
    n = int(tokens[0])
    if n <= 0:
        print("0.00")
    else:
        scores = [float(x) for x in tokens[1 : 1 + n]]
        passed = sum(1 for s in scores if s >= 5.0)
        rate = (passed / n) * 100.0
        print(f"{rate:.2f}")
