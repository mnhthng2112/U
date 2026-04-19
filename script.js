/**
 * Yến Nhi – Neon Rose → Heart transition
 * ─────────────────────────────────────────
 * Ban đầu: Bông hồng xanh nước biển neon (bông hoa tròn, đặc, cánh xoáy)
 * Zoom vào: Chuyển thành trái tim neon đỏ hồng
 * Zoom sâu: Trái tim tung ra thành các ngôi sao
 */

/* ─── Globals ───────────────────────────────────────────────────────────── */
var scene, camera, renderer, controls, backgroundStars;
var PARTICLE_COUNT = 60000;
var BG_STAR_COUNT = 100000;

// Two particle groups: small (dense fill) and large (glow sparkle)
var heartSmallPts, heartLargePts;
var smallRosePos, smallHeartPos, smallScatPos;
var largeRosePos, largeHeartPos, largeScatPos;
var largeTwinkleOff, largeTwinkleSpd;
var smallCount = 0, largeCount = 0;

// Background stars
var bgStarPositions, bgTwinkleOffsets, bgTwinkleSpeeds;

// Falling particles (from rose)
var fallingParticles, fallingPositions, fallingVelocities, fallingOffsets;
var FALLING_COUNT = 3500;

// Shooting stars
var shootingStars = [];
var MAX_SHOOTING_STARS = 4;
var SHOOTING_STAR_TRAIL = 18;
var shootingStarPoints;



// State
var zoomLevel = 0;
var morphProgress = 0;
var dotTexture, starTexture;

/* ═══════════════════════════════════════════════════════════════════════════
 *  ROSE GENERATOR
 *  Solid, dense bloom with visible spiral center and connected stem.
 *  Bloom fills as a hemisphere in XY plane (camera sees front circle).
 *  Distinct wide petals in 5 spiral rings → recognizable rose bloom.
 *  Each petal is a filled teardrop surface with 3D curvature.
 * ═══════════════════════════════════════════════════════════════════════════ */
