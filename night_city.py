"""Night City - an interactive ANSI firework show. Python 3.9+, no packages.

    python night_city.py

Space fires a shell. 1-5 select a shape. A toggles auto, P pauses, Q quits.
For a still in plain text, use --frame. For more detail, shrink the terminal font.
"""
import contextlib
import math
import os
import random
import shutil
import sys
import time

ESC = "\x1b["
PI = math.pi
TAU = math.tau
BRIGHT = (213, 87, 221, 183, 121, 203)
MID = (205, 45, 214, 141, 49, 197)
FAINT = (125, 31, 130, 61, 30, 89)
BULBS = (51, 141, 215, 213, 189, 222)
TYPES = ("MIX", "BLOOM", "RINGS", "HEART", "WILLOW")
INK = {i: f"{ESC}38;5;{i}m" for i in range(256)}


@contextlib.contextmanager
def keyboard():
    """Read one key without affecting the user's terminal after exit."""
    if os.name == "nt":
        import ctypes
        import msvcrt
        from ctypes import wintypes
        kernel = ctypes.windll.kernel32
        kernel.GetStdHandle.restype = wintypes.HANDLE
        kernel.GetConsoleMode.argtypes = [wintypes.HANDLE, ctypes.POINTER(wintypes.DWORD)]
        kernel.SetConsoleMode.argtypes = [wintypes.HANDLE, wintypes.DWORD]
        handle = kernel.GetStdHandle(-11)
        mode = wintypes.DWORD()
        changed = bool(kernel.GetConsoleMode(handle, ctypes.byref(mode)))
        if changed:
            kernel.SetConsoleMode(handle, mode.value | 4)

        def read():
            if not msvcrt.kbhit():
                return ""
            ch = msvcrt.getwch()
            if ch in ("\x00", "\xe0"):
                msvcrt.getwch()
                return ""
            return ch.lower()
        try:
            yield read
        finally:
            if changed:
                kernel.SetConsoleMode(handle, mode.value)
    else:
        import select
        import termios
        import tty
        handle = sys.stdin.fileno()
        original = termios.tcgetattr(handle)
        try:
            tty.setcbreak(handle)

            def read():
                if select.select([sys.stdin], [], [], 0)[0]:
                    return os.read(handle, 1).decode("ascii", errors="ignore").lower()
                return ""
            yield read
        finally:
            termios.tcsetattr(handle, termios.TCSADRAIN, original)


