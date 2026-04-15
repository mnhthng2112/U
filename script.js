/**
 * Yến Nhi – Neon Rose → Heart transition
 * Ban đầu: Bông hồng xanh nước biển neon (nhìn rõ cánh hoa)
 * Zoom vào: Chuyển thành trái tim neon hồng
 */

var scene, camera, renderer, controls, heartPoints, backgroundStars;
var HEART_PARTICLE_COUNT = 60000;
var BG_STAR_COUNT = 100000;

var rosePositions, heartPositions;
var starRosePositions, starHeartPositions, starScatteredPositions;
var starTwinkleOffsets, starTwinkleSpeeds;
var roseParticleCount = 0, starParticleCount = 0;
var bgStarPositions, bgTwinkleOffsets, bgTwinkleSpeeds;

var zoomLevel = 0;
var morphProgress = 0; // 0 = rose, 1 = heart
var dotTexture, starTexture;
var heartTextPoints, heartStarPoints;
var textPoints = [];

/* ─── 3D Rose Generator ─────────────────────────────────────────────────── */
// Creates a realistic 3D rose shape using layered spiral petals
function generateRosePoints(count) {
    var points = [];
    var totalGenerated = 0;
    var maxAttempts = count * 5;
    var attempts = 0;

    while (totalGenerated < count && attempts < maxAttempts) {
        attempts++;

        // Choose method: spiral petals, center bud, or petal fill
        var method = Math.random();

        if (method < 0.15) {
            // ── Center bud: tight spiral ──
            var t = Math.random() * Math.PI * 6;
            var r = t * 0.25;
            var x = r * Math.cos(t) * 0.8;
            var y = r * Math.sin(t) * 0.8;
            var z = 4 - t * 0.3 + (Math.random() - 0.5) * 0.5;
            // Add fill within the spiral
            x += (Math.random() - 0.5) * (0.3 + t * 0.05);
            y += (Math.random() - 0.5) * (0.3 + t * 0.05);
            points.push({ x: x, y: y, z: z, layer: 0 });
            totalGenerated++;

        } else if (method < 0.85) {
            // ── Petals: multiple layers of curved petals ──
            var numLayers = 6;
            var layer = Math.floor(Math.random() * numLayers);
            var petalsInLayer = 5 + layer * 2;
            var layerRadius = 2.5 + layer * 2.2;
            var petalAngleWidth = (Math.PI * 2 / petalsInLayer) * 0.8;

            var petalIdx = Math.floor(Math.random() * petalsInLayer);
            var baseAngle = (petalIdx / petalsInLayer) * Math.PI * 2 + layer * 0.3;

            // Position along petal (0=base, 1=tip)
            var along = Math.random();
            // Position across petal (-1 to 1)
            var across = (Math.random() * 2 - 1);

            // Petal shape: wider in middle, narrow at base and tip
            var widthFactor = Math.sin(along * Math.PI) * 0.95;
            var actualAcross = across * widthFactor;

            var petalR = layerRadius * (0.3 + along * 0.7);
            var angle = baseAngle + actualAcross * petalAngleWidth * 0.5;

            var x = petalR * Math.cos(angle);
            var y = petalR * Math.sin(angle);

            // Petal curves: higher at edge, curls inward
            var curlDown = along * along * 2.5 * (layer / numLayers);
            var edgeLift = Math.abs(actualAcross) * 1.5;
            var layerHeight = (numLayers - layer) * 0.8;
            var z = layerHeight - curlDown + edgeLift;

            // Add slight randomness for volume
            x += (Math.random() - 0.5) * 0.4;
            y += (Math.random() - 0.5) * 0.4;
            z += (Math.random() - 0.5) * 0.3;

            points.push({ x: x, y: y, z: z, layer: layer + 1 });
            totalGenerated++;

        } else {
            // ── Stem leaves (small amount at bottom) ──
            var stemT = Math.random();
            var stemY2 = -stemT * 12 - 3; // stem goes downward
            var stemX = (Math.random() - 0.5) * (0.4 + stemT * 0.2);
            var stemZ = (Math.random() - 0.5) * (0.4 + stemT * 0.2);

            // Occasional small leaves on stem
            if (Math.random() < 0.3 && stemT > 0.2) {
                var leafAngle = Math.random() * Math.PI * 2;
                var leafLen = 1.5 + Math.random() * 2;
                var leafT2 = Math.random();
                stemX += Math.cos(leafAngle) * leafLen * Math.sin(leafT2 * Math.PI) * 0.5;
                stemZ += Math.sin(leafAngle) * leafLen * Math.sin(leafT2 * Math.PI) * 0.5;
                stemY2 += Math.sin(leafT2 * Math.PI) * 0.5;
            }

            points.push({ x: stemX, y: stemY2, z: stemZ, layer: -1 });
            totalGenerated++;
        }
    }

    return points;
}

