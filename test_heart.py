import matplotlib.pyplot as plt
import random

XMAX = 16
YMIN = -14
YMAX = 13
S = 1.2
points_x = []
points_y = []

def heartSDF(x, y):
    nx = x / 16.0
    ny = y / 13.0
    v = nx * nx + ny * ny - 1.0
    return v * v * v - nx * nx * ny * ny * ny

for _ in range(500000):
    rx = (random.random() * 2 - 1) * XMAX
    ry = YMIN + random.random() * (YMAX - YMIN)
    sdf = heartSDF(rx, ry)
    if sdf <= 0:
        depth01 = min(1.0, abs(sdf) / 0.3)
        if random.random() <= (0.25 + 0.75 * depth01):
            points_x.append(rx * S)
            points_y.append(ry * S - 1.5)
        if len(points_x) >= 10000:
            break

plt.figure(figsize=(6,6))
plt.scatter(points_x, points_y, s=1)
plt.gca().set_aspect('equal')
plt.savefig('heart_plot.png')
