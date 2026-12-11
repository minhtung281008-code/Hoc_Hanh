score = int(input().strip())

match score:
    case s if s < 0 or s > 100:
        print("INVALID")
    case s if s >= 90:
        print("A")
    case s if s >= 80:
        print("B")
    case s if s >= 70:
        print("C")
    case s if s >= 60:
        print("D")
    case _:
        print("F")
