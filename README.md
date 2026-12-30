# Prueba técnica Grupo Lagos (LiquiVerde)

### Stack Elegido:
- Frontend: React + Vite
- Backend: Python (FastAPI)
- Base de Datos: SQLite
- Bonus: Docker + Docker Compose

## Instrucciones de ejecución

## APIs y variables de entorno

## Algoritmos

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

### Mochila Multi-objetivo

### Mochila Multi-objetivo

El algoritmo genera la lista de compras con mejor score promedio que se puede comprar dentro del presupuesto del usuario. Se basa en las siguientes asunciones:

1. El usuario elige las categorías que quiere comprar (por ejemplo, leche, arroz y aceite) y un presupuesto. El algoritmo decide qué producto comprar de cada categoría.
2. Cada categoría aparece una sola vez en la lista y se elige un solo producto por categoría, aunque se puedan comprar varias unidades de él.
3. Todos los productos se compran en una misma tienda, para que el usuario haga una sola compra. El algoritmo se ejecuta en cada tienda y se elige la tienda cuya lista tiene el mejor score promedio. Se descartan las tiendas que no venden alguna de las categorías pedidas.
4. Si el presupuesto no alcanza ni siquiera para la lista más barata posible, no se genera una lista optimizada: se sugiere la lista más barata que contiene todas las categorías, junto con el presupuesto mínimo necesario.
5. El objetivo es maximizar el score promedio de la lista sin superar el presupuesto. El presupuesto representa lo que el usuario está dispuesto a gastar, así que el costo se controla como restricción y, dentro de ella, se busca la opción más sostenible. No es obligatorio gastar todo el presupuesto, y si dos listas tienen el mismo score, se elige la más barata.

**Por qué es una mochila de elección múltiple:** cada categoría es un grupo de opciones (los productos de esa categoría en la tienda) y se elige exactamente una opción por grupo. El "peso" de cada opción es su precio, el "valor" es su *scoring* y la capacidad de la mochila es el presupuesto. Es multi-objetivo porque el *scoring* combina los ejes económico, ambiental y social, y el presupuesto actúa como restricción.

**Cómo se resuelve:** con programación dinámica. `dp[c]` guarda el mejor score total que se puede lograr gastando como máximo `c` pesos con las categorías procesadas hasta ese momento. Se procesa una categoría a la vez y, para cada presupuesto posible `c` y cada opción de la categoría:
```
nuevo_dp[c] = max(dp[c - precio_opción] + score_opción)
```
Al final se reconstruye qué opción se eligió en cada categoría. Como cada lista tiene exactamente un producto por categoría, maximizar la suma de los scores equivale a maximizar el promedio. Los precios están en múltiplos de $10, así que el presupuesto se recorre en pasos de $10.

Complejidad: `O(categorías × opciones por categoría × presupuesto / 10)` por tienda. A diferencia de un algoritmo voraz (elegir siempre el mejor producto de cada categoría), la programación dinámica garantiza la solución óptima sin pasarse del presupuesto.

**Ahorro e impacto:** una vez elegida la lista, se compara con una compra promedio, sin afectar la optimización:
```
ahorro         = Σ precio promedio de cada categoría − Σ precio de la lista elegida
co2_evitado_kg = Σ CO₂ promedio de cada categoría − Σ CO₂ de la lista elegida
```
donde el CO₂ de un producto es `co2_per_kg × cantidad / 1000`.


## Uso de IA

Utilicé Claude para ayudarme a inicializar el proyecto, ordenar prioridades y estimar tiempos.
Además, Claude generó los datasets en base a productos reales y estimó los puntajes de *green_score*, *nutriscore*, *nova* y *co2_per_kg* para los productos que no contaban con esta información. Para ello, se basó en la mediana de los valores reales de otros productos de la misma categoría y marca, o de la misma categoría si no había datos de esa marca. Solo en el caso del NOVA del arroz usó otros productos chilenos de Open Food Facts que no están en el dataset. Los valores estimados quedan identificados en la columna `estimated` de `products.csv`, y la sal no tiene Nutri-Score porque según sus reglas no aplica. Los precios y las tiendas del dataset son simulados.