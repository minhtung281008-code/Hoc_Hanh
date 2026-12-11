from collections import deque


class RollingStatsTracker:
    def __init__(self, window_size: int):
        if window_size <= 0:
            raise ValueError("window_size must be positive")
        self._buf = deque(maxlen=window_size)

    def add(self, value: float) -> None:
        self._buf.append(float(value))

    def count(self) -> int:
        return len(self._buf)

    def mean(self):
        if not self._buf:
            return None
        return sum(self._buf) / len(self._buf)

    def max_val(self):
        if not self._buf:
            return None
        return max(self._buf)