function generateRosePoints(count) {
    var points = [];
    /* ── SCENE PLACEMENT ── */
    var bloomCenterY = 2.0;

    /* ── Ring configuration [inner → outer] ── */
    var NUM_RINGS = 5;
    var petalsPerRing = [4, 7, 10, 12, 15]; // 48 petals for smooth coverage
    var ringInnerR = [0.2, 1.2, 2.6, 4.0, 5.2];
    var petalLength = [1.0, 1.8, 2.5, 3.0, 3.5];
    // Wider petals for a softer aesthetic
    var petalMaxW = [3.4, 3.4, 3.2, 2.8, 2.6];

    // Parabolic cup! (3.0 - 3.0 * (r/r_max)^2). Creates a PERFECT, smooth natural curve (__) 
    // No flat bottoms `_` and no straight diagonals `/ \`
    var baseHeight = [3.0, 2.8, 2.2, 1.2, 0.0];

    // Soft petal curving (gradually laying flat like a blossoming lotus)
    var petalRiseAmt = [1.2, 0.8, 0.5, 0.2, 0.0];
    var petalDroopAmt = [0.2, 0.6, 1.2, 1.8, 2.5];
    var petalCurlFwd = [0.1, 0.3, 0.6, 1.0, 1.4];

    /* ── Area-weighted ring distribution (outer rings get more particles) ── */
    var ringArea = [], totalArea = 0;
    for (var rr = 0; rr < NUM_RINGS; rr++) {
        ringArea[rr] = petalsPerRing[rr] * petalLength[rr] * petalMaxW[rr];
        totalArea += ringArea[rr];
    }
    var ringCDF = [], cumSum = 0;
    for (var rr = 0; rr < NUM_RINGS; rr++) {
        cumSum += ringArea[rr] / totalArea;
        ringCDF[rr] = cumSum;
    }

    for (var i = 0; i < count; i++) {
        var method = Math.random();
        var x, y, z, layer;

        if (method < 0.03) {
            /* ── INNER BUDS (Nụ hoa li ti bên trong) ── */
            var budCount = 5;
            var budIdx = Math.floor(Math.random() * budCount);
            var budAngle = (budIdx / budCount) * Math.PI * 2 + Math.PI / budCount;
            var budDist = 0.5 + Math.random() * 0.2;

            var budBaseX = budDist * Math.cos(budAngle);
            var budBaseZ = budDist * Math.sin(budAngle);

            var baseCenterY = bloomCenterY - baseHeight[0] + 0.9;

            var bTh = Math.random() * Math.PI * 2;
            var bPh = Math.acos(Math.random() * 2 - 1);
            var bR = Math.cbrt(Math.random()) * 0.22; // Small dense cluster

            x = budBaseX + bR * Math.sin(bPh) * Math.cos(bTh);
            y = baseCenterY + bR * Math.cos(bPh);
            z = budBaseZ + bR * Math.sin(bPh) * Math.sin(bTh);

            layer = -2; // Yellow inner buds

        } else if (method < 0.08) {
            /* ── PURPLE PISTIL (Nhụy tím cong tự nhiên) ── */
            var pCount = 13; // Reduced from 20
            var pIdx = Math.floor(Math.random() * pCount);
            
            // Base angle with a tiny bit of random variation per filament
            var pAngleBase = (pIdx / pCount) * Math.PI * 2;
            var pProg = Math.random(); 
            var pHeight = 2.0 + Math.random() * 1.2;
            
            // Increased organic flare out
            var pFlare = Math.sin(pProg * Math.PI * 0.5) * 2.8; // Increased from 2.2
            var pTwist = pProg * 0.6; // Increased twist
            var pAngle = pAngleBase + pTwist;
            
            var pDist = 0.05 + Math.random() * 0.15;
            
            x = Math.cos(pAngle) * (pDist + pFlare);
            z = Math.sin(pAngle) * (pDist + pFlare);
            y = (bloomCenterY - baseHeight[0] + 0.3) + pProg * pHeight;
            
            if (pProg > 0.85) {
                var j = (pProg - 0.8) * 0.8;
                x += (Math.random() - 0.5) * j;
                y -= (pProg - 0.8) * 0.45; // Increased droop
                z += (Math.random() - 0.5) * j;
            }
            layer = -3; // Purple layer

        } else if (method < 0.19) {
            /* ── CENTER SPIRAL BUD (denser, softer) ── */
            var spiralT = Math.pow(Math.random(), 0.4) * Math.PI * 15;
            var spiralR = spiralT * 0.06;
            if (spiralR > 1.4) { i--; continue; }

            x = spiralR * Math.cos(spiralT);
            var cz = spiralR * Math.sin(spiralT);
            var fillW = 0.12 + spiralR * 0.08;
            x += (Math.random() - 0.5) * fillW;
            cz += (Math.random() - 0.5) * fillW;

            z = cz;
            y = bloomCenterY - baseHeight[0] + spiralR * 0.4 + (Math.random() - 0.5) * 0.2;
            layer = 0;

        } else if (method < 0.22) {
            /* ── BLOOM FILL (lightly fills gaps, doesn’t hide petal edges) ── */
            // Denser fill for softer, more natural appearance
            var fillMaxR = ringInnerR[NUM_RINGS - 1] + petalLength[NUM_RINGS - 1] * 0.4;
            var u = Math.pow(Math.random(), 0.6); // bias toward center for denser core
            var r = u * fillMaxR;
            var angle = Math.random() * Math.PI * 2;

            x = r * Math.cos(angle);
            z = r * Math.sin(angle);

            // Parabolic Y profile matching the exact baseHeight curve for seamless blending
            var bowl = (1 - u * u) * 3.0;
            // Enhanced organic waviness for visually softer, cloud-like texture
            var waviness = Math.sin(angle * 5 + u * 8) * 0.35 * u;
            var ringRidge = Math.sin(u * Math.PI * 3) * 0.15 * u;
            y = bloomCenterY - bowl - ringRidge + waviness + (Math.random() - 0.5) * 0.4;

            // Generous organic jitter for soft edges
            x += (Math.random() - 0.5) * 0.25;
            z += (Math.random() - 0.5) * 0.25;

            layer = Math.min(Math.floor(u * 3), 2) + 1;

        } else if (method < 0.84) {
            /* ── PETALS: distinct, soft curves in spiral rings ── */

            // Pick ring weighted by area
            var rndRing = Math.random();
            var ring = 0;
            for (var rr = 0; rr < NUM_RINGS; rr++) {
                if (rndRing < ringCDF[rr]) { ring = rr; break; }
            }

            var numP = petalsPerRing[ring];
            var petalIdx = Math.floor(Math.random() * numP);

            // Golden-angle rotation per ring → classic rose spiral
            var ringRot = ring * 137.508 * Math.PI / 180;
            // Small random jitter per petal for organic feel
            // More jitter for organic, imperfect petal placement
            var angleJitter = (Math.random() - 0.5) * 0.15;
            var baseAngle = (petalIdx / numP) * Math.PI * 2 + ringRot + angleJitter;

            // Slight random size variation per point
            var sizeVar = 0.82 + Math.random() * 0.36; // more size variation

            // Position within petal surface
            var along = Math.random();           // 0 = base, 1 = tip
            var across = Math.random() * 2 - 1;   // -1 to +1

            // Petal silhouette: soft teardrop (rounder, wider midpoint)
            var widthProfile = Math.pow(Math.sin(along * Math.PI), 0.4);
            var effectiveW = across * widthProfile * petalMaxW[ring] * sizeVar;

            // Radial distance from bloom center
            var localR = ringInnerR[ring] + along * petalLength[ring] * sizeVar;

            // Angular offset (convert linear width to angular)
            var angularW = effectiveW / Math.max(localR, 0.5);
            var angle = baseAngle + angularW;

            // XZ position in bloom disc (bloom faces upward)
            x = localR * Math.cos(angle);
            var zOff = localR * Math.sin(angle);
            z = zOff;

            // ── Y: 3D rose cup shape (soft natural curve) ──
            var zBase = baseHeight[ring];
            // Smooth sinusoidal rise instead of sharp peak
            var rise = Math.sin(along * Math.PI * 0.6) * petalRiseAmt[ring];
            // Gradual droop starting earlier for smoother curve
            var droop = 0;
            if (along > 0.45) {
                droop = Math.pow((along - 0.45) / 0.55, 1.6) * petalDroopAmt[ring];
            }
            // Softer edge lift
            var edgeLift = Math.pow(Math.abs(across * widthProfile), 1.8) * 0.3;
            // Gentler curl for outer petals
            var curl = 0;
            if (along > 0.4 && ring >= 2) {
                curl = Math.pow((along - 0.4) / 0.6, 1.8) * petalCurlFwd[ring];
                curl *= (0.4 + 0.6 * widthProfile);
            }
            // Subtle per-petal waviness for organic imperfection
            var petalWave = Math.sin(baseAngle * 3 + along * 5) * 0.15 * along;

            y = bloomCenterY - zBase - rise + droop - edgeLift - curl + petalWave;
            y += (Math.random() - 0.5) * 0.25;

            // Generous organic jitter for soft, natural edges
            x += (Math.random() - 0.5) * 0.2;
            z += (Math.random() - 0.5) * 0.2;

            layer = ring + 1;

        } else {
            /* ── STEM + CALYX + RECEPTACLE ── */
            var stemT = Math.random();
            var stemLen = 15;

            // The lowest point of the bowl-shaped bloom is the center bud
            var bloomBaseY = bloomCenterY - baseHeight[0];

            if (stemT < 0.10) {
                // ── RECEPTACLE (Đài hoa): cup holding the base of the petals ──
                var recFrac = stemT / 0.10;
                // Starts slightly above the lowest point to engulf the base, goes down
                y = bloomBaseY + 0.5 - recFrac * 1.5;
                // Radius: wide at top to match inner petals, rounding down to calyx
                var recR = 2.0 * Math.pow(1 - recFrac, 0.5);
                var recAngle = Math.random() * Math.PI * 2;
                var rr = Math.sqrt(Math.random()) * recR;
                x = Math.cos(recAngle) * rr + (Math.random() - 0.5) * 0.2;
                z = Math.sin(recAngle) * rr + (Math.random() - 0.5) * 0.2;
                y += (Math.random() - 0.5) * 0.2;
                layer = -1; // Green

            } else if (stemT < 0.20) {
                // ── CALYX: Smooth transition from receptacle to stem (No diagonal lines) ──
                var calyxFrac = (stemT - 0.10) / 0.10;
                var calyxStartY = bloomBaseY - 1.0;
                y = calyxStartY - calyxFrac * 1.5;

                // Radius tapers smoothly to match the stem
                var calyxRadius = (1 - calyxFrac) * 1.2 + 0.15;
                var calyxAngle = Math.random() * Math.PI * 2;

                x = Math.cos(calyxAngle) * calyxRadius;
                z = Math.sin(calyxAngle) * calyxRadius;

                x += (Math.random() - 0.5) * 0.15;
                y += (Math.random() - 0.5) * 0.15;
                z += (Math.random() - 0.5) * 0.15;
                layer = -1; // Green

            } else if (stemT < 0.70) {
                // ── STEM: very gentle curve below calyx ──
                var stemProg = (stemT - 0.20) / 0.50;
                // Stem starts exactly where calyx ends
                var stemStart = bloomBaseY - 2.5;
                y = stemStart - stemProg * stemLen;

                // Subtle curve: gentle lean, not exaggerated
                var stemCurveX = Math.sin(stemProg * Math.PI) * 0.5;
                var stemCurveZ = Math.sin(stemProg * Math.PI * 0.6) * 0.2;
                x = stemCurveX + (Math.random() - 0.5) * 0.2;
                z = stemCurveZ + (Math.random() - 0.5) * 0.2;

                // Thorns: tiny bumps along stem
                if (Math.random() < 0.03 && stemProg > 0.05) {
                    var thornSide = (Math.random() < 0.5) ? 1 : -1;
                    x += thornSide * 0.25;
                    z += (Math.random() - 0.5) * 0.15;
                }
                layer = -1;

            } else {
                // ── REALISTIC LEAVES: 3 distinct dense leaves at fixed nodes ──
                // Map 30% of particles to densely fill 3 solid leaves
                var leafProg = (stemT - 0.70) / 0.30;
                var leafIdx = Math.floor(leafProg * 3); // 0, 1, or 2

                // Details for each of the 3 leaves
                var nodeProgs = [0.25, 0.50, 0.78]; // Position along the stem
                var leafSides = [1, -1, 1]; // Alternate sides

                var nodeProg = nodeProgs[leafIdx];
                var leafSide = leafSides[leafIdx];

                // Get coordinates of the stem at this node
                var stemStart = bloomBaseY - 2.5;
                var nodeY = stemStart - nodeProg * stemLen;
                var nodeX = Math.sin(nodeProg * Math.PI) * 0.5;
                var nodeZ = Math.sin(nodeProg * Math.PI * 0.6) * 0.2;

                // Generate point within the solid leaf surface
                var u = Math.random(); // Custom distance along leaf (0 = stem, 1 = tip)
                // Use square root for more particles near the outer edges, providing a solid leaf fill
                var v = (Math.random() - 0.5) * 2.0;

                var leafLen = 7.8; // Increased from 6.5 to make leaves larger as requested

                // Leaf Profile: wider near base, tapering to a sharp tip
                var widthProfile = Math.sin(u * Math.PI) * 2.7; // Increased width from 2.2
                if (u > 0.4) {
                    widthProfile *= Math.pow(1 - (u - 0.4) / 0.6, 0.8); // Point down
                }

                // Serrated edge: fine zig-zag
                var serration = Math.sin(u * Math.PI * 20) * 0.15 * Math.abs(v); // Adjusted serration for bigger leaf
                var effectiveV = v * (widthProfile + serration);

                // Leaf extends outwards and droops down beautifully
                var petioleAngle = leafSide * 0.7; // Angle outwards
                var droop = Math.pow(u, 2.2) * 3.6; // Increased droop from 3.0 for longer leaf

                var lx = Math.cos(petioleAngle) * u * leafLen * leafSide;
                var ly = -droop;
                var lz = Math.sin(petioleAngle) * u * leafLen + effectiveV;

                // Curl edges slightly
                ly += Math.pow(Math.abs(v), 2) * 0.3;

                // Midrib vein density bonus
                if (Math.abs(v) < 0.1) ly -= 0.1;

                x = nodeX + lx + (Math.random() - 0.5) * 0.1;
                y = nodeY + ly + (Math.random() - 0.5) * 0.05;
                z = nodeZ + lz + (Math.random() - 0.5) * 0.1;

                layer = -1;
            }
        }

        points.push({ x: x, y: y, z: z, layer: layer });
    }
    return points;
}

