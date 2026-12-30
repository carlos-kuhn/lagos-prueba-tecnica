import os

from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.algorithms.substitution import Candidate, find_substitutes
from app.algorithms.scoring import score_product
from app.db import Base, SessionLocal, engine, get_db
from app.models import Price, Product
from app.schemas import OptimizeRequest
from app.seed import seed_database
from app.shopping_list import ShoppingListError, build_shopping_list
from app.open_food_facts import OpenFoodFactsError, fetch_product_details

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Al arrancar: crea las tablas y carga el dataset si la base está vacía
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_database(db)
    yield


app = FastAPI(title="LiquiVerde API", lifespan=lifespan)

CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in CORS_ORIGINS],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _product_summary(db: Session, product: Product) -> dict:
    """Datos de un producto con su scoring (para listados y búsquedas)."""
    return {
        "id": product.id,
        "barcode": product.barcode,
        "name": product.name,
        "brand": product.brand,
        "category": product.category,
        "quantity": product.quantity,
        "unit": product.unit,
        "scores": score_product(db, product.id),
    }


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/categories")
def list_categories(db: Session = Depends(get_db)):
    """Categorías disponibles y cuántos productos tiene cada una (para armar la lista)."""
    rows = db.execute(
        select(Product.category, func.count(Product.id)).group_by(Product.category).order_by(Product.category)
    ).all()
    return [{"category": category, "products": count} for category, count in rows]


@app.get("/products")
def search_products(q: str = "", category: str | None = None, db: Session = Depends(get_db)):
    """Busca productos por nombre, marca o código de barras, con su scoring."""
    query = select(Product).order_by(Product.category, Product.name)
    if q:
        pattern = f"%{q}%"
        query = query.where(or_(Product.name.ilike(pattern), Product.brand.ilike(pattern), Product.barcode == q))
    if category:
        query = query.where(Product.category == category)
    return [_product_summary(db, p) for p in db.scalars(query).all()]


@app.get("/products/{barcode}")
def analyze_product(barcode: str, db: Session = Depends(get_db)):
    """Análisis de un producto escaneado o buscado: scoring, datos de sostenibilidad y precios por tienda."""
    product = db.scalar(select(Product).where(Product.barcode == barcode))
    if product is None:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    prices = db.scalars(select(Price).where(Price.product_id == product.id).order_by(Price.price)).all()
    return {
        **_product_summary(db, product),
        "green_score": product.green_score,
        "nutriscore": product.nutriscore,
        "nova": product.nova,
        "co2_per_kg": product.co2_per_kg,
        "estimated": product.estimated.split("|") if product.estimated else [],
        "prices": [{"store": p.store.name, "price": p.price} for p in prices],
    }

@app.get("/products/{barcode}/alternatives")
def product_alternatives(barcode: str, db: Session = Depends(get_db)):
    """Sustitución inteligente: hasta 3 alternativas de la misma categoría que son una mejor compra."""
    product = db.scalar(select(Product).where(Product.barcode == barcode))
    if product is None:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    same_category = {p.id: p for p in db.scalars(select(Product).where(Product.category == product.category))}
    # Mejor precio de cada producto de la categoría entre todas las tiendas (una sola consulta)
    best_prices = dict(
        db.execute(
            select(Price.product_id, func.min(Price.price))
            .join(Product)
            .where(Product.category == product.category)
            .group_by(Price.product_id)
        ).all()
    )
    candidates = {
        p.id: Candidate(
            product_id=p.id,
            score=score_product(db, p.id)["total"],
            unit_price=best_prices[p.id] / p.quantity * 1000,  # precio por kg o litro
            quantity=p.quantity,
            co2_per_kg=p.co2_per_kg,
        )
        for p in same_category.values()
        if p.id in best_prices
    }
    if product.id not in candidates:
        return []  # sin precio no se puede comparar

    return [
        {
            **_product_summary(db, same_category[s.candidate.product_id]),
            "best_price": best_prices[s.candidate.product_id],
            "score_gain": round(s.score_gain, 1),
            "savings": round(s.savings),
            "co2_saved_kg": round(s.co2_saved_kg, 2),
            "similarity": round(s.similarity, 2),
        }
        for s in find_substitutes(candidates[product.id], list(candidates.values()))
    ]

@app.get("/products/{barcode}/details")
def product_details(barcode: str, db: Session = Depends(get_db)):
    """Foto, ingredientes, alérgenos y tabla nutricional, consultados en vivo a Open Food Facts."""
    if db.scalar(select(Product.id).where(Product.barcode == barcode)) is None:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    try:
        return fetch_product_details(barcode)
    except OpenFoodFactsError as error:
        # 502: el error es del servicio externo, no de la petición del usuario
        raise HTTPException(status_code=502, detail=str(error))

@app.post("/lists/optimize")
def optimize_list(request: OptimizeRequest, db: Session = Depends(get_db)):
    """Genera la lista de compras con mejor score promedio dentro del presupuesto."""
    try:
        return build_shopping_list(db, [(i.category, i.quantity) for i in request.items], request.budget)
    except ShoppingListError as error:
        raise HTTPException(status_code=422, detail=str(error))