class Night:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.bank = int(h * .745)
        self.t = 0.
        self.mode, self.auto, self.paused = 0, True, False
        self.next = .12
        self.shots = []
        self.sky = [[(" ", 17)] * w for _ in range(h)]
        self.city = {}
        self.lights = []
        self.scenery()
        for u, v, kind, color, age in ((.28, .34, 1, 1, .44), (.51, .25, 1, 0, .65),
                                       (.74, .31, 2, 2, .48)):
            self.shoot(u, v, kind, color, age)

    def scenery(self):
        rand = random.Random(72)
        w, h, bank = self.w, self.h, self.bank
        for _ in range(w * bank // 20):
            self.sky[rand.randrange(bank)][rand.randrange(w)] = (
                rand.choice("..'..+"), rand.choice((60, 61, 98, 147)))
        for x in range(0, w, 2):
            for y in range(bank - rand.randint(1, max(2, h // 8)), bank):
                self.city[x, y] = (rand.choice(".:|"), 54)

        x = -1
        while x < w:
            bw = rand.randrange(4, max(6, w // 15))
            dist = abs(x / w - .5) * 2
            height = int((.1 + .12 * dist + .115 * rand.random()) * h)
            roof = bank - max(3, height)
            color = rand.choice((39, 45, 63, 99, 135, 171, 198, 205))
            for j in range(roof, bank):
                for i in range(x, min(w, x + bw)):
                    if j == roof:
                        tile = ("+" if i in (x, x + bw - 1) else "-", color)
                    elif i in (x, x + bw - 1):
                        tile = ("|", color)
                    elif (i - x) % 2 == 0 and rand.random() < .4:
                        tile = (rand.choice("..:o"), rand.choice(BULBS))
                    else:
                        tile = (" ", 17)
                    self.city[i, j] = tile
            if rand.random() < .4:
                self.city[x + 2, roof - 1] = ("|", color)
                self.city[x + 2, roof - 2] = ("*", 204)
            x += bw + rand.randint(0, 2)

        for pos, col in ((.165, 205), (.835, 51)):
            x, top = int(w * pos), int(h * .394)
            width = max(2, min(5, w // 45))
            for y in range(top, bank):
                r = 1 if y < top + 2 else width
                for i in range(x - r, x + r + 1):
                    if abs(i - x) == r:
                        a = ("|", col)
                    elif (y - top) % 3 == 0:
                        a = ("=", col)
                    else:
                        a = (rand.choice(" :."), rand.choice(BULBS))
                    self.city[i, y] = a
            self.city[x, top - 1] = ("|", col)
            self.city[x, top - 2] = ("*", 197)
        if h >= 25:
            road = bank - max(2, int(h * .056))
            rise = max(2, int(h * .082))
            for i in range(w // 4, 3 * w // 4):
                p = abs(i / w - .5)
                cable = road - 1 - round(rise * max(0., 1 - abs(p - .14) / .14) ** 2)
                self.city[i, road] = ("=", 205)
                for j in range(cable, road):
                    if i % 3 == 0:
                        self.city[i, j] = ("|", 141)
                self.city[i, cable] = (".", 225)
            for pos in (.36, .64):
                i = round(pos * w)
                for j in range(road - 1 - rise, bank):
                    self.city[i, j] = ("|", 87)
                self.city[i, road - 2 - rise] = ("*", 213)
        for i in range(w):
            col = rand.choice(BULBS)
            self.city[i, bank] = (rand.choice("_..-_"), col)
            self.lights.append(col)

    def shoot(self, u=None, v=None, kind=None, color=None, age=-.68):
        kind = kind or self.mode or random.choice((1, 1, 1, 2, 3, 4))
        color = random.randrange(6) if color is None else color
        if kind == 3:
            color = 0
        x = self.w * (u if u is not None else random.uniform(.16, .84))
        y = self.h * (v if v is not None else random.uniform(.17, .39))
        radius = min(self.h * .24, self.w * .153) * random.uniform(.64, 1.09)
        sparks = []
        n = min(184, max(64, int(radius * 13)))
        for i in range(n):
            a = i * TAU / n
            dx, dy = math.cos(a), math.sin(a)
            speed = random.uniform(.49, 1.04)
            if kind == 3:
                dx, dy = math.sin(a) ** 3, -(13 * math.cos(a) - 5 * math.cos(2*a)
                                            - 2 * math.cos(3*a) - math.cos(4*a) + 2) / 16
                speed = 1
            elif kind == 2:
                speed = .62 if i % 3 == 0 else 1
            lifetime = random.uniform(1.14, 1.87) * (1.4 if kind == 4 else 1)
            sparks.append((dx * speed, dy * speed, lifetime, random.random() * 10))
        self.shots.append((x, y, kind, color, radius, self.t - age, sparks))
        self.shots = self.shots[-11:]

    def key(self, ch):
        if ch == "a":
            self.auto = not self.auto
        elif ch == "p":
            self.paused = not self.paused
        elif ch and ch in "12345 ":
            if ch != " ":
                self.mode = int(ch) - 1
            self.paused = False
            self.shoot()

    def frame(self, dt, plain=False):
        if not self.paused:
            self.t += dt
            if self.auto and self.t >= self.next:
                self.shoot()
                self.next = self.t + random.uniform(.34, .64)
        t, bank, w = self.t, self.bank, self.w
        self.shots = [o for o in self.shots if t - o[5] < 2.7]
        grid = [row[:] for row in self.sky]
        reflections = []

        def dot(x, y, char, col):
            i, j = round(x), round(y)
            if 0 <= i < w and 0 <= j < bank:
                grid[j][i] = char, col

        for x, y, kind, c, rad, born, sparks in self.shots:
            age = t - born
            if age < 0:
                p = (1 + age / .68)
                for j, char in enumerate("*|:."):
                    dot(x + age * rad, bank - (bank - y) * (1 - (1 - p)**1.5) + j,
                        char, BRIGHT[c] if j < 2 else FAINT[c])
                continue
            if age < 1.38:
                reflections.append((x, c, rad))
            gravity = rad * (.095 if kind in (2, 3) else .31)
            for dx, dy, life, phase in sparks:
                if age > life:
                    continue
                for trail in ((.24, .13, 0) if kind == 4 else (.11, 0)):
                    k = age - trail
                    if k < 0:
                        continue
                    reach = rad * (1 - math.exp(-2.4 * k))
                    strength = (1 - age / life) * (.83 + .17 * math.cos(phase + t * 16))
                    if trail:
                        col, ch = FAINT[c], "."
                    elif strength > .54:
                        col, ch = BRIGHT[c], "*" if phase < 6 else "+"
                    elif strength > .23:
                        col, ch = MID[c], ":" if phase < 5 else "+"
                    else:
                        col, ch = FAINT[c], "."
                    dot(x + 2 * dx * reach + k * k * .83, y + dy * reach + gravity * k * k, ch, col)
        for (i, j), tile in self.city.items():
            if 0 <= i < w and 0 <= j <= bank:
                grid[j][i] = tile
        for j in range(bank + 1, self.h - 1):
            f = (j - bank) / (self.h - 1 - bank)
            for i in range(w):
                s = math.sin(i * 1.91 + j * 14.3 + t * 3.3) + math.cos(i * .56 - t * 2 + j * 8)
                if s < .01 + f * .98:
                    continue
                col = self.lights[(i + j % 4) % w] if s > 1.56 + f * .46 else 54
                for x, tint, rad in reflections:
                    if abs(i - x) < rad * (1.8 - f) and s > .57:
                        col = MID[tint] if f < .56 else FAINT[tint]
                grid[j][i] = "~" if s > 1.65 else "-", col

        status = "PAUSED" if self.paused else "AUTO" if self.auto else "MANUAL"
        left = f" NIGHT CITY  /  {TYPES[self.mode]}  /  {status}"
        right = "1-5 Shape   SPACE Fire   A Auto   P Pause   Q Quit "
        if len(left) + len(right) >= w:
            right = "1-5 SPACE A P Q "
        statusline = (left + right.rjust(max(0, w - len(left))))[:w]
        grid[-1] = [(ch, 213 if i < 11 else 117) for i, ch in enumerate(statusline)]
        output = []
        active = None
        for row in grid:
            line = []
            for ch, col in row:
                if not plain and col != active and ch != " ":
                    line.append(INK[col])
                    active = col
                line.append(ch)
            output.append("".join(line))
        return "\n".join(output) if plain else ESC + "H" + "\r\n".join(output)


def dimensions():
    size = shutil.get_terminal_size((112, 36))
    return max(1, size.columns - 1), max(1, size.lines - 1)


def main():
    if "--frame" in sys.argv or not (sys.stdin.isatty() and sys.stdout.isatty()):
        random.seed(2027)
        print(Night(104, 32).frame(0, plain=True))
        return
    scene = None
    with keyboard() as read:
        try:
            sys.stdout.write(ESC + "?1049h" + ESC + "?25l" + ESC + "48;5;16m" + ESC + "2J")
            last = time.monotonic()
            while True:
                start = time.monotonic()
                w, h = dimensions()
                key = read()
                if key in ("q", "\x03"):
                    break
                if w < 42 or h < 16:
                    sys.stdout.write(ESC + "H" + ESC + "2J" + "Enlarge terminal / Q quits"[:w])
                    sys.stdout.flush()
                    time.sleep(.15)
                    continue
                if scene is None or (scene.w, scene.h) != (w, h):
                    old = scene
                    scene = Night(w, h)
                    if old:
                        scene.auto, scene.mode, scene.paused = old.auto, old.mode, old.paused
                    sys.stdout.write(ESC + "2J")
                scene.key(key)
                sys.stdout.write(scene.frame(min(.1, start - last)))
                sys.stdout.flush()
                last = start
                time.sleep(max(0., 1/30 - (time.monotonic() - start)))
        except KeyboardInterrupt:
            pass
        finally:
            sys.stdout.write(ESC + "0m" + ESC + "?25h" + ESC + "?1049l")
            sys.stdout.flush()


if __name__ == "__main__":
    main()