/* ─── Heart SDF helper ──────────────────────────────────────────────────── */
function calcY(ct) {
    var cos2 = 2 * ct * ct - 1;
    var cos3 = 4 * ct * ct * ct - 3 * ct;
    var cos4 = 8 * ct * ct * ct * ct - 8 * ct * ct + 1;
    return 13 * ct - 5 * cos2 - 2 * cos3 - cos4;
}

/* ═══════════════════════════════════════════════════════════════════════════
 *  INIT
 * ═══════════════════════════════════════════════════════════════════════════ */
function init() {
    try {
        setupScene();
        createStarTexture();
        createHeart();
        createFallingParticles();
        createShootingStars();
        createBackgroundStars();
        setupEventListeners();
        animate();

        var audio = document.getElementById('bg-music');
        var hideFunc = function () {
            if (window._hasLoaded) return;
            window._hasLoaded = true;
            hideLoadingScreen();
        };

        if (audio && audio.readyState >= 3) {
            setTimeout(hideFunc, 500);
        } else if (audio) {
            audio.addEventListener('canplaythrough', hideFunc, { once: true });
            audio.addEventListener('error', hideFunc, { once: true }); // Handle load error
            setTimeout(hideFunc, 6000); // Fallback
        } else {
            setTimeout(hideFunc, 1500);
        }
    } catch (e) {
        console.error('Init error:', e);
        hideLoadingScreen();
    }
}