/* ─── Heart SDF helpers ─────────────────────────────────────────────────── */
function calcY(ct) {
    var cos2 = 2 * ct * ct - 1;
    var cos3 = 4 * ct * ct * ct - 3 * ct;
    var cos4 = 8 * ct * ct * ct * ct - 8 * ct * ct + 1;
    return 13 * ct - 5 * cos2 - 2 * cos3 - cos4;
}

/* ─── Init ──────────────────────────────────────────────────────────────── */
function init() {
    try {
        setupScene();
        createStarTexture();
        initTextPoints();
        createHeart();
        createBackgroundStars();
        setupEventListeners();
        animate();
        setTimeout(hideLoadingScreen, 1500);
    } catch (e) {
        console.error('Init error:', e);
        hideLoadingScreen();
    }
}

/* ─── Textures ──────────────────────────────────────────────────────────── */
function createStarTexture() {
    // Dot glow texture (neon cyan/blue tint for rose)
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1.0)');
    g.addColorStop(0.1, 'rgba(220,245,255,1.0)');
    g.addColorStop(0.2, 'rgba(100,220,255,0.8)');
    g.addColorStop(0.5, 'rgba(100,160,255,0.2)');
    g.addColorStop(1, 'rgba(0,180,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    dotTexture = new THREE.CanvasTexture(c);

    // Star shape texture
    var c2 = document.createElement('canvas');
    c2.width = c2.height = 128;
    var ctx2 = c2.getContext('2d');
    var g2 = ctx2.createRadialGradient(64, 64, 0, 64, 64, 64);
    g2.addColorStop(0, 'rgba(255,255,255,1.0)');
    g2.addColorStop(0.1, 'rgba(255,235,250,1.0)');
    g2.addColorStop(0.3, 'rgba(255,45,117,0.8)');
    g2.addColorStop(1, 'rgba(255,45,117,0)');
    ctx2.fillStyle = g2;
    ctx2.beginPath();
    ctx2.moveTo(64, 0);
    ctx2.quadraticCurveTo(64, 64, 128, 64);
    ctx2.quadraticCurveTo(64, 64, 64, 128);
    ctx2.quadraticCurveTo(64, 64, 0, 64);
    ctx2.quadraticCurveTo(64, 64, 64, 0);
    ctx2.fill();
    starTexture = new THREE.CanvasTexture(c2);
}

/* ─── Scene ─────────────────────────────────────────────────────────────── */
function setupScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);

    camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 3000);
    camera.position.set(0, 0, 55);

    renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('canvas-3d'), antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    if (THREE.OrbitControls) {
        controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.4;
        controls.enablePan = false;
        controls.minDistance = 8;
        controls.maxDistance = 55;
    }
}

