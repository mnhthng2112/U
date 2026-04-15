import math
import random

XMAX = 16
YMIN = -17
YMAX = 13

points = 0
tries = 0

for _ in range(500000):
    rx = (random.random() * 2 - 1) * XMAX
    ry = YMIN + random.random() * (YMAX - YMIN)
    
    x = abs(rx)
    sin_t = (x/16.0)**(1/3.0)
    cos_t = math.sqrt(max(0.0, 1.0 - sin_t*sin_t))
    
    def calcY(ct):
        cos2 = 2 * ct * ct - 1
        cos3 = 4 * ct * ct * ct - 3 * ct
        cos4 = 8 * ct * ct * ct * ct - 8 * ct * ct + 1
        return 13 * ct - 5 * cos2 - 2 * cos3 - cos4
        
    y1 = calcY(cos_t)
    y2 = calcY(-cos_t)
    
    y_top = max(y1, y2)
    y_bottom = min(y1, y2)
    
    if ry >= y_bottom and ry <= y_top:
        y_span = y_top - y_bottom
        edgeFrac = min(ry - y_bottom, y_top - ry) / max(0.001, y_span / 2)
        if edgeFrac < 0.1 and random.random() > edgeFrac * 8:
            continue
        points += 1

print("Points inside:", points, "Acceptance rate:", points/500000)