/* ─── Textures ──────────────────────────────────────────────────────────── */
function createStarTexture() {
    // Neutral white glow – lets programmatic vColor show through cleanly
    // (old blue-tinted texture was killing the red channel of heart colors)
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1.0)');
    g.addColorStop(0.12, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.30)');
    g.addColorStop(0.65, 'rgba(255,255,255,0.05)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    dotTexture = new THREE.CanvasTexture(c);

    // Star sparkle shape (4-point star)
    var c2 = document.createElement('canvas');
    c2.width = c2.height = 128;
    var ctx2 = c2.getContext('2d');
    var g2 = ctx2.createRadialGradient(64, 64, 0, 64, 64, 64);
    g2.addColorStop(0, 'rgba(255,255,255,1.0)');
    g2.addColorStop(0.1, 'rgba(255,240,245,1.0)');
    g2.addColorStop(0.3, 'rgba(255,150,180,0.6)');
    g2.addColorStop(1, 'rgba(255,100,150,0)');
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

    var aspect = window.innerWidth / window.innerHeight;
    // Tăng FOV nhẹ trên màn hình dọc
    var fov = aspect < 1 ? 70 : 65;
    camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 3000);

    // Điều chỉnh khoảng cách camera: Mobile gần hơn một chút để to hơn
    var initialZ = aspect < 1 ? 62 : 55;
    camera.position.set(0, 0, initialZ);

    renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('canvas-3d'), antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    if (THREE.OrbitControls) {
        controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.4;

        // Điều chỉnh tốc độ vuốt cho cảm giác mượt hơn trên touch
        var isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        controls.rotateSpeed = isMobile ? 0.7 : 0.5;
        controls.zoomSpeed = isMobile ? 0.8 : 0.6;

        controls.enablePan = false;
        controls.minDistance = 8;
        controls.maxDistance = aspect < 1 ? 70 : 55; // Điều chỉnh lại giới hạn xa nhất trên mobile
    }
}

/* ─── Shader material ───────────────────────────────────────────────────── */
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
            morphColor: { value: 0.0 }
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

/* ─── Rose color palette ─────────────────────────────────────────────────── */
function getRoseColor(rp) {
    var col;
    if (rp.layer === -1) {
        // Stem / calyx / leaves: vibrant emerald / neon green
        col = new THREE.Color(0x00ff44);
        col.lerp(new THREE.Color(0x22cc33), Math.random() * 0.5);
    } else if (rp.layer === -2) {
        // Inner buds (Nụ bên trong): Muted Amber / Golden Honey
        col = new THREE.Color(0xd4af37); // Metallic Gold
        col.lerp(new THREE.Color(0xb8860b), Math.random() * 0.5); // Dark Goldenrod
    } else if (rp.layer === -3) {
        // Purple Pistil (Nhụy tím): Very Deep Violet / Dark Indigo
        col = new THREE.Color(0x4b0082); // Indigo (Dark)
        col.lerp(new THREE.Color(0x300050), Math.random() * 0.5); // Even darker midnight purple
        if (Math.random() > 0.98) col.set(0x9966ff); // Extremely rare soft glow
    } else {
        // Purely RANDOM distribution of cool tones + scattered golden accents
        var rFloat = Math.random();

        if (rFloat < 0.10) {
            // Icy White / Brightest Cyan
            col = new THREE.Color(0xb3ffff);
            col.lerp(new THREE.Color(0xffffff), Math.random() * 0.5);
        } else if (rFloat < 0.15) {
            // Golden Sparkles! (5% chance of bright warm yellow accents)
            col = new THREE.Color(0xffea00);
            col.lerp(new THREE.Color(0xffbb00), Math.random() * 0.5);
        } else if (rFloat < 0.45) {
            // Bright Cyan / Aqua (Predominant)
            col = new THREE.Color(0x00ffff);
            col.lerp(new THREE.Color(0x00e6cc), Math.random() * 0.5);
        } else if (rFloat < 0.75) {
            // Sky Blue / Deep Cyan (Predominant)
            col = new THREE.Color(0x00bbff);
            col.lerp(new THREE.Color(0x0088ff), Math.random() * 0.5);
        } else if (rFloat < 0.90) {
            // Azure / Royal Blue
            col = new THREE.Color(0x2266ff);
            col.lerp(new THREE.Color(0x1144cc), Math.random() * 0.5);
        } else {
            // Deep Indigo / Cool Violet
            col = new THREE.Color(0x3322cc);
            col.lerp(new THREE.Color(0x220099), Math.random() * 0.5);
        }
    }

    if (Math.random() > 0.97) col.set(0xffffff);
    return col;
}

/* ═══════════════════════════════════════════════════════════════════════════
 *  CREATE HEART + ROSE PARTICLES
 *  Both particle groups (small & large) scatter to random star positions.
 *  Heart color: đỏ hồng (red-pink).
 * ═══════════════════════════════════════════════════════════════════════════ */
