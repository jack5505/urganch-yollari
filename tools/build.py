# Собирает игру в один файл index.html: src/template.html + src/game.js + data/data.json
import os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = lambda *a: os.path.join(root, *a)
t = open(p('src', 'template.html'), encoding='utf-8').read()
g = open(p('src', 'game.js'), encoding='utf-8').read()
d = open(p('data', 'data.json'), encoding='utf-8').read().replace('</', '<\\/')
open(p('index.html'), 'w', encoding='utf-8').write(t.replace('__DATA__', d).replace('__GAME__', g))
print('index.html готов')
