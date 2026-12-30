# LiquiVerde · Prueba técnica Grupo Lagos

Plataforma que arma la lista de compras **más sostenible dentro de un presupuesto**. Evalúa cada producto en tres ejes (económico, ambiental y social), elige la mejor combinación con un algoritmo de mochila y muestra el ahorro y el CO₂ evitado frente a una compra promedio.

| | |
|---|---|
| **Aplicación** | https://lagos-prueba-tecnica.vercel.app |
| API (Swagger) | https://lagos-prueba-tecnica.onrender.com/docs |

> El backend usa el plan gratuito de Render: tras 15 minutos sin uso se suspende, y **la primera petición puede tardar unos 50 segundos**.

**Stack:** React + Vite · Python (FastAPI) · SQLite · Docker Compose · Render + Vercel · pytest

## Qué cubre del enunciado

| Enunciado | Estado | Cómo |
|---|---|---|
| **Backend** · Análisis de productos y sostenibilidad | ✅ | Scoring de 3 ejes por producto |
| Optimización de listas multi-criterio | ✅ | Mochila de elección múltiple (programación dinámica) |
| Cálculo de ahorros e impacto ambiental *(bonus)* | ✅ | Ahorro y CO₂ frente a una compra promedio |
| Recomendaciones de sustitución *(bonus)* | ✅ | Hasta 3 alternativas por producto |
| **Frontend** · Escáner de productos | ✅ / ❌ | Búsqueda con autocompletado o escribiendo el código de barras. **Sin cámara** |
| Generador de listas optimizadas | ✅ | Por pasos, editable y con recálculo automático |
| Dashboard de ahorros e impacto *(bonus)* | Parcial | Ahorro, CO₂ y score de cada lista. **Sin historial** entre listas |
| Comparador de productos y alternativas *(bonus)* | ✅ | Comparación entre tiendas y alternativas de cada producto |
| Mapa de tiendas y rutas eficientes *(bonus)* | ❌ | No implementado |
| **Algoritmos obligatorios** (mínimo 2) | ✅ 3 de 3 | Mochila multi-objetivo, scoring de sostenibilidad y sustitución inteligente |
| Algoritmos opcionales: planificación temporal, rutas, recompensas | ❌ | No implementados |
| **APIs** · Open Food Facts | ✅ | Para construir el dataset y, en vivo, para la ficha del producto |
| USDA, Tesco, Carbon Interface, Nominatim | ❌ | Ver [APIs](#apis-y-variables-de-entorno) |
| **Bonus** · Docker, despliegue en la nube, tests, PWA | ✅ | 34 tests; la app se puede instalar en el celular |
| **Entregables** · Repositorio, README, dataset de ejemplo, uso de IA | ✅ | |

Extras no pedidos: tema claro y oscuro, ficha del producto con foto, ingredientes y tabla nutricional, y una pestaña que explica el score al usuario.

## Ejecución local

**Con Docker** (requiere Docker Desktop abierto):

```bash
git clone https://github.com/carlos-kuhn/lagos-prueba-tecnica.git
cd lagos-prueba-tecnica
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
docker compose up --build
```

Aplicación en http://localhost:5173 y API en http://localhost:8000/docs. La base de datos se crea y se carga con el dataset al arrancar. Abre la app en `localhost` (no en `127.0.0.1`), porque el CORS solo permite ese origen.

**Sin Docker** (Python 3.12 y Node.js 24), en dos terminales:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

```bash
cd frontend
npm install
npm run dev
```

**Tests:** `cd backend` y `pytest -v` (o `docker compose exec backend pytest -v`). Cubren las fórmulas del scoring, la mochila (presupuesto, caso sin solución, desempate, cantidades y un caso donde un algoritmo voraz falla), la sustitución y el cliente de Open Food Facts, este último con la API simulada.

La PWA solo se activa en la versión compilada (`npm run build`), como la de Vercel. Para reiniciar los datos, borra `backend/data/app.db`.

## Despliegue

Render (backend) y Vercel (frontend) se despliegan solos con cada push a `master`.

| Render · Web Service | | Vercel | |
|---|---|---|---|
| Root Directory | `backend` | Root Directory | `frontend` |
| Build Command | `pip install -r requirements.txt` | Framework | Vite |
| Start Command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` | Build / Output | `npm run build` / `dist` |
| `PYTHON_VERSION` | `3.12.6` | `VITE_API_URL` | `https://lagos-prueba-tecnica.onrender.com` |
| `CORS_ORIGINS` | `https://lagos-prueba-tecnica.vercel.app,http://localhost:5173` | | |

Orden: primero el backend, luego el frontend con `VITE_API_URL` y al final `CORS_ORIGINS` con la URL exacta del frontend, sin `/` final. `VITE_API_URL` se incorpora al compilar: si cambia, hay que volver a desplegar. En Render, SQLite se regenera desde el dataset en cada arranque.

## APIs y variables de entorno

No se necesita ninguna API key. Todas las variables tienen valor por defecto.

| Variable | Valor por defecto | Uso |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./data/app.db` | Base de datos |
| `CORS_ORIGINS` | `http://localhost:5173` | Orígenes del frontend permitidos, separados por coma |
| `OFF_USER_AGENT` | `LiquiVerde/1.0 (prueba tecnica)` | Identificación ante Open Food Facts |
| `VITE_API_URL` | `http://localhost:8000` | URL del backend (en Docker la define `docker-compose.yml`) |

- **Open Food Facts:** el dataset se construyó con sus datos (código de barras, Green-Score, Nutri-Score, NOVA y CO₂ de Agribalyse). La búsqueda se hizo con `search.openfoodfacts.org`, porque `/api/v2/search` hoy exige una cuenta. En la app, la **ficha del producto** (foto, ingredientes, alérgenos y tabla nutricional) se consulta en vivo por código de barras, con `User-Agent`, timeout de 8 s, caché de 24 h y error `502` si la API falla. Los algoritmos usan solo el dataset fijo: así son reproducibles y no dependen de un servicio externo, que además limita las peticiones (`429`).
- **Precios (Tesco):** no existe una API pública de precios de supermercados chilenos, así que **los precios y las tiendas son simulados**.
- **No se usaron:** Carbon Interface (estima electricidad, vuelos y envíos, no alimentos), USDA (no aporta datos de sostenibilidad) ni Nominatim (no hay mapa).

| Endpoint | Descripción |
|---|---|
| `GET /categories` | Categorías y cantidad de productos |
| `GET /products?q=&category=` | Búsqueda con el scoring de cada producto |
| `GET /products/{barcode}` | Análisis: scoring, indicadores y precio por tienda (`404` si no existe) |
| `GET /products/{barcode}/alternatives` | Sustitución inteligente |
| `GET /products/{barcode}/details` | Ficha en vivo de Open Food Facts (`502` si falla) |
| `POST /lists/optimize` | Lista optimizada, alternativas por tienda, ahorro y CO₂ (`422` si la entrada no es válida) |

Ejemplo: `POST /lists/optimize` con `{"budget": 15000, "items": [{"category": "leche", "quantity": 2}, {"category": "arroz", "quantity": 1}]}`.

## Dataset de ejemplo

En `backend/seed/`: **122 productos chilenos reales** de 23 categorías con su código de barras (`products.csv`), **4 tiendas ficticias** en Santiago (`stores.csv`) y **420 precios simulados** (`prices.csv`). Green-Score y Nutri-Score van de 1 (A) a 5 (E) y NOVA de 1 a 4. La columna `estimated` marca los valores estimados (ver [Uso de IA](#uso-de-ia)).

## Estructura

```
backend/app/
├── main.py               # endpoints y carga inicial
├── models.py · schemas.py · seed.py
├── shopping_list.py      # opciones por tienda, ahorro e impacto
├── open_food_facts.py    # ficha del producto (API externa, con caché)
└── algorithms/
    ├── scoring.py
    ├── knapsack.py       # función pura
    └── substitution.py   # función pura
frontend/src/
├── api.js                # cliente de la API
└── components/
```

## Algoritmos

### 1. Scoring de sostenibilidad

Cada producto recibe un puntaje de 0 a 100 (más alto = mejor), promedio de tres ejes que pesan lo mismo:

```
score_economico = 100 × precio_kg_minimo_categoria / precio_kg_producto
score_ambiental = avg(green_score, 100 × co2_minimo_categoria / co2_producto)
score_social    = avg(nutriscore, nova)
scoring         = avg(score_economico, score_ambiental, score_social)
```

- **Precio por kg o litro** (`precio / cantidad × 1000`), con el precio más bajo entre tiendas. Así un envase grande no sale perjudicado.
- **Escalas:** Green-Score y Nutri-Score A = 100, B = 75, C = 50, D = 25, E = 0. NOVA 1 = 100, 2 = 66,67, 3 = 33,33, 4 = 0.
- **Proporción respecto del mejor, no min-max:** con min-max, un yogur que emite 1,98 kg de CO₂ frente a 1,89 (4,8 % más) obtendría 0. Con la proporción obtiene 95,5, y una diferencia pequeña resta pocos puntos.
- **Datos faltantes:** cada promedio usa solo los valores disponibles. Por ejemplo, la sal no tiene Nutri-Score (no aplica), así que su eje social es solo NOVA.

### 2. Mochila multi-objetivo

Genera la lista con **mejor score promedio que no supera el presupuesto**. El presupuesto es lo que el usuario está dispuesto a gastar, así que el costo es la restricción y la sostenibilidad es el objetivo.

**Supuestos:**
1. El usuario elige categorías, cantidades y presupuesto; el algoritmo elige el producto de cada categoría.
2. Un solo producto por categoría, aunque se compren varias unidades (2 mayonesas Kraft, pero no 1 Kraft y 1 Hellmann's).
3. Todo se compra en una misma tienda. El algoritmo se ejecuta en cada tienda que vende todas las categorías y se recomienda la de mejor score.
4. Si no alcanza ni para la lista más barata, se muestra esa lista con el presupuesto mínimo necesario.
5. No es obligatorio gastar todo el presupuesto. En un empate de score, gana la lista más barata.

**Modelo:** cada categoría es un grupo y se elige exactamente una opción por grupo. Peso = precio × cantidad, valor = scoring × cantidad, capacidad = presupuesto. Es multi-objetivo porque el scoring combina los tres ejes.

**Programación dinámica:** `dp[c]` es el mejor score gastando exactamente `c` pesos con las categorías procesadas:

```
nuevo_dp[c] = max(dp[c − precio × cantidad] + score × cantidad)
```

Se elige el mejor `c` que no supera el presupuesto, recorriendo de menor a mayor costo (así el empate queda en la lista más barata), y luego se reconstruye la selección hacia atrás. El promedio se pondera por unidades; como el total de unidades es fijo, maximizar la suma equivale a maximizar el promedio. Los precios son múltiplos de $10, así que el presupuesto se recorre en pasos de $10.

Complejidad: `O(categorías × opciones × presupuesto / 10)` por tienda. A diferencia de un algoritmo voraz, garantiza la solución óptima.

**Ahorro e impacto** (no afectan la optimización):

```
ahorro         = Σ (precio promedio de la categoría − precio elegido) × cantidad
co2_evitado_kg = Σ (CO₂ promedio de la categoría − CO₂ elegido) × cantidad
```

El CO₂ de un producto es `co2_per_kg × cantidad / 1000`. Si la lista cuesta más que el promedio, la interfaz lo muestra como "Pagas $X más".

### 3. Sustitución inteligente

Sugiere hasta 3 alternativas de la misma categoría combinando sostenibilidad, ahorro y similitud del envase:

```
ganancia_score = score_candidato − score_original
ahorro_pct     = 100 × (precio_kg_original − precio_kg_candidato) / precio_kg_original
beneficio      = ganancia_score + 0,5 × ahorro_pct
similitud      = 0,5 + 0,5 × min(tamaño_original, tamaño_candidato) / max(…)
rank           = beneficio × similitud
```

- Cada punto de score vale lo mismo que un 2 % de ahorro.
- La similitud prioriza reemplazos naturales: un yogur de 155 g por otro de 120 g antes que por uno de 800 g.
- Solo se sugieren alternativas con beneficio positivo y que no pierdan más de 5 puntos de score.
- El ahorro y el CO₂ se calculan para la misma cantidad que el original ("Ahorras $78 por 120 g").

Complejidad: `O(n log n)` por producto. **Limitación:** se compara dentro de la categoría del dataset, y "aceite" incluye oliva y vegetal.

## Uso de IA

Usé Claude para inicializar el proyecto, ordenar prioridades y estimar tiempos.

**Dataset:** Claude lo generó a partir de productos reales de Open Food Facts. Estimó los valores faltantes de Green-Score, Nutri-Score, NOVA y CO₂ con la mediana de productos de la misma categoría y marca, o de la misma categoría si no había datos de la marca. Solo para el NOVA del arroz usó otros arroces chilenos de Open Food Facts que no están en el dataset. Los valores estimados quedan marcados en la columna `estimated`. Los precios y las tiendas son simulados.

**Backend:** el modelo de datos, la carga del dataset y el scoring los escribí yo con guía de Claude, que corrigió la versión final de la carga del dataset. El código de la mochila, el servicio de listas y los endpoints lo escribió Claude a partir del diseño y los supuestos que definí. También escribió el cliente de Open Food Facts, la sustitución inteligente (con los criterios que acordamos: sostenibilidad, ahorro y similitud del envase) y los tests. Yo lo revisé, lo probé y lo documenté.

**Frontend:** lo desarrolló Claude a partir de mis indicaciones sobre las funcionalidades y el comportamiento de la interfaz, como elegir otra tienda en la comparación, el tema claro y oscuro, el autocompletado, la lista editable y la pestaña que explica el score. También hizo su configuración en Docker y la PWA. Yo lo revisé y lo probé.

**Documentación:** Claude redactó buena parte de este README a partir de las decisiones que tomamos, y yo lo revisé.