function createHeart() {
    var roseData = generateRosePoints(PARTICLE_COUNT);

    // Temp arrays (will be trimmed)
    var sRP = new Float32Array(PARTICLE_COUNT * 3);
    var sHP = new Float32Array(PARTICLE_COUNT * 3);
    var sSP = new Float32Array(PARTICLE_COUNT * 3);
    var sRC = new Float32Array(PARTICLE_COUNT * 3);
    var sHC = new Float32Array(PARTICLE_COUNT * 3);

    var lRP = new Float32Array(PARTICLE_COUNT * 3);
    var lHP = new Float32Array(PARTICLE_COUNT * 3);
    var lSP = new Float32Array(PARTICLE_COUNT * 3);
    var lRC = new Float32Array(PARTICLE_COUNT * 3);
    var lHC = new Float32Array(PARTICLE_COUNT * 3);
    var lTO = new Float32Array(PARTICLE_COUNT);
    var lTS = new Float32Array(PARTICLE_COUNT);

    // ── Heart colors: red-pink ──
    var hc1 = new THREE.Color(0xff1744);   // vibrant red
    var hc2 = new THREE.Color(0xff4081);   // warm pink

    var XMAX = 16, YMIN = -17, YMAX = 13, DEPTH = 15, S = 1.15;
    var sFilled = 0, lFilled = 0, roseIdx = 0;
    var MAX_TRIES = PARTICLE_COUNT * 30, tries = 0;

    while ((sFilled + lFilled) < PARTICLE_COUNT && tries < MAX_TRIES) {
        tries++;
        var rx = (Math.random() * 2 - 1) * XMAX;
        var ry = YMIN + Math.random() * (YMAX - YMIN);

        var absX = Math.abs(rx);
        var sin_t = Math.pow(absX / 16.0, 1.0 / 3.0);
        if (sin_t > 1.0) sin_t = 1.0;
        var cos_t = Math.sqrt(Math.max(0.0, 1.0 - sin_t * sin_t));

        var y1 = calcY(cos_t), y2 = calcY(-cos_t);
        var y_top = Math.max(y1, y2), y_bottom = Math.min(y1, y2);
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

        var heartX = rx * S + jx;
        var heartY = ry * S + jy;
        var heartZ = rz + jz;

        // Heart color: red-pink gradient
        var heartColor = hc1.clone().lerp(hc2, Math.random() * 0.5 + (1.0 - overallEdge) * 0.5);
        if (Math.random() > 0.96) heartColor.lerp(new THREE.Color(0xffaacc), 0.6);
        if (Math.random() > 0.99) heartColor.set(0xffffff);

        // Matching rose point
        var rp = roseData[roseIdx % roseData.length];
        roseIdx++;
        var roseColor = getRoseColor(rp);

        // Random scatter target (distant star sphere)
        var scTh = Math.random() * Math.PI * 2;
        var scPh = Math.acos(Math.random() * 2 - 1);
        var scD = 30 + Math.random() * 170;
        var scX = scD * Math.sin(scPh) * Math.cos(scTh);
        var scY = scD * Math.sin(scPh) * Math.sin(scTh);
        var scZ = scD * Math.cos(scPh);

        // Split into small (12%) or large (88%) group
        if (Math.random() < 0.12) {
            var i3 = sFilled * 3;
            sRP[i3] = rp.x; sRP[i3 + 1] = rp.y; sRP[i3 + 2] = rp.z;
            sHP[i3] = heartX; sHP[i3 + 1] = heartY; sHP[i3 + 2] = heartZ;
            sSP[i3] = scX; sSP[i3 + 1] = scY; sSP[i3 + 2] = scZ;
            sRC[i3] = roseColor.r; sRC[i3 + 1] = roseColor.g; sRC[i3 + 2] = roseColor.b;
            sHC[i3] = heartColor.r; sHC[i3 + 1] = heartColor.g; sHC[i3 + 2] = heartColor.b;
            sFilled++;
        } else {
            var i3 = lFilled * 3;
            lRP[i3] = rp.x; lRP[i3 + 1] = rp.y; lRP[i3 + 2] = rp.z;
            lHP[i3] = heartX; lHP[i3 + 1] = heartY; lHP[i3 + 2] = heartZ;
            lSP[i3] = scX; lSP[i3 + 1] = scY; lSP[i3 + 2] = scZ;
            lRC[i3] = roseColor.r; lRC[i3 + 1] = roseColor.g; lRC[i3 + 2] = roseColor.b;
            lHC[i3] = heartColor.r; lHC[i3 + 1] = heartColor.g; lHC[i3 + 2] = heartColor.b;
            lTO[lFilled] = Math.random() * 10;
            lTS[lFilled] = 0.6 + Math.random() * 2.5;
            lFilled++;
        }
    }

    smallCount = sFilled;
    largeCount = lFilled;

    // Trim arrays
    smallRosePos = new Float32Array(sRP.subarray(0, sFilled * 3));
    smallHeartPos = new Float32Array(sHP.subarray(0, sFilled * 3));
    smallScatPos = new Float32Array(sSP.subarray(0, sFilled * 3));

    largeRosePos = new Float32Array(lRP.subarray(0, lFilled * 3));
    largeHeartPos = new Float32Array(lHP.subarray(0, lFilled * 3));
    largeScatPos = new Float32Array(lSP.subarray(0, lFilled * 3));
    largeTwinkleOff = new Float32Array(lTO.subarray(0, lFilled));
    largeTwinkleSpd = new Float32Array(lTS.subarray(0, lFilled));

    // ── Small particles ──
    var sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(smallRosePos), 3));
    sGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sRC.subarray(0, sFilled * 3)), 3));
    sGeo.setAttribute('color2', new THREE.BufferAttribute(new Float32Array(sHC.subarray(0, sFilled * 3)), 3));
    heartSmallPts = new THREE.Points(sGeo, createCustomMaterial(0.45));
    scene.add(heartSmallPts);

    // ── Large particles ──
    var lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(largeRosePos), 3));
    lGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(lRC.subarray(0, lFilled * 3)), 3));
    lGeo.setAttribute('color2', new THREE.BufferAttribute(new Float32Array(lHC.subarray(0, lFilled * 3)), 3));
    heartLargePts = new THREE.Points(lGeo, createCustomMaterial(1.20));
    scene.add(heartLargePts);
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

