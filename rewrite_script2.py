import re

with open("script.js", "r") as f:
    code = f.read()

# 1. Remove create3DText() and textMesh
code = code.replace("var dotTexture, textMesh;", "var dotTexture;\nvar textPoints = [];")
code = code.replace("create3DText();", "initTextPoints();")

# 2. Add initTextPoints function
init_text_func = """/* ─── Extract Text Particles from Canvas ───────────────────────────────── */
function initTextPoints() {
    var c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 1024, 256);
    
    // Draw Vietnamese text
    ctx.font = 'bold 90px "-apple-system", "Segoe UI", Roboto, Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Chúc mừng em', 512, 128);
    
    // Read pixels
    var imgData = ctx.getImageData(0, 0, 1024, 256).data;
    
    // Sample densely to get a clean particle shape
    for (var y = 0; y < 256; y += 2) {
        for (var x = 0; x < 1024; x += 2) {
            var idx = (y * 1024 + x) * 4;
            if (imgData[idx] > 128) {
                textPoints.push({
                    x: (x - 512) * 0.08,
                    y: -(y - 128) * 0.08
                });
            }
        }
    }
}
"""

# replace the old create3DText function
old_create3DText_regex = r'/\* ─── "Chúc mừng em" 3D Text.*?scene\.add\(textMesh\);\s*\}\);?\s*\}'
code = re.sub(old_create3DText_regex, init_text_func, code, flags=re.DOTALL)

# 3. Clean up the lights added recently
lights_code_regex = r'// Add lighting for 3D Text.*?scene\.add\(camera\);'
code = re.sub(lights_code_regex, '', code, flags=re.DOTALL)

# 4. Modify scatteredPositions logic in createHeart
# Find the exact scatteredPositions logic block
old_scatter_regex = r'// Target scattered stars\s*var th2 = Math\.random\(\) \* Math\.PI \* 2;.*?scatteredPositions\[i3 \+ 2\] = d2 \* Math\.cos\(ph2\);'
new_scatter_code = """// Scatter target: 30% become 3D text particles, 70% become background stars
        var isText = (Math.random() < 0.3);
        if (isText && textPoints.length > 0) {
            var tp = textPoints[Math.floor(Math.random() * textPoints.length)];
            // Extrude text in Z to make it truly 3-Dimensional, with slight X/Y jitter 
            scatteredPositions[i3]     = tp.x + (Math.random() - 0.5) * 0.2;
            scatteredPositions[i3 + 1] = tp.y + (Math.random() - 0.5) * 0.2;
            scatteredPositions[i3 + 2] = (Math.random() - 0.5) * 3.5; 
        } else {
            var th2 = Math.random() * Math.PI * 2;
            var ph2 = Math.acos(Math.random() * 2 - 1);
            var d2  = 250 + Math.random() * 700;
            scatteredPositions[i3]     = d2 * Math.sin(ph2) * Math.cos(th2);
            scatteredPositions[i3 + 1] = d2 * Math.sin(ph2) * Math.sin(th2);
            scatteredPositions[i3 + 2] = d2 * Math.cos(ph2);
        }"""
code = re.sub(old_scatter_regex, new_scatter_code, code, flags=re.DOTALL)

# 5. Remove textMesh animate logic
old_anim_regex = r'// ── "Chúc mừng em" 3D Text appears when fully zoomed in ──.*?if \(textMesh\) \{.*?\b\}\s*'
code = re.sub(old_anim_regex, '', code, flags=re.DOTALL)


# Write back
with open("script.js", "w") as f:
    f.write(code)
print("Rewritten script")
