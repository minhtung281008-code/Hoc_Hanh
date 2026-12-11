r, c, k = map(int, input().split())
grid = [list(map(int, input().split())) for _ in range(r)]

best = None
for i in range(r - k + 1):
    for j in range(c - k + 1):
        s = 0
        for di in range(k):
            s += sum(grid[i + di][j : j + k])
        if best is None or s > best:
            best = s

print(best)
