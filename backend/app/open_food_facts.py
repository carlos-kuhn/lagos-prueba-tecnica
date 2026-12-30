"""Cliente de Open Food Facts para el detalle de un producto (foto, ingredientes, tabla nutricional).

Es el único lugar donde la aplicación consulta una API externa en tiempo real. La optimización
no depende de esto: usa el dataset fijo. Si Open Food Facts falla, solo falta el detalle.
"""

import os
import time

import httpx

PRODUCT_URL = "https://world.openfoodfacts.org/api/v2/product/{barcode}.json"
FIELDS = "image_front_url,ingredients_text_es,ingredients_text,allergens_tags,nutriments"
# Open Food Facts pide identificar la aplicación en el User-Agent
USER_AGENT = os.getenv("OFF_USER_AGENT", "LiquiVerde/1.0 (prueba tecnica)")
TIMEOUT_SECONDS = 8
CACHE_SECONDS = 24 * 60 * 60  # la ficha de un producto casi no cambia: se guarda un día

# Nutrientes por 100 g / 100 ml que se muestran, en orden: (campo en Open Food Facts, nombre, unidad)
NUTRIENTS = [
    ("energy-kcal_100g", "Energía", "kcal"),
    ("proteins_100g", "Proteínas", "g"),
    ("fat_100g", "Grasas totales", "g"),
    ("saturated-fat_100g", "Grasas saturadas", "g"),
    ("carbohydrates_100g", "Hidratos de carbono", "g"),
    ("sugars_100g", "Azúcares", "g"),
    ("fiber_100g", "Fibra", "g"),
    ("salt_100g", "Sal", "g"),
]

# Los alérgenos llegan como etiquetas en inglés ("en:milk"): se traducen los más comunes
ALLERGENS = {
    "milk": "leche", "gluten": "gluten", "eggs": "huevo", "soybeans": "soya", "nuts": "frutos secos",
    "peanuts": "maní", "fish": "pescado", "crustaceans": "crustáceos", "molluscs": "moluscos",
    "sesame-seeds": "sésamo", "mustard": "mostaza", "celery": "apio", "lupin": "lupino",
    "sulphur-dioxide-and-sulphites": "sulfitos",
}

# Caché en memoria {barcode: (momento, detalle)}: evita repetir consultas y el error 429 por exceso
_cache: dict[str, tuple[float, dict]] = {}


class OpenFoodFactsError(Exception):
    """Open Food Facts no respondió o respondió con un error (el endpoint lo convierte en un 502)."""


def _allergen_name(tag: str) -> str:
    """Traduce una etiqueta como "en:milk" a "leche". Si no la conoce, la muestra sin el prefijo de idioma."""
    name = tag.split(":", 1)[-1]
    return ALLERGENS.get(name, name.replace("-", " "))


def _parse(barcode: str, product: dict) -> dict:
    """Extrae solo los datos que muestra la interfaz."""
    nutriments = product.get("nutriments") or {}
    return {
        "found": True,
        "image_url": product.get("image_front_url"),
        "ingredients": product.get("ingredients_text_es") or product.get("ingredients_text") or None,
        "allergens": [_allergen_name(tag) for tag in product.get("allergens_tags") or []],
        "nutrition": [
            {"name": name, "value": round(float(nutriments[key]), 2), "unit": unit}
            for key, name, unit in NUTRIENTS
            if nutriments.get(key) not in (None, "")
        ],
        "source_url": f"https://world.openfoodfacts.org/product/{barcode}",
    }


def fetch_product_details(barcode: str) -> dict:
    """Detalle de un producto desde Open Food Facts, con caché, timeout y manejo de errores."""
    cached = _cache.get(barcode)
    if cached and time.time() - cached[0] < CACHE_SECONDS:
        return cached[1]

    try:
        response = httpx.get(
            PRODUCT_URL.format(barcode=barcode),
            params={"fields": FIELDS},
            headers={"User-Agent": USER_AGENT},
            timeout=TIMEOUT_SECONDS,
        )
    except httpx.TimeoutException as error:
        raise OpenFoodFactsError("Open Food Facts tardó demasiado en responder") from error
    except httpx.HTTPError as error:
        raise OpenFoodFactsError("No se pudo conectar con Open Food Facts") from error

    if response.status_code == 429:
        raise OpenFoodFactsError("Open Food Facts está limitando las consultas; intenta en un minuto")

    data = response.json() if response.status_code in (200, 404) else None
    if response.status_code == 404 or (data is not None and data.get("status") != 1):
        details = {"found": False, "source_url": f"https://world.openfoodfacts.org/product/{barcode}"}
    elif response.status_code == 200:
        details = _parse(barcode, data.get("product") or {})
    else:
        raise OpenFoodFactsError(f"Open Food Facts respondió con un error ({response.status_code})")

    _cache[barcode] = (time.time(), details)
    return details
