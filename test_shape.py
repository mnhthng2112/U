import math
import random

HEART_PARTICLE_COUNT = 1000

points = []
for _ in range(HEART_PARTICLE_COUNT):
    t  = random.random() * math.pi * 2
    r  = math.sqrt(random.random())

    hx = 16 * math.pow(math.sin(t), 3)
    hy = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
    
    px = hx * r
    py = hy * r
    points.append((px, py))

# We can just see if it is a heart
print("Points generated.")
