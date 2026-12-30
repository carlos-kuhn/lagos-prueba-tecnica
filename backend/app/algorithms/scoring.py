from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Price, Product

def _average(values):
    """Promedio de los valores disponibles; ignora los None."""
    available = [v for v in values if v is not None]
    return sum(available) / len(available) if available else None

def _ratio_to_best(value, minimum):
    """Proporción respecto del mejor de la categoría (menos es mejor).

    El mejor obtiene 100; uno que vale el doble obtiene 50.
    A diferencia de min-max, una diferencia pequeña resta pocos puntos.
    """
    if value is None or minimum is None:
        return None
    return 100 * minimum / value

def _grade_score(grade):
    """Convierte la letra del Nutri-Score y Green-Score a un puntaje numérico 0-100."""
    return None if grade is None else (5 - grade) / 4 * 100

def _nova_score(nova):
    """Puntaje NOVA: 1 -> 100, 4 -> 0. Las categorías 2 y 3 se escalan linealmente."""
    return None if nova is None else (4 - nova) / 3 * 100

def _economy_score(db: Session, category: str, unit_price: float) -> float:
    """Calcula el puntaje económico de un producto dentro de su categoría."""
    unitary_prices = db.scalars(
        select(Price.price / Product.quantity * 1000)
        .join(Product)
        .where(Product.category == category)
    ).all()
    min_price = min(unitary_prices) if unitary_prices else None
    
    return _ratio_to_best(unit_price, min_price)

def _co2_score(db: Session, category: str, co2_per_kg: float) -> float:
    """Calcula el puntaje ambiental de un producto dentro de su categoría."""
    co2_values = db.scalars(
        select(Product.co2_per_kg)
        .where(Product.category == category)
    ).all()
    min_co2 = min(co2_values) if co2_values else None
    
    return _ratio_to_best(co2_per_kg, min_co2)
    

def score_product(db: Session, product_id: int) -> dict | None:
    """Función de scoring basada en README.md"""
    query = select(Product).where(Product.id == product_id)
    product_data = db.scalar(query)
    if product_data is None:
        return None
    
    # Score económico: precio más bajo entre tiendas, por kg/L, comparado con el más barato de la categoría
    min_price = db.scalar(select(func.min(Price.price)).where(Price.product_id == product_id))
    unit_price = min_price / product_data.quantity * 1000
    
    economic_score = _economy_score(db, product_data.category, unit_price)
    
    # Score ambiental: promedio de Green-Score y CO2 (proporción respecto del que menos emite)
    environmental_score = _average([_grade_score(product_data.green_score), _co2_score(db, product_data.category, product_data.co2_per_kg)])

    # Score social: promedio de NOVA y Nutri-Score
    social_score = _average([_nova_score(product_data.nova), _grade_score(product_data.nutriscore)])

    # Scoring final: promedio de los tres scores
    scoring = _average([economic_score, environmental_score, social_score])
    
    return {
        "economic": economic_score,
        "environmental": environmental_score,
        "social": social_score,
        "total": scoring,
    }


if __name__ == "__main__":
    from app.db import SessionLocal

    with SessionLocal() as db:
        print(score_product(db, 67))  # Prueba manual: python -m app.algorithms.scoring