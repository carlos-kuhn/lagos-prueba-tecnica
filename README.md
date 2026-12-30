# Prueba técnica Grupo Lagos (LiquiVerde)

LiquiVerde es una plataforma de retail que ayuda a armar la lista de compras más sostenible posible dentro de un presupuesto. Analiza cada producto en tres ejes (económico, ambiental y social), genera la lista óptima con un algoritmo de mochila y muestra el ahorro y el CO₂ evitado frente a una compra promedio.

### Demo en línea

| | URL |
|---|---|
| **Aplicación** | https://lagos-prueba-tecnica.vercel.app |
| API | https://lagos-prueba-tecnica.onrender.com |
| Documentación de la API (Swagger) | https://lagos-prueba-tecnica.onrender.com/docs |

> El backend usa el plan gratuito de Render, que suspende el servicio tras 15 minutos sin uso. **La primera petición puede tardar unos 50 segundos** mientras el servidor despierta; las siguientes responden al instante.

### Stack Elegido:
- Frontend: React + Vite
- Backend: Python (FastAPI)
- Base de Datos: SQLite
- Bonus: Docker + Docker Compose, despliegue en la nube (Render + Vercel), tests con pytest, tema claro y oscuro, ficha del producto con Open Food Facts en vivo, PWA instalable

### Funcionalidades
- **Lista optimizada:** el usuario elige categorías, cantidades y presupuesto, y obtiene la lista con mejor score promedio, la tienda recomendada, el ahorro y el CO₂ evitado. Puede comparar la lista óptima de cada tienda y elegir otra.
- **Análisis de productos:** búsqueda con autocompletado (productos, marcas y categorías) o por código de barras, con el scoring de los tres ejes, Green-Score, Nutri-Score, NOVA, CO₂, el precio en cada tienda y la ficha de Open Food Facts (foto, ingredientes, alérgenos y tabla nutricional).
- **Alternativas mejores:** en el análisis de cada producto se sugieren hasta 3 alternativas de su categoría, con el motivo (más score, ahorro o menos CO₂).
- **App instalable (PWA):** desde la demo en línea se puede instalar en el celular o el computador ("Agregar a pantalla de inicio" en Android, o el ícono de instalar en la barra de direcciones de Chrome). La interfaz carga sin conexión y muestra las últimas consultas guardadas.
- **¿Cómo funciona?:** explicación del score y de la lista optimizada para el usuario, con un ejemplo.

## Instrucciones de ejecución

### Opción 1: Docker (recomendada)

Requisito: [Docker Desktop](https://www.docker.com/products/docker-desktop/) abierto.

```bash
git clone https://github.com/carlos-kuhn/lagos-prueba-tecnica.git
cd lagos-prueba-tecnica
cp .env.example .env        # en PowerShell: Copy-Item .env.example .env
docker compose up --build
```

La primera vez tarda uno o dos minutos. Después:

| Servicio | URL |
|---|---|
| Aplicación (frontend) | http://localhost:5173 |
| API (backend) | http://localhost:8000 |
| Documentación interactiva de la API (Swagger) | http://localhost:8000/docs |

La base de datos se crea y se carga con el dataset de ejemplo automáticamente al arrancar. Para detener todo, `Ctrl + C` o `docker compose down`.

> Abre la aplicación en `localhost` y no en `127.0.0.1`: el backend solo acepta peticiones (CORS) desde `http://localhost:5173`.

### Opción 2: sin Docker

Requisitos: Python 3.12 y Node.js 24.

**Backend** (en una terminal):
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate         # en macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

**Frontend** (en otra terminal):
```bash
cd frontend
npm install
npm run dev
```

> La PWA solo se activa en la versión compilada (`npm run build`), como la de Vercel. En el modo de desarrollo (`npm run dev` o Docker) no se registra el *service worker*, para que los cambios se vean al instante.

### Tests

```bash
cd backend
pytest -v
```

Los tests cubren el scoring (cada fórmula, el precio por kg o litro, el precio más bajo entre tiendas y los datos faltantes, como la sal sin Nutri-Score) la sustitución (que no se sugiera a sí mismo, que descarte opciones peores o mucho menos sostenibles, que prefiera envases de tamaño parecido y el cálculo del ahorro y del CO₂ para la misma cantidad), la mochila (que respete el presupuesto, que detecte cuando no hay solución, el desempate por precio, el efecto de la cantidad y un caso donde un algoritmo voraz fallaría) y el cliente de Open Food Facts (la lectura de la ficha, la caché, el `User-Agent`, el timeout y los errores de la API). Los tests de Open Food Facts simulan la API, así que no necesitan conexión a internet.

Con Docker corriendo, también se pueden ejecutar dentro del contenedor:
```bash
docker compose exec backend pytest -v
```

### Reiniciar la base de datos

La base SQLite queda en `backend/data/app.db`. Si se borra, se regenera desde el dataset al volver a arrancar el backend.

## Despliegue

La aplicación está desplegada con planes gratuitos: el backend en [Render](https://render.com) y el frontend en [Vercel](https://vercel.com). Ambos se conectan al repositorio de GitHub y se vuelven a desplegar automáticamente con cada push a la rama `master`.

### Backend en Render (Web Service)

| Campo | Valor |
|---|---|
| Root Directory | `backend` |
| Runtime | Python |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| Instance Type | Free |

Variables de entorno:

| Variable | Valor |
|---|---|
| `PYTHON_VERSION` | `3.12.6` |
| `CORS_ORIGINS` | `https://lagos-prueba-tecnica.vercel.app,http://localhost:5173` |

La base SQLite se crea y se carga con el dataset en cada arranque, así que no hace falta una base de datos externa. Como el disco del plan gratuito es temporal, cualquier cambio se pierde al reiniciar, lo que no afecta a esta aplicación porque los datos vienen del dataset fijo.

### Frontend en Vercel

| Campo | Valor |
|---|---|
| Root Directory | `frontend` |
| Framework Preset | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |

Variable de entorno (Production y Preview):

| Variable | Valor |
|---|---|
| `VITE_API_URL` | `https://lagos-prueba-tecnica.onrender.com` |

`VITE_API_URL` se incorpora al compilar el frontend: si cambia, hay que volver a desplegar (Redeploy).

**Orden recomendado:** primero el backend (para obtener su URL), luego el frontend con `VITE_API_URL` apuntando al backend y, por último, agregar la URL del frontend a `CORS_ORIGINS` en Render. El valor de `CORS_ORIGINS` debe llevar el origen exacto, sin `/` al final.

## APIs y variables de entorno

### Variables de entorno

No se necesita ninguna API key. Todas las variables tienen un valor por defecto, así que `.env` puede quedar igual que `.env.example`.

| Variable | Dónde se usa | Valor por defecto | Descripción |
|---|---|---|---|
| `DATABASE_URL` | Backend | `sqlite:///./data/app.db` | Conexión a la base de datos (SQLAlchemy) |
| `OFF_USER_AGENT` | Backend | `LiquiVerde/1.0 (prueba tecnica)` | Identificación de la aplicación ante Open Food Facts |
| `CORS_ORIGINS` | Backend | `http://localhost:5173` | Orígenes del frontend que pueden llamar a la API, separados por coma |
| `VITE_API_URL` | Frontend | `http://localhost:8000` | URL del backend. En Docker la define `docker-compose.yml` |

### APIs públicas

- **Open Food Facts:** se usó para construir el dataset. De cada producto se obtuvo el código de barras, el nombre, la cantidad, el Green-Score, el Nutri-Score, el NOVA y el CO₂ por kg (datos de Agribalyse). La búsqueda se hizo con `search.openfoodfacts.org`, porque los endpoints de búsqueda indicados en el enunciado (`/api/v2/search`) hoy requieren una cuenta; la consulta por código de barras (`/api/v2/product/{barcode}`) sigue siendo pública.
- **Los algoritmos usan solo el dataset fijo.** Es una decisión de diseño: la optimización es reproducible, los tests son deterministas y la lista optimizada no depende de la disponibilidad ni de los límites de peticiones de servicios externos (Open Food Facts responde `429 Too Many Requests` con consultas seguidas).
- **La ficha del producto sí consulta Open Food Facts en vivo** (`GET /products/{barcode}/details`): la foto del envase, los ingredientes, los alérgenos y la tabla nutricional se obtienen por código de barras desde `backend/app/open_food_facts.py`. Ese cliente envía un `User-Agent` propio (como pide Open Food Facts), usa un timeout de 8 segundos, guarda las respuestas en una caché en memoria por 24 horas y convierte cualquier falla de la API en un error `502` con un mensaje claro. Si Open Food Facts no responde, solo falta esa ficha: el análisis, el scoring y la lista siguen funcionando.
- **Precios (Tesco API):** no existe una API pública de precios de supermercados chilenos, así que los precios y las tiendas del dataset son simulados, en rangos realistas en pesos chilenos.
- **Carbon Interface:** no se usó, porque sus estimaciones son para electricidad, vuelos y envíos, no para alimentos. El CO₂ de Open Food Facts es específico de cada producto.

### Endpoints del backend

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/categories` | Categorías disponibles y cantidad de productos de cada una |
| `GET` | `/products?q=&category=` | Búsqueda por nombre, marca o código de barras, con el scoring de cada producto |
| `GET` | `/products/{barcode}` | Análisis de un producto: scoring, indicadores, valores estimados y precio en cada tienda. `404` si no existe |
| `GET` | `/products/{barcode}/alternatives` | Sustitución inteligente: hasta 3 alternativas de la misma categoría, con la ganancia de score, el ahorro y el CO₂ evitado. `404` si no existe |
| `GET` | `/products/{barcode}/details` | Ficha consultada en vivo a Open Food Facts: foto, ingredientes, alérgenos y tabla nutricional. `502` si la API externa falla |
| `POST` | `/lists/optimize` | Lista optimizada (mochila), alternativas por tienda, ahorro y CO₂ evitado. `422` si la entrada no es válida |

Ejemplo de `POST /lists/optimize`:
```json
{
  "budget": 15000,
  "items": [
    {"category": "leche", "quantity": 2},
    {"category": "arroz", "quantity": 1}
  ]
}
```

## Dataset de ejemplo

Está en `backend/seed/` y se carga automáticamente al arrancar el backend:

- `products.csv`: 122 productos chilenos reales de 23 categorías (leche, arroz, aceite, fideos, yogur, queso, pan de molde, etc.), con su código de barras real, Green-Score y Nutri-Score (1 = A … 5 = E), NOVA (1 a 4) y CO₂ por kg. La columna `estimated` indica qué valores fueron estimados (ver "Uso de IA").
- `stores.csv`: 4 tiendas ficticias en Santiago.
- `prices.csv`: 420 precios simulados. Cada producto está en 3 o 4 tiendas.

## Estructura del proyecto

```
backend/
├── app/
│   ├── main.py              # API: endpoints y carga inicial
│   ├── models.py            # tablas Product, Store y Price
│   ├── schemas.py           # validación de la entrada de la API
│   ├── seed.py              # carga del dataset
│   ├── shopping_list.py     # arma las opciones por tienda, calcula ahorro e impacto
│   ├── open_food_facts.py   # cliente de Open Food Facts (ficha del producto, con caché)
│   └── algorithms/
│       ├── scoring.py       # scoring de sostenibilidad
│       ├── knapsack.py      # mochila de elección múltiple (función pura)
│       └── substitution.py  # sustitución inteligente de productos (función pura)
├── seed/                    # dataset de ejemplo (CSV)
└── tests/
frontend/
└── src/
    ├── api.js               # cliente de la API
    └── components/          # lista optimizada, análisis de productos y componentes reutilizables
```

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

El algoritmo genera la lista de compras con mejor score promedio que se puede comprar dentro del presupuesto del usuario. Se basa en las siguientes asunciones:

1. El usuario elige las categorías que quiere comprar (por ejemplo, leche, arroz y aceite), la cantidad de cada una y un presupuesto. El algoritmo decide qué producto comprar de cada categoría.
2. Cada categoría aparece una sola vez en la lista y se elige un solo producto por categoría, aunque se puedan comprar varias unidades de él. Por ejemplo, se pueden comprar 2 mayonesas Kraft, pero no 1 Kraft y 1 Hellmann's, porque ambas son de la categoría mayonesa.
3. Todos los productos se compran en una misma tienda, para que el usuario haga una sola compra. El algoritmo se ejecuta en cada tienda y se elige la tienda cuya lista tiene el mejor score promedio. Se descartan las tiendas que no venden alguna de las categorías pedidas.
4. Si el presupuesto no alcanza ni siquiera para la lista más barata posible, no se genera una lista optimizada: se sugiere la lista más barata que contiene todas las categorías, junto con el presupuesto mínimo necesario.
5. El objetivo es maximizar el score promedio de la lista sin superar el presupuesto. El presupuesto representa lo que el usuario está dispuesto a gastar, así que el costo se controla como restricción y, dentro de ella, se busca la opción más sostenible. No es obligatorio gastar todo el presupuesto, y si dos listas tienen el mismo score, se elige la más barata.

**Por qué es una mochila de elección múltiple:** cada categoría es un grupo de opciones (los productos de esa categoría en la tienda) y se elige exactamente una opción por grupo. El "peso" de cada opción es su precio multiplicado por la cantidad pedida, el "valor" es su *scoring* multiplicado por la cantidad y la capacidad de la mochila es el presupuesto. Es multi-objetivo porque el *scoring* combina los ejes económico, ambiental y social, y el presupuesto actúa como restricción.

**Cómo se resuelve:** con programación dinámica. `dp[c]` guarda el mejor score total que se puede lograr gastando exactamente `c` pesos con las categorías procesadas hasta ese momento. Se procesa una categoría a la vez y, para cada presupuesto posible `c` y cada opción de la categoría:
```
nuevo_dp[c] = max(dp[c - precio_opción × cantidad] + score_opción × cantidad)
```
Al final se elige, entre todos los costos que no superan el presupuesto, el de mayor score. Como los costos se recorren de menor a mayor, en caso de empate queda la lista más barata. Luego se reconstruye qué opción se eligió en cada categoría, recorriendo las categorías hacia atrás.

El score promedio de la lista se pondera por unidades: una categoría de la que se compran 6 unidades pesa más que una de la que se compra 1. Como el total de unidades es fijo, maximizar la suma de los scores equivale a maximizar el promedio. Los precios están en múltiplos de $10, así que el presupuesto se recorre en pasos de $10.

Complejidad: `O(categorías × opciones por categoría × presupuesto / 10)` por tienda. A diferencia de un algoritmo voraz (elegir siempre el mejor producto de cada categoría), la programación dinámica garantiza la solución óptima sin pasarse del presupuesto.

**Ahorro e impacto:** una vez elegida la lista, se compara con una compra promedio, sin afectar la optimización:
```
ahorro         = Σ (precio promedio de la categoría − precio elegido) × cantidad
co2_evitado_kg = Σ (CO₂ promedio de la categoría − CO₂ elegido) × cantidad
```
donde el CO₂ de un producto es `co2_per_kg × cantidad / 1000`. Si el resultado es negativo, la interfaz lo muestra como sobrecosto o CO₂ adicional.

### Sustitución Inteligente de Productos

Dado un producto, el algoritmo sugiere hasta 3 alternativas de su **misma categoría** que sean una mejor compra. Combina tres criterios: sostenibilidad, ahorro y similitud del envase. Es una función pura (`backend/app/algorithms/substitution.py`) que recibe los datos ya calculados y no usa la base de datos.

Para cada candidato de la categoría (excepto el mismo producto):

```
ganancia_score = score_candidato − score_original
ahorro_pct     = 100 × (precio_kg_original − precio_kg_candidato) / precio_kg_original
beneficio      = ganancia_score + 0,5 × ahorro_pct
similitud      = 0,5 + 0,5 × min(tamaño_original, tamaño_candidato) / max(tamaño_original, tamaño_candidato)
rank           = beneficio × similitud
```

- **Beneficio:** cada punto de score vale lo mismo que un 2 % de ahorro. Así una alternativa puede convenir por ser más sostenible, más barata o ambas cosas.
- **Similitud:** vale 1 si los envases son del mismo tamaño y baja hasta 0,5 cuanto más distintos son. Así se sugieren primero los reemplazos naturales (un yogur de 155 g por otro de 120 g, antes que por uno de 800 g).
- **Filtros:** solo se sugieren alternativas con beneficio positivo y que no pierdan más de 5 puntos de score. Nunca se recomienda algo más barato pero mucho menos sostenible.
- **Ahorro y CO₂ para la misma cantidad:** se calculan para la cantidad del producto original, usando el precio por kilo o litro (el mejor entre tiendas). Por ejemplo, *"Ahorras $78 por 120 g"*.
- Las alternativas se ordenan por `rank`, de mayor a menor. Si el producto ya es de los mejores de su categoría, no se sugiere nada.

Complejidad: `O(n log n)` por producto, donde `n` es la cantidad de productos de la categoría.

**Limitación:** las alternativas se buscan dentro de la misma categoría del dataset. Por ejemplo, la categoría "aceite" incluye aceites de oliva y vegetales, así que para un aceite de oliva se pueden sugerir aceites vegetales más baratos.

## Uso de IA

Utilicé Claude para ayudarme a inicializar el proyecto, ordenar prioridades y estimar tiempos.
Además, Claude generó los datasets en base a productos reales y estimó los puntajes de *green_score*, *nutriscore*, *nova* y *co2_per_kg* para los productos que no contaban con esta información. Para ello, se basó en la mediana de los valores reales de otros productos de la misma categoría y marca, o de la misma categoría si no había datos de esa marca. Solo en el caso del NOVA del arroz usó otros productos chilenos de Open Food Facts que no están en el dataset. Los valores estimados quedan identificados en la columna `estimated` de `products.csv`, y la sal no tiene Nutri-Score porque según sus reglas no aplica. Los precios y las tiendas del dataset son simulados.

En el backend, el modelo de datos, la carga del dataset y el scoring los escribí yo con guía de Claude, que además corrigió la versión final de la carga del dataset. El código de la mochila, el servicio de listas, los endpoints y los tests lo escribió Claude a partir del diseño y los supuestos que definí, y yo lo revisé, lo probé y lo documenté.

El frontend lo desarrolló Claude a partir de mis indicaciones sobre las funcionalidades y el comportamiento de la interfaz (por ejemplo, poder elegir otra tienda en la comparación para ver su lista, el tema claro y oscuro, el autocompletado y la pestaña que explica el score). Incluye la pantalla de lista optimizada, el análisis de productos, el cliente de la API y su configuración en Docker. Yo lo revisé y lo probé. También escribió el cliente de Open Food Facts para la ficha del producto, el algoritmo de sustitución inteligente (a partir de los criterios que acordamos: sostenibilidad, ahorro y similitud del envase) y los tests de ambos.
