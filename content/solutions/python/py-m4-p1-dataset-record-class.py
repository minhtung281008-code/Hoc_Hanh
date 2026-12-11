class DatasetRecord:
    def __init__(self, record_id: str, value: float, label: str = "unlabeled"):
        self.record_id = str(record_id).strip()
        self.value = float(value)
        cleaned_label = str(label).strip()
        self.label = cleaned_label if cleaned_label else "unlabeled"

    def is_valid(self) -> bool:
        return bool(self.record_id) and self.value >= 0.0

    def normalized(self, scale: float) -> float:
        if scale <= 0:
            raise ValueError("scale must be positive")
        return round(self.value / scale, 4)

    def to_dict(self) -> dict:
        return {
            "record_id": self.record_id,
            "value": self.value,
            "label": self.label,
        }
