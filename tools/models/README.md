# Обработка 3D-моделей машин

Скачанная с Sketchfab модель (glTF) уменьшается для браузера: убираются дубли и салон, детали склеиваются по материалам, треугольники упрощаются, нормали пересчитываются, файл сжимается (meshopt).

```
npm i @gltf-transform/cli@4      # ставит core/functions/extensions и meshoptimizer
# Cobalt (колёса по именам узлов roda.NNN):
node proc.mjs  scene.gltf cobalt_hi.glb 0.08 0.004
node proc.mjs  scene.gltf cobalt_lo.glb 0.02 0.02 1
# Остальные (колёса по материалам, настройка в json):
node proc2.mjs scene.gltf spark_hi.glb  0.06 0.003 spark.json
node proc2.mjs scene.gltf spark_lo.glb  0.015 0.02 spark.json 1   # 1 = без сидений
```
Аргументы: доля треугольников, допустимая ошибка, (json), без сидений. В игре материалы назначаются по именам из `src/models.js` (MODEL_SRC).