/* ─── Custom shader material with color morphing ────────────────────────── */
function createCustomMaterial(ptSize) {
    ptSize = ptSize || 0.40;
    return new THREE.ShaderMaterial({
        uniforms: {
            dotTex: { value: dotTexture },
            starTex: { value: starTexture },
            transition: { value: 0.0 },
            pointSize: { value: ptSize },
            opacity: { value: 0.9 },
            screenScale: { value: window.innerHeight * 0.5 },
            morphColor: { value: 0.0 } // 0=rose colors, 1=heart colors
        },
        vertexShader: [
            'attribute vec3 color;',
            'attribute vec3 color2;',
            'varying vec3 vColor;',
            'uniform float pointSize;',
            'uniform float screenScale;',
            'uniform float morphColor;',
            'void main() {',
            '    vColor = mix(color, color2, morphColor);',
            '    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
            '    gl_PointSize = pointSize * (screenScale / -mvPosition.z);',
            '    gl_Position = projectionMatrix * mvPosition;',
            '}'
        ].join('\n'),
        fragmentShader: [
            'uniform sampler2D dotTex;',
            'uniform sampler2D starTex;',
            'uniform float transition;',
            'uniform float opacity;',
            'varying vec3 vColor;',
            'void main() {',
            '    vec2 uv = vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y);',
            '    vec4 dTex = texture2D(dotTex, uv);',
            '    vec4 sTex = texture2D(starTex, uv);',
            '    vec4 texColor = mix(dTex, sTex, transition);',
            '    gl_FragColor = vec4(vColor * texColor.rgb * 1.5, texColor.a * opacity);',
            '}'
        ].join('\n'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
}

/* ─── Create Heart + Rose ────────────────────────────────────────────────── */
function createHeart() {
    // Pre-generate rose points
    var rosePointsData = generateRosePoints(HEART_PARTICLE_COUNT);

    // Temp arrays
    var textRosePos = new Float32Array(HEART_PARTICLE_COUNT * 3);
    var textHeartPos = new Float32Array(HEART_PARTICLE_COUNT * 3);
    var textRoseCol = new Float32Array(HEART_PARTICLE_COUNT * 3);
    var textHeartCol = new Float32Array(HEART_PARTICLE_COUNT * 3);

    var starRoseP = new Float32Array(HEART_PARTICLE_COUNT * 3);
    var starHeartP = new Float32Array(HEART_PARTICLE_COUNT * 3);
    var starScatP = new Float32Array(HEART_PARTICLE_COUNT * 3);
    var starRoseC = new Float32Array(HEART_PARTICLE_COUNT * 3);
    var starHeartC = new Float32Array(HEART_PARTICLE_COUNT * 3);
    var starTwinkleOff = new Float32Array(HEART_PARTICLE_COUNT);
    var starTwinkleSpd = new Float32Array(HEART_PARTICLE_COUNT);

    // Heart colors
    var hc1 = new THREE.Color(0xff0055);
    var hc2 = new THREE.Color(0xff33aa);

    // Rose colors – neon ocean blue / cyan
    var roseColorPalette = [
        new THREE.Color(0x00e5ff), // Bright neon cyan
        new THREE.Color(0x00b0ff), // Electric blue
        new THREE.Color(0x40c4ff), // Light cyan blue
        new THREE.Color(0x00bcd4), // Deep cyan
        new THREE.Color(0x18ffff), // Aqua neon
        new THREE.Color(0x00ffcc), // Teal accent
        new THREE.Color(0x80d8ff), // Pale electric blue
    ];

    var XMAX = 16, YMIN = -17, YMAX = 13;
    var DEPTH = 15;
    var S = 1.15;

    var tFilled = 0;
    var sFilled = 0;
    var MAX_TRIES = HEART_PARTICLE_COUNT * 30;
    var tries = 0;
    var roseIdx = 0;

    while ((tFilled + sFilled) < HEART_PARTICLE_COUNT && tries < MAX_TRIES) {
        tries++;
        var rx = (Math.random() * 2 - 1) * XMAX;
        var ry = YMIN + Math.random() * (YMAX - YMIN);

        var absX = Math.abs(rx);
        var sin_t = Math.pow(absX / 16.0, 1.0 / 3.0);
        if (sin_t > 1.0) sin_t = 1.0;
        var cos_t = Math.sqrt(Math.max(0.0, 1.0 - sin_t * sin_t));

        var y1 = calcY(cos_t);
        var y2 = calcY(-cos_t);
        var y_top = Math.max(y1, y2);
        var y_bottom = Math.min(y1, y2);

        if (ry < y_bottom || ry > y_top) continue;

        var y_span = y_top - y_bottom;
        var edgeFrac = Math.min(ry - y_bottom, y_top - ry) / Math.max(0.001, y_span / 2);
        var xNorm = Math.max(0, 1.0 - absX / 16.0);
        var overallEdge = Math.min(edgeFrac, xNorm * 2.5);

        if (overallEdge < 0.25) {
            if (Math.random() > Math.pow(overallEdge / 0.25, 1.2)) continue;
        }

        var spanNorm = Math.min(1.0, y_span / 20.0);
        var zScale = DEPTH * spanNorm * Math.pow(overallEdge, 0.4);
        var rz = (Math.random() * 2 - 1) * zScale;

        var tipDist = Math.max(0, ry + 17);
        var tipFactor = Math.min(1.0, tipDist / 4.0 + 0.05);

        var jx = (Math.random() - 0.5) * 0.6 * tipFactor;
        var jy = (Math.random() - 0.5) * 0.6 * tipFactor;
        var jz = (Math.random() - 0.5) * 0.6 * tipFactor;

        // Heart position & color
        var heartX = rx * S + jx;
        var heartY = ry * S + jy;
        var heartZ = rz + jz;

        var heartColor = hc1.clone().lerp(hc2, Math.random() * 0.4 + (1.0 - overallEdge) * 0.6);
        if (Math.random() > 0.98) heartColor.set(0xffffff);

        // Get matching rose point
        var rp = rosePointsData[roseIdx % rosePointsData.length];
        roseIdx++;

        // Rose color based on layer depth
        var baseCol = roseColorPalette[Math.floor(Math.random() * roseColorPalette.length)].clone();
        if (rp.layer === 0) {
            // Center bud: brightest white-cyan
            baseCol.lerp(new THREE.Color(0xffffff), 0.5 + Math.random() * 0.3);
        } else if (rp.layer > 0) {
            // Outer petals: deeper blue
            var depthFactor = rp.layer / 6;
            baseCol.lerp(new THREE.Color(0x0040ff), depthFactor * 0.3);
        } else {
            // Stem: darker green-blue
            baseCol = new THREE.Color(0x00aa88).lerp(new THREE.Color(0x00ff99), Math.random() * 0.3);
        }
        if (Math.random() > 0.97) baseCol.set(0xffffff);

        var isText = (Math.random() < 0.12);
        if (isText && textPoints.length > 0) {
            var i3 = tFilled * 3;
            textRosePos[i3] = rp.x;
            textRosePos[i3 + 1] = rp.y;
            textRosePos[i3 + 2] = rp.z;

            textHeartPos[i3] = heartX;
            textHeartPos[i3 + 1] = heartY;
            textHeartPos[i3 + 2] = heartZ;

            textRoseCol[i3] = baseCol.r;
            textRoseCol[i3 + 1] = baseCol.g;
            textRoseCol[i3 + 2] = baseCol.b;

            textHeartCol[i3] = heartColor.r;
            textHeartCol[i3 + 1] = heartColor.g;
            textHeartCol[i3 + 2] = heartColor.b;

            tFilled++;
        } else {
            var i3 = sFilled * 3;
            starRoseP[i3] = rp.x;
            starRoseP[i3 + 1] = rp.y;
            starRoseP[i3 + 2] = rp.z;

            starHeartP[i3] = heartX;
            starHeartP[i3 + 1] = heartY;
            starHeartP[i3 + 2] = heartZ;

            var th2 = Math.random() * Math.PI * 2;
            var ph2 = Math.acos(Math.random() * 2 - 1);
            var d2 = 30 + Math.random() * 170;
            starScatP[i3] = d2 * Math.sin(ph2) * Math.cos(th2);
            starScatP[i3 + 1] = d2 * Math.sin(ph2) * Math.sin(th2);
            starScatP[i3 + 2] = d2 * Math.cos(ph2);

            starRoseC[i3] = baseCol.r;
            starRoseC[i3 + 1] = baseCol.g;
            starRoseC[i3 + 2] = baseCol.b;

            starHeartC[i3] = heartColor.r;
            starHeartC[i3 + 1] = heartColor.g;
            starHeartC[i3 + 2] = heartColor.b;

            starTwinkleOff[sFilled] = Math.random() * 10;
            starTwinkleSpd[sFilled] = 0.6 + Math.random() * 2.5;

            sFilled++;
        }
    }

    roseParticleCount = tFilled;
    starParticleCount = sFilled;

    // Trim arrays
    rosePositions = new Float32Array(textRosePos.subarray(0, tFilled * 3));
    heartPositions = new Float32Array(textHeartPos.subarray(0, tFilled * 3));
    var tRoseCol = new Float32Array(textRoseCol.subarray(0, tFilled * 3));
    var tHeartCol = new Float32Array(textHeartCol.subarray(0, tFilled * 3));

    starRosePositions = new Float32Array(starRoseP.subarray(0, sFilled * 3));
    starHeartPositions = new Float32Array(starHeartP.subarray(0, sFilled * 3));
    starScatteredPositions = new Float32Array(starScatP.subarray(0, sFilled * 3));
    starTwinkleOffsets = new Float32Array(starTwinkleOff.subarray(0, sFilled));
    starTwinkleSpeeds = new Float32Array(starTwinkleSpd.subarray(0, sFilled));
    var sRoseCol = new Float32Array(starRoseC.subarray(0, sFilled * 3));
    var sHeartCol = new Float32Array(starHeartC.subarray(0, sFilled * 3));

    // Geometry – start at rose positions
    var tGeo = new THREE.BufferGeometry();
    tGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rosePositions), 3));
    tGeo.setAttribute('color', new THREE.BufferAttribute(tRoseCol, 3));
    tGeo.setAttribute('color2', new THREE.BufferAttribute(tHeartCol, 3));

    var sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(starRosePositions), 3));
    sGeo.setAttribute('color', new THREE.BufferAttribute(sRoseCol, 3));
    sGeo.setAttribute('color2', new THREE.BufferAttribute(sHeartCol, 3));

    var tMat = createCustomMaterial(0.50);
    var sMat = createCustomMaterial(1.30);

    heartTextPoints = new THREE.Points(tGeo, tMat);
    heartStarPoints = new THREE.Points(sGeo, sMat);

    scene.add(heartTextPoints);
    scene.add(heartStarPoints);
}

