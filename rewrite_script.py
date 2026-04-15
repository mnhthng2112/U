import re

with open("script.js", "r") as f:
    code = f.read()

# 1. Add Text variables and FontLoader
code = code.replace("var dotTexture, msgEl;", "var dotTexture, textMesh;")

# 2. Add create3DText(), remove createMessage()
code = code.replace("createMessage();", "create3DText();")

create3D_func = """/* ─── "Chúc mừng em" 3D Text ───────────────────────────────────────────── */
function create3DText() {
    var loader = new THREE.FontLoader();
    loader.load('https://cdn.jsdelivr.net/npm/three/examples/fonts/helvetiker_bold.typeface.json', function (font) {
        var textGeo = new THREE.TextGeometry('Chuc mung em', {
            font: font,
            size: 2.2,
            height: 0.6,
            curveSegments: 12,
            bevelEnabled: true,
            bevelThickness: 0.1,
            bevelSize: 0.1,
            bevelOffset: 0,
            bevelSegments: 4
        });
        textGeo.computeBoundingBox();
        var centerOffset = - 0.5 * (textGeo.boundingBox.max.x - textGeo.boundingBox.min.x);
        
        // Glowy 3D Material
        var matFront = new THREE.MeshStandardMaterial({ 
            color: 0xffaabb, 
            emissive: 0xff0040,
            emissiveIntensity: 0.4,
            roughness: 0.1,
            metalness: 0.8,
            transparent: true, 
            opacity: 0 
        });
        var matSide = new THREE.MeshStandardMaterial({ 
            color: 0xff0040, 
            emissive: 0x440011,
            roughness: 0.3,
            metalness: 0.6,
            transparent: true, 
            opacity: 0 
        });
        
        textMesh = new THREE.Mesh(textGeo, [matFront, matSide]);
        textMesh.position.x = centerOffset;
        textMesh.position.y = 0;
        textMesh.position.z = 2; // In front
        
        scene.add(textMesh);
    });
}"""
code = re.sub(r'/\* ─── "Chúc mừng em" message ───(.*?|\n)*?userSelect.*?\}\);?\n?\}', create3D_func, code, flags=re.DOTALL)

# 3. Add lights in setupScene
lights_code = """
    // Add lighting for 3D Text
    var ambient = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambient);
    var pointLight = new THREE.PointLight(0xff2266, 2, 100);
    camera.add(pointLight); // Attaching light to camera so it faces the text
    scene.add(camera);
"""
code = code.replace("renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));", "renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));\n" + lights_code)

# 4. Change scatteredPositions back to stars
flower_target = re.search(r'// Target state when zoomed in: A Beautiful 3D Magic Flower(.*?|\n)*?scatteredPositions\[i3 \+ 2\] = fz;', code, re.DOTALL).group(0)
star_target = """        // Target scattered stars
        var th2 = Math.random() * Math.PI * 2;
        var ph2 = Math.acos(Math.random() * 2 - 1);
        var d2  = 350 + Math.random() * 700;
        scatteredPositions[i3]     = d2 * Math.sin(ph2) * Math.cos(th2);
        scatteredPositions[i3 + 1] = d2 * Math.sin(ph2) * Math.sin(th2);
        scatteredPositions[i3 + 2] = d2 * Math.cos(ph2);"""
code = code.replace(flower_target, star_target)

# 5. Modify animate to handle textMesh
old_anim_msg = r"// ── \"Chúc mừng em\" appears when fully zoomed in ──\s*if \(msgEl\) \{.*?msgEl\.style\.opacity = showMsg \? '1' : '0';\s*\}"
new_anim_msg = """// ── "Chúc mừng em" 3D Text appears when fully zoomed in ──
    if (textMesh) {
        var showMsg = (zoomLevel > 0.82 && distance < threshold * 0.8);
        var targetOpacity = showMsg ? 1 : 0;
        
        textMesh.material[0].opacity += (targetOpacity - textMesh.material[0].opacity) * 0.05;
        textMesh.material[1].opacity += (targetOpacity - textMesh.material[1].opacity) * 0.05;
        
        // Gentle float effect
        var y_base = 0;
        textMesh.position.y = y_base + Math.sin(time * 2) * 0.3;
        textMesh.rotation.x = Math.sin(time * 1.5) * 0.08;
        textMesh.rotation.y = Math.sin(time * 1.2) * 0.08;
    }"""
code = re.sub(old_anim_msg, new_anim_msg, code, flags=re.DOTALL)

with open("script.js", "w") as f:
    f.write(code)

print("Rewritten script.js")