/* ─── Falling particles from rose ────────────────────────────────────────── */
function createFallingParticles() {
    var geo = new THREE.BufferGeometry();
    fallingPositions = new Float32Array(FALLING_COUNT * 3);
    fallingVelocities = new Float32Array(FALLING_COUNT);
    fallingOffsets = new Float32Array(FALLING_COUNT);
    var colors = new Float32Array(FALLING_COUNT * 3);

    for (var i = 0; i < FALLING_COUNT; i++) {
        var i3 = i * 3;
        // Initial position: around the bloom
        resetFallingParticle(i);

        fallingVelocities[i] = 0.02 + Math.random() * 0.06; // Slower: 0.02 to 0.08
        fallingOffsets[i] = Math.random() * 100;

        // Colors: Rich cool-toned palette (Cyan, Sky Blue, Azure, Indigo, Purple, Icy White)
        var rColor = Math.random();
        var col = new THREE.Color();

        if (rColor < 0.15) {
            col.set(0x00ffff); // Cyan
        } else if (rColor < 0.35) {
            col.set(0x00bbff); // Sky Blue
        } else if (rColor < 0.55) {
            col.set(0x2266ff); // Azure / Royal Blue
        } else if (rColor < 0.75) {
            col.set(0x3322cc); // Deep Indigo
        } else if (rColor < 0.90) {
            col.set(0x9900ff); // Purple / Violet
        } else {
            col.set(0xecfaff); // Icy White
        }

        // Add a slight random variation to each color for a more organic look
        col.lerp(new THREE.Color(0xffffff), Math.random() * 0.2);

        colors[i3] = col.r; colors[i3 + 1] = col.g; colors[i3 + 2] = col.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(fallingPositions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('color2', new THREE.BufferAttribute(colors.slice(), 3)); // Dummy color2 for material

    var fallingMat = createCustomMaterial(0.6);
    fallingMat.uniforms.opacity.value = 0.8;
    fallingParticles = new THREE.Points(geo, fallingMat);
    scene.add(fallingParticles);
}

function resetFallingParticle(i) {
    var i3 = i * 3;
    var angle = Math.random() * Math.PI * 2;
    var radius = Math.random() * 7.5; // Increased from 4.5
    fallingPositions[i3] = Math.cos(angle) * radius;
    // Start within the bloom height range
    fallingPositions[i3 + 1] = 2.0 + (Math.random() - 0.5) * 2.0;
    fallingPositions[i3 + 2] = Math.sin(angle) * radius;
}

/* ─── Shooting Stars ─────────────────────────────────────────────────────── */
function createShootingStars() {
    var geo = new THREE.BufferGeometry();
    var totalParticles = MAX_SHOOTING_STARS * SHOOTING_STAR_TRAIL;
    var positions = new Float32Array(totalParticles * 3);
    var colors = new Float32Array(totalParticles * 3);

    for (var i = 0; i < MAX_SHOOTING_STARS; i++) {
        shootingStars.push({
            active: false,
            progress: 0,
            speed: 0.005 + Math.random() * 0.012,
            start: new THREE.Vector3(),
            end: new THREE.Vector3(),
            waitTime: Math.random() * 200 // Initial delay
        });
    }

    // Initialize with white/light blue colors
    for (var j = 0; j < totalParticles; j++) {
        var j3 = j * 3;
        colors[j3] = 0.9; colors[j3 + 1] = 0.95; colors[j3 + 2] = 1.0;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('color2', new THREE.BufferAttribute(colors.slice(), 3));

    var ssMat = createCustomMaterial(2.2); // Increased from 1.4
    ssMat.uniforms.opacity.value = 0.0; // Start hidden
    shootingStarPoints = new THREE.Points(geo, ssMat);
    scene.add(shootingStarPoints);
}

function resetShootingStar(star) {
    var dist = 250 + Math.random() * 350; // Closer: 250 to 600 instead of 300-800
    var theta1 = Math.random() * Math.PI * 2;
    var phi1 = Math.acos(Math.random() * 2 - 1);
    star.start.set(
        dist * Math.sin(phi1) * Math.cos(theta1),
        dist * Math.sin(phi1) * Math.sin(theta1),
        dist * Math.cos(phi1)
    );

    var theta2 = theta1 + (Math.random() - 0.5) * 2.0; // Move towards other side
    var phi2 = phi1 + (Math.random() - 0.5) * 2.0;
    star.end.set(
        dist * Math.sin(phi2) * Math.cos(theta2),
        dist * Math.sin(phi2) * Math.sin(theta2),
        dist * Math.cos(phi2)
    );

    star.progress = 0;
    star.active = true;
    star.speed = 0.015 + Math.random() * 0.025; // Random high speed
}

function animateShootingStars() {
    if (!shootingStarPoints) return;
    var posAttr = shootingStarPoints.geometry.attributes.position;
    var activeCount = 0;

    for (var i = 0; i < MAX_SHOOTING_STARS; i++) {
        var star = shootingStars[i];
        if (!star.active) {
            star.waitTime--;
            if (star.waitTime <= 0) {
                resetShootingStar(star);
            }
            // Hide trail if inactive
            for (var t = 0; t < SHOOTING_STAR_TRAIL; t++) {
                posAttr.array[(i * SHOOTING_STAR_TRAIL + t) * 3 + 1] = -5000;
            }
            continue;
        }

        activeCount++;
        star.progress += star.speed;
        if (star.progress > 1.2) { // 1.2 to allow tail to exit
            star.active = false;
            star.waitTime = 50 + Math.random() * 250; // Lowered wait: was 100-600
            continue;
        }

        // Update trail particles
        for (var t = 0; t < SHOOTING_STAR_TRAIL; t++) {
            var i3 = (i * SHOOTING_STAR_TRAIL + t) * 3;
            // Trails follow with progress delay
            var p = star.progress - (t * 0.005); // Tighter trail
            if (p < 0 || p > 1) {
                posAttr.array[i3 + 1] = -5000;
            } else {
                posAttr.array[i3] = star.start.x + (star.end.x - star.start.x) * p;
                posAttr.array[i3 + 1] = star.start.y + (star.end.y - star.start.y) * p;
                posAttr.array[i3 + 2] = star.start.z + (star.end.z - star.start.z) * p;
            }
        }
    }
    posAttr.needsUpdate = true;
    shootingStarPoints.material.uniforms.opacity.value = activeCount > 0 ? 1.0 : 0.0;
}

/* ─── Misc helpers ──────────────────────────────────────────────────────── */
function hideLoadingScreen() {
    var spinner = document.getElementById('loader-spinner');
    var btn = document.getElementById('start-btn');
    var el = document.getElementById('loading-screen');

    if (spinner && btn) {
        spinner.style.display = 'none';
        btn.style.display = 'block';
        btn.addEventListener('click', function () {
            if (el) {
                el.style.opacity = '0';
                setTimeout(function () { el.style.display = 'none'; }, 1000);
            }
            var audio = document.getElementById('bg-music');
            if (audio) {
                audio.play().catch(function () { });
            }
        });
    } else if (el) {
        el.style.opacity = '0';
        setTimeout(function () { el.style.display = 'none'; }, 1000);
    }
}

function setupEventListeners() {
    window.addEventListener('resize', function () {
        var aspect = window.innerWidth / window.innerHeight;
        camera.aspect = aspect;

        // Cập nhật FOV và khoảng cách giới hạn khi xoay ngang/dọc màn hình
        camera.fov = aspect < 1 ? 70 : 65;
        if (controls) controls.maxDistance = aspect < 1 ? 70 : 55;

        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        var scale = window.innerHeight * 0.5;
        if (heartSmallPts) heartSmallPts.material.uniforms.screenScale.value = scale;
        if (heartLargePts) heartLargePts.material.uniforms.screenScale.value = scale;
        if (backgroundStars) backgroundStars.material.uniforms.screenScale.value = scale;
    });

    var audio = document.getElementById('bg-music');
}

function smoothstep(x) {
    x = Math.max(0, Math.min(1, x));
    return x * x * (3 - 2 * x);
}

/* ═══════════════════════════════════════════════════════════════════════════
 *  ANIMATION LOOP
 *
 *  Phase 1  dist 50 → 40   Rose morphs into Heart
 *  Phase 2  dist 40 → 14   Heart stays solid (RED-PINK visible zone)
 *  Phase 3  dist 14 →  8   Heart scatters + 3D text fades in
 * ═══════════════════════════════════════════════════════════════════════════ */
function animate() {
    requestAnimationFrame(animate);
    if (controls) controls.update();

    var distance = camera.position.distanceTo(new THREE.Vector3(0, 0, 0));
    var time = Date.now() * 0.001;

    // ── Phase 1: Rose → Heart morph ──
    var roseToHeartStart = 50;
    var roseToHeartEnd = 40;
    var targetMorph;
    if (distance >= roseToHeartStart) {
        targetMorph = 0;
    } else if (distance <= roseToHeartEnd) {
        targetMorph = 1;
    } else {
        targetMorph = smoothstep(1 - (distance - roseToHeartEnd) / (roseToHeartStart - roseToHeartEnd));
    }
    morphProgress += (targetMorph - morphProgress) * 0.04;
    morphProgress = Math.max(0, Math.min(1, morphProgress));

    // ── Phase 3: Heart → Scatter ──
    var heartToScatterThreshold = 14;   // was 18 → wider heart zone
    var targetZoom = (distance < heartToScatterThreshold) ? 1 : 0;
    zoomLevel += (targetZoom - zoomLevel) * 0.012;  // slower scatter (was 0.025)
    var effectiveZoom = zoomLevel * Math.pow(morphProgress, 2);

    // Fade in final message when scattered
    var finalMsg = document.getElementById('final-message');
    if (finalMsg) {
        if (effectiveZoom > 0.6) {
            var msgOpacity = smoothstep((effectiveZoom - 0.6) / 0.4);
            finalMsg.style.opacity = msgOpacity;
            finalMsg.style.transform = 'translate(-50%, -50%) scale(' + (0.95 + 0.05 * msgOpacity) + ')';
        } else {
            finalMsg.style.opacity = 0;
        }
    }

    // ── Animate small particles ──
    if (heartSmallPts) {
        var sPos = heartSmallPts.geometry.attributes.position;
        for (var i = 0; i < smallCount; i++) {
            var i3 = i * 3;
            var pulse = Math.sin(time * 1.5 + smallRosePos[i3] * 0.15) * 0.015 * (1 - effectiveZoom);

            var curX = smallRosePos[i3] + (smallHeartPos[i3] - smallRosePos[i3]) * morphProgress;
            var curY = smallRosePos[i3 + 1] + (smallHeartPos[i3 + 1] - smallRosePos[i3 + 1]) * morphProgress;
            var curZ = smallRosePos[i3 + 2] + (smallHeartPos[i3 + 2] - smallRosePos[i3 + 2]) * morphProgress;

            var sfX = smallScatPos[i3] + Math.sin(time * 0.08 + i) * 20.0 * effectiveZoom;
            var sfY = smallScatPos[i3 + 1] + Math.cos(time * 0.05 + i * 0.1) * 20.0 * effectiveZoom;
            var sfZ = smallScatPos[i3 + 2] + Math.sin(time * 0.1 + i * 0.2) * 20.0 * effectiveZoom;

            sPos.array[i3] = curX * (1 + pulse) * (1 - effectiveZoom) + sfX * effectiveZoom;
            sPos.array[i3 + 1] = curY * (1 + pulse) * (1 - effectiveZoom) + sfY * effectiveZoom;
            sPos.array[i3 + 2] = curZ * (1 + pulse) * (1 - effectiveZoom) + sfZ * effectiveZoom;
        }
        sPos.needsUpdate = true;
        heartSmallPts.material.uniforms.opacity.value = 0.9 - effectiveZoom * 0.3;
        heartSmallPts.material.uniforms.pointSize.value = 0.45 + effectiveZoom * 0.3;
        heartSmallPts.material.uniforms.transition.value = effectiveZoom;
        heartSmallPts.material.uniforms.morphColor.value = morphProgress;
    }

    // ── Animate large particles ──
    if (heartLargePts) {
        var lPos = heartLargePts.geometry.attributes.position;
        for (var j = 0; j < largeCount; j++) {
            var j3 = j * 3;
            var pulse2 = Math.sin(time * 1.5 + largeRosePos[j3] * 0.15) * 0.015 * (1 - effectiveZoom);

            var lCurX = largeRosePos[j3] + (largeHeartPos[j3] - largeRosePos[j3]) * morphProgress;
            var lCurY = largeRosePos[j3 + 1] + (largeHeartPos[j3 + 1] - largeRosePos[j3 + 1]) * morphProgress;
            var lCurZ = largeRosePos[j3 + 2] + (largeHeartPos[j3 + 2] - largeRosePos[j3 + 2]) * morphProgress;

            var lfX = largeScatPos[j3];
            var lfY = largeScatPos[j3 + 1];
            var lfZ = largeScatPos[j3 + 2];

            var shimmer = 1.0;
            if (effectiveZoom > 0) {
                shimmer = 1.0 + effectiveZoom * 0.15 * Math.sin(time * largeTwinkleSpd[j] + largeTwinkleOff[j]);
                lfX += Math.sin(time * 0.08 + largeTwinkleOff[j]) * 20.0 * effectiveZoom;
                lfY += Math.cos(time * 0.05 + largeTwinkleSpd[j]) * 20.0 * effectiveZoom;
                lfZ += Math.sin(time * 0.1 + j) * 20.0 * effectiveZoom;
            }

            lPos.array[j3] = (lCurX * (1 + pulse2)) * (1 - effectiveZoom) + lfX * shimmer * effectiveZoom;
            lPos.array[j3 + 1] = (lCurY * (1 + pulse2)) * (1 - effectiveZoom) + lfY * shimmer * effectiveZoom;
            lPos.array[j3 + 2] = (lCurZ * (1 + pulse2)) * (1 - effectiveZoom) + lfZ * shimmer * effectiveZoom;
        }
        lPos.needsUpdate = true;
        heartLargePts.material.uniforms.opacity.value = 0.9 - effectiveZoom * 0.3;
        heartLargePts.material.uniforms.pointSize.value = 1.2 + effectiveZoom * 0.8;
        heartLargePts.material.uniforms.transition.value = effectiveZoom;
        heartLargePts.material.uniforms.morphColor.value = morphProgress;
    }



    // ── Background stars ──
    if (backgroundStars) {
        var bgPos = backgroundStars.geometry.attributes.position;
        for (var k = 0; k < BG_STAR_COUNT; k++) {
            var k3 = k * 3;
            var bgShimmer = 1 + 0.004 * Math.sin(time * bgTwinkleSpeeds[k] + bgTwinkleOffsets[k]);
            var dx = Math.sin(time * 0.06 + bgTwinkleOffsets[k]) * 50.0;
            var dy = Math.cos(time * 0.04 + bgTwinkleSpeeds[k]) * 50.0;
            var dz = Math.sin(time * 0.08 + k) * 50.0;
            bgPos.array[k3] = (bgStarPositions[k3] + dx) * bgShimmer;
            bgPos.array[k3 + 1] = (bgStarPositions[k3 + 1] + dy) * bgShimmer;
            bgPos.array[k3 + 2] = (bgStarPositions[k3 + 2] + dz) * bgShimmer;
        }
        bgPos.needsUpdate = true;

        backgroundStars.material.uniforms.opacity.value = 1.0 - effectiveZoom * 0.15;
        backgroundStars.material.uniforms.pointSize.value = 1.5;

        backgroundStars.rotation.y -= 0.0002;
        backgroundStars.rotation.x -= 0.0001;
    }

    // ── Falling particles animation ──
    if (fallingParticles) {
        // Only show and animate particles when in Rose phase
        if (morphProgress < 0.1) {
            fallingParticles.visible = true;
            var fPos = fallingParticles.geometry.attributes.position;
            for (var n = 0; n < FALLING_COUNT; n++) {
                var n3 = n * 3;
                // Fall down
                fPos.array[n3 + 1] -= fallingVelocities[n];
                // Gentle sway - slightly increased for drifting feel
                fPos.array[n3] += Math.sin(time + fallingOffsets[n]) * 0.015;
                fPos.array[n3 + 2] += Math.cos(time * 0.8 + fallingOffsets[n]) * 0.015;

                // Reset if fallen too far
                if (fPos.array[n3 + 1] < -20) {
                    resetFallingParticle(n);
                }
            }
            fPos.needsUpdate = true;
            // Rapid fade out as morph starts
            fallingParticles.material.uniforms.opacity.value = 0.8 * (1.0 - morphProgress * 10.0);
        } else {
            fallingParticles.visible = false;
        }
    }

    if (controls) controls.autoRotate = (effectiveZoom < 0.5);

    animateShootingStars();

    renderer.render(scene, camera);
}

/* ─── Start ─────────────────────────────────────────────────────────────── */
init();
