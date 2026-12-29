# Prueba técnica Grupo Lagos (LiquiVerde)

## Stack Elegido

- Frontend: React + Vite
- Backend: Python (FastAPI/Flask/Django)
- Base de Datos: SQLite
- Bonus: Docker + Docker Compose

## Uso de IA

Utilicé Claude para ayudarme a inicializar el proyecto, ordenar prioridades y estimar tiempos.
Además, Claude generó los datasets en base a los productos reales y estimó puntajes de *green_score*, *nutriscore*, *nova* y *co2_per_kg* para productos que no contaban con esta información, se basó en la mediana de los valores reales de otros productos de la misma categoría y marca, o de la misma categoría si no había datos de esa marca. Solo en el caso del NOVA del arroz usó otros productos chilenos de Open Food Facts que no están en el dataset. Los valores estimados quedan identificados en la columna estimated de products.csv, y la sal no tiene Nutri-Score porque según sus reglas no aplica. Los precios y las tiendas del dataset son simulados.