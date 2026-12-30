import os

from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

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