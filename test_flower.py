import math
import random

points = []
for _ in range(5000):
    t = random.random() * math.pi * 2
    layer = random.randint(0, 3)
    petals = 5
    offset = layer * (math.pi / petals)
    
    # v determines how far along the petal from center (0) to tip (1)
    # Using sqrt(random) so density is uniform in 2D
    v = math.sqrt(random.random())
    
    # Petal width formula
    # sin(petals * t / 2) does not close if petals is odd... Wait!
    # cos(5 * t) has 10 petals.
    # We want 5 petals. The formula for 5 petals is r(t) = cos(5/2 * t)? No.
    # If r(t) = 0.6 + 0.4 * cos(5t), it has 5 bumps!
    
    bump = 0.5 + 0.5 * math.cos(5 * t + offset)
    # Give the petal a bit of a sharp tip:
    bump = math.pow(bump, 0.6)
    
    max_r = 10 + layer * 5
    r = max_r * v * bump
    
    # x, z are the ground plane
    x = r * math.cos(t)
    z = r * math.sin(t)
    
    # y is vertical
    # Petals curve upwards at the tips, and inner layers are taller
    # y = bowl shape: c * r^2
    c = 0.05 * (4 - layer)
    y = c * (r * r) - 5
    
    points.append((x, y, z))

print(f"Generated {len(points)} flower points.")
