const fs = require('fs');
const https = require('https');

https.get('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', (res) => {
    let data = '';
    res.on('data', (c) => data += c);
    res.on('end', () => {
        console.log("FontLoader in three.js:", data.includes("FontLoader"));
        console.log("TextGeometry in three.js:", data.includes("TextGeometry"));
    });
});
