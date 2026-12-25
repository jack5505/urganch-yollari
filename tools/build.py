# Собирает игру в один файл index.html: src/template.html + src/game.js + data/data.json
import os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = lambda *a: os.path.join(root, *a)
t = open(p('src', 'template.html'), encoding='utf-8').read()
g = open(p('src', 'game.js'), encoding='utf-8').read()
import re
g = re.sub(r'/\*@include ([\w.]+)\*/', lambda m: open(p('src', m.group(1)), encoding='utf-8').read(), g)
d = open(p('data', 'data.json'), encoding='utf-8').read().replace('</', '<\\/')
head = ('<!doctype html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">\n</head>\n<body>\n')
open(p('index.html'), 'w', encoding='utf-8').write(head + t.replace('__DATA__', d).replace('__GAME__', g) + '\n</body>\n</html>\n')
print('index.html готов')