/* ─── Background star field ─────────────────────────────────────────────── */
function createBackgroundStars() {
    var geo = new THREE.BufferGeometry();
    bgStarPositions = new Float32Array(BG_STAR_COUNT * 3);
    bgTwinkleOffsets = new Float32Array(BG_STAR_COUNT);
    bgTwinkleSpeeds = new Float32Array(BG_STAR_COUNT);
    var colors = new Float32Array(BG_STAR_COUNT * 3);
    var colors2 = new Float32Array(BG_STAR_COUNT * 3);

    for (var i = 0; i < BG_STAR_COUNT; i++) {
        var i3 = i * 3;
        var dist = 130 + Math.random() * 900;
        var theta = Math.random() * Math.PI * 2;
        var phi = Math.acos(Math.random() * 2 - 1);
        bgStarPositions[i3] = dist * Math.sin(phi) * Math.cos(theta);
        bgStarPositions[i3 + 1] = dist * Math.sin(phi) * Math.sin(theta);
        bgStarPositions[i3 + 2] = dist * Math.cos(phi);

        bgTwinkleOffsets[i] = Math.random() * 10;
        bgTwinkleSpeeds[i] = 0.4 + Math.random() * 1.5;

        var col = new THREE.Color(0xffffff);
        if (Math.random() > 0.5) col.lerp(new THREE.Color(0x88aaff), 0.4);
        if (Math.random() > 0.8) col.lerp(new THREE.Color(0xff88cc), 0.3);
        colors[i3] = col.r; colors[i3 + 1] = col.g; colors[i3 + 2] = col.b;
        colors2[i3] = col.r; colors2[i3 + 1] = col.g; colors2[i3 + 2] = col.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bgStarPositions), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('color2', new THREE.BufferAttribute(colors2, 3));

    var bgMat = createCustomMaterial();
    bgMat.uniforms.transition.value = 1.0;
    bgMat.uniforms.pointSize.value = 1.3;
    bgMat.uniforms.opacity.value = 0.7;

    backgroundStars = new THREE.Points(geo, bgMat);
    scene.add(backgroundStars);
}

