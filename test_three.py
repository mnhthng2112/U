import urllib.request

url = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'
response = urllib.request.urlopen(url)
data = response.read().decode('utf-8')

print("FontLoader in three.js:", "FontLoader" in data)
print("TextGeometry in three.js:", "TextGeometry" in data)
