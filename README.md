# Prueba técnica Grupo Lagos (LiquiVerde)

### Stack Elegido:
- Frontend: React + Vite
- Backend: Python (FastAPI)
- Base de Datos: SQLite
- Bonus: Docker + Docker Compose

## Instrucciones de ejecución

## APIs y variables de entorno

## Algoritmos

### Mochila Multi-objetivo

### Sistema de Scoring de Sostenibilidad
El *scoring* es una puntuación de 0 a 100 (más alto = mejor) que se calcula para cada producto a partir de:

- `precio_unitario`: cuánto cuesta el producto por kilogramo o litro, comparado con el más barato de su categoría. Como todos los productos están en gramos o mililitros, el precio unitario es:
  ```
  precio_unitario = (precio_producto / cantidad) * 1000
  ```
  donde `precio_producto` es el precio más bajo entre las tiendas donde el producto está disponible. El más barato de la categoría obtiene 100, y uno que cuesta el doble por kilo obtiene 50:
  ```
  score_precio = 100 * precio_minimo_categoria / precio_unitario
  ```
  (económico)
- `green_score`: indicador del impacto medioambiental. Se mide en letras de A a E, por lo que su puntaje es A = 100, B = 75, C = 50, D = 25, E = 0. (ambiental)
- `co2_per_kg`: emisiones de CO₂ por kilogramo, comparadas con las del producto que menos emite en su categoría. El que menos emite obtiene 100, y uno que emite el doble obtiene 50:
  ```
  score_co2 = 100 * co2_minimo_categoria / co2_producto
  ```
  (ambiental)
- `nutriscore`: puntaje de calidad nutricional. Se mide en letras de A a E, por lo que su puntaje es A = 100, B = 75, C = 50, D = 25, E = 0. (social)
- `nova`: nivel de procesamiento del alimento. Se mide de 1 a 4, por lo que su puntaje es 1 = 100, 2 = 66,67, 3 = 33,33, 4 = 0. (social)

Finalmente, el *scoring* es el promedio de los ejes económico, ambiental y social. Los tres ejes pesan lo mismo:
```
score_economico = score_precio
```
```
score_ambiental = avg(green_score, score_co2)
```
```
score_social = avg(nutriscore, nova)
```
```
scoring = avg(score_economico, score_ambiental, score_social)
```

### Sustitución Inteligente de Productos

## Uso de IA

Utilicé Claude para ayudarme a inicializar el proyecto, ordenar prioridades y estimar tiempos.
Además, Claude generó los datasets en base a productos reales y estimó los puntajes de *green_score*, *nutriscore*, *nova* y *co2_per_kg* para los productos que no contaban con esta información. Para ello, se basó en la mediana de los valores reales de otros productos de la misma categoría y marca, o de la misma categoría si no había datos de esa marca. Solo en el caso del NOVA del arroz usó otros productos chilenos de Open Food Facts que no están en el dataset. Los valores estimados quedan identificados en la columna `estimated` de `products.csv`, y la sal no tiene Nutri-Score porque según sus reglas no aplica. Los precios y las tiendas del dataset son simulados.