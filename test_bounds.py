import math

for x in [0.0, 8.0, 15.9]:
    sin_t = (x/16.0)**(1/3.0)
    cos_t_pos = math.sqrt(max(0, 1 - sin_t*sin_t))
    
    def calc_y(cos_t):
        cos2 = 2*cos_t*cos_t - 1
        cos3 = 4*cos_t**3 - 3*cos_t
        cos4 = 8*cos_t**4 - 8*cos_t*cos_t + 1
        return 13*cos_t - 5*cos2 - 2*cos3 - cos4
        
    y1 = calc_y(cos_t_pos)
    y2 = calc_y(-cos_t_pos)
    print(f"X={x}: Y ranges from {min(y1,y2):.2f} to {max(y1,y2):.2f}")
