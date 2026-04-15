var HEART_PARTICLE_COUNT = 90000;
function heartSDF(x, y) {
    var nx = x / 16;
    var ny = y / 13;
    var v = nx * nx + ny * ny - 1;
    return v * v * v - nx * nx * ny * ny * ny;
}

var XMAX = 16, YMIN = -14, YMAX = 13;
var MAX_TRIES = HEART_PARTICLE_COUNT * 30;
var tries = 0;
var filled = 0;

while (filled < HEART_PARTICLE_COUNT && tries < MAX_TRIES) {
    tries++;
    var rx = (Math.random() * 2 - 1) * XMAX;
    var ry = YMIN + Math.random() * (YMAX - YMIN);
    var sdf = heartSDF(rx, ry);
    if (sdf > 0) continue;
    var depth01 = Math.min(1, Math.abs(sdf) / 0.3);
    if (Math.random() > (0.25 + 0.75 * depth01)) continue;
    filled++;
}
console.log("Filled:", filled, "Tries:", tries);