/* ─── Extract Text Particles from Canvas ───────────────────────────────── */
function initTextPoints() {
    var c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 1024, 256);

    ctx.font = 'bold 90px "-apple-system", "Segoe UI", Roboto, Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Chúc mừng em', 512, 128);

    var imgData = ctx.getImageData(0, 0, 1024, 256).data;
    for (var y = 0; y < 256; y += 2) {
        for (var x = 0; x < 1024; x += 2) {
            var idx = (y * 1024 + x) * 4;
            if (imgData[idx] > 128) {
                textPoints.push({
                    x: (x - 512) * 0.015,
                    y: -(y - 128) * 0.015
                });
            }
        }
    }
}

/* ─── Misc ──────────────────────────────────────────────────────────────── */
function hideLoadingScreen() {
    var el = document.getElementById('loading-screen');
    if (el) {
        el.style.opacity = '0';
        setTimeout(function () { el.style.display = 'none'; }, 1000);
    }
}

function setupEventListeners() {
    window.addEventListener('resize', function () {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);

        var scale = window.innerHeight * 0.5;
        if (heartTextPoints) heartTextPoints.material.uniforms.screenScale.value = scale;
        if (heartStarPoints) heartStarPoints.material.uniforms.screenScale.value = scale;
        if (backgroundStars) backgroundStars.material.uniforms.screenScale.value = scale;
    });
}

/* ─── Smooth easing ─────────────────────────────────────────────────────── */
function smoothstep(x) {
    x = Math.max(0, Math.min(1, x));
    return x * x * (3 - 2 * x);
}

/* ─── Animation loop ────────────────────────────────────────────────────── */
function animate() {
    requestAnimationFrame(animate);
    if (controls) controls.update();

    var distance = camera.position.distanceTo(new THREE.Vector3(0, 0, 0));

    // ═══ Two-phase transition ═══
    // Phase 1: Rose → Heart  (distance 55→28)
    // Phase 2: Heart → Scatter (distance <18)
    var roseToHeartStart = 52;
    var roseToHeartEnd = 28;
    var heartToScatterThreshold = 18;

    // morphProgress: 0=rose, 1=heart
    var targetMorph;
    if (distance >= roseToHeartStart) {
        targetMorph = 0;
    } else if (distance <= roseToHeartEnd) {
        targetMorph = 1;
    } else {
        var t = 1 - (distance - roseToHeartEnd) / (roseToHeartStart - roseToHeartEnd);
        targetMorph = smoothstep(t);
    }
    morphProgress += (targetMorph - morphProgress) * 0.04;
    morphProgress = Math.max(0, Math.min(1, morphProgress));

    // zoomLevel: 0=solid heart, 1=scattered (only when heart is formed)
    var targetZoom = (distance < heartToScatterThreshold) ? 1 : 0;
    zoomLevel += (targetZoom - zoomLevel) * 0.025;
    var effectiveZoom = zoomLevel * Math.pow(morphProgress, 2);

    var time = Date.now() * 0.001;

    // ── Text particles: Rose → Heart → Text ──
    if (heartTextPoints) {
        var tPos = heartTextPoints.geometry.attributes.position;
        for (var i = 0; i < roseParticleCount; i++) {
            var i3 = i * 3;

            // Gentle pulse (reduces as we morph)
            var pulse = Math.sin(time * 1.5 + rosePositions[i3] * 0.15) * 0.015 * (1 - effectiveZoom);

            // Interpolate rose → heart
            var curX = rosePositions[i3] + (heartPositions[i3] - rosePositions[i3]) * morphProgress;
            var curY = rosePositions[i3 + 1] + (heartPositions[i3 + 1] - rosePositions[i3 + 1]) * morphProgress;
            var curZ = rosePositions[i3 + 2] + (heartPositions[i3 + 2] - rosePositions[i3 + 2]) * morphProgress;

            // Then scatter toward text on deep zoom
            if (textPoints.length > 0 && effectiveZoom > 0.01) {
                var tp = textPoints[i % textPoints.length];
                var fx = tp.x;
                var fy = tp.y;
                var fz = 0;

                tPos.array[i3] = curX * (1 + pulse) * (1 - effectiveZoom) + fx * effectiveZoom;
                tPos.array[i3 + 1] = curY * (1 + pulse) * (1 - effectiveZoom) + fy * effectiveZoom;
                tPos.array[i3 + 2] = curZ * (1 + pulse) * (1 - effectiveZoom) + fz * effectiveZoom;
            } else {
                tPos.array[i3] = curX * (1 + pulse);
                tPos.array[i3 + 1] = curY * (1 + pulse);
                tPos.array[i3 + 2] = curZ * (1 + pulse);
            }
        }
        tPos.needsUpdate = true;
        heartTextPoints.material.uniforms.opacity.value = 0.9 - effectiveZoom * 0.1;
        heartTextPoints.material.uniforms.pointSize.value = 0.4 - effectiveZoom * 0.25;
        heartTextPoints.material.uniforms.morphColor.value = morphProgress;
    }

    // ── Star particles: Rose → Heart → Scattered ──
    if (heartStarPoints) {
        var sPos = heartStarPoints.geometry.attributes.position;
        for (var j = 0; j < starParticleCount; j++) {
            var j3 = j * 3;
            var pulse2 = Math.sin(time * 1.5 + starRosePositions[j3] * 0.15) * 0.015 * (1 - effectiveZoom);

            // Interpolate rose → heart
            var sCurX = starRosePositions[j3] + (starHeartPositions[j3] - starRosePositions[j3]) * morphProgress;
            var sCurY = starRosePositions[j3 + 1] + (starHeartPositions[j3 + 1] - starRosePositions[j3 + 1]) * morphProgress;
            var sCurZ = starRosePositions[j3 + 2] + (starHeartPositions[j3 + 2] - starRosePositions[j3 + 2]) * morphProgress;

            // Scattered targets with drift
            var sfX = starScatteredPositions[j3];
            var sfY = starScatteredPositions[j3 + 1];
            var sfZ = starScatteredPositions[j3 + 2];

            var shimmer = 1.0;
            if (effectiveZoom > 0) {
                shimmer = 1.0 + effectiveZoom * 0.15 * Math.sin(time * starTwinkleSpeeds[j] + starTwinkleOffsets[j]);
                sfX += Math.sin(time * 0.08 + starTwinkleOffsets[j]) * 20.0 * effectiveZoom;
                sfY += Math.cos(time * 0.05 + starTwinkleSpeeds[j]) * 20.0 * effectiveZoom;
                sfZ += Math.sin(time * 0.1 + j) * 20.0 * effectiveZoom;
            }

            sPos.array[j3] = (sCurX * (1 + pulse2)) * (1 - effectiveZoom) + sfX * shimmer * effectiveZoom;
            sPos.array[j3 + 1] = (sCurY * (1 + pulse2)) * (1 - effectiveZoom) + sfY * shimmer * effectiveZoom;
            sPos.array[j3 + 2] = (sCurZ * (1 + pulse2)) * (1 - effectiveZoom) + sfZ * shimmer * effectiveZoom;
        }
        sPos.needsUpdate = true;
        heartStarPoints.material.uniforms.opacity.value = 0.9 - effectiveZoom * 0.3;
        heartStarPoints.material.uniforms.pointSize.value = 0.4 + effectiveZoom * 0.8;
        heartStarPoints.material.uniforms.transition.value = effectiveZoom;
        heartStarPoints.material.uniforms.morphColor.value = morphProgress;
    }

    // ── Background stars ──
    var bgPos = backgroundStars.geometry.attributes.position;
    for (var j = 0; j < BG_STAR_COUNT; j++) {
        var j3 = j * 3;
        var bgShimmer = 1 + 0.004 * Math.sin(time * bgTwinkleSpeeds[j] + bgTwinkleOffsets[j]);
        var dx = Math.sin(time * 0.06 + bgTwinkleOffsets[j]) * 50.0;
        var dy = Math.cos(time * 0.04 + bgTwinkleSpeeds[j]) * 50.0;
        var dz = Math.sin(time * 0.08 + j) * 50.0;
        bgPos.array[j3] = (bgStarPositions[j3] + dx) * bgShimmer;
        bgPos.array[j3 + 1] = (bgStarPositions[j3 + 1] + dy) * bgShimmer;
        bgPos.array[j3 + 2] = (bgStarPositions[j3 + 2] + dz) * bgShimmer;
    }
    bgPos.needsUpdate = true;

    backgroundStars.material.uniforms.opacity.value = 1.0 - effectiveZoom * 0.15;
    backgroundStars.material.uniforms.pointSize.value = 1.5;

    if (controls) controls.autoRotate = (effectiveZoom < 0.5);

    if (backgroundStars) {
        backgroundStars.rotation.y -= 0.0002;
        backgroundStars.rotation.x -= 0.0001;
    }

    renderer.render(scene, camera);
}

init();
