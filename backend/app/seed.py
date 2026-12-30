import csv
from pathlib import Path

from sqlalchemy import select

from app.models import Price, Product, Store

# backend/app/seed.py -> backend/seed/ (no depende de la carpeta desde donde se ejecute)
SEED_DIR = Path(__file__).parent.parent / "seed"


def to_int(value):
    """Convierte una celda del CSV a int; las celdas vacías quedan como None (NULL)."""
    return int(value) if value != "" else None


def to_float(value):
    """Convierte una celda del CSV a float; las celdas vacías quedan como None (NULL)."""
    return float(value) if value != "" else None


def load_stores(db):
    """Inserta las tiendas del CSV."""
    with open(SEED_DIR / "stores.csv", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            db.add(Store(
                # id explícito: debe coincidir con store_id de prices.csv
                id=int(row["id"]),
                name=row["name"],
                address=row["address"],
            ))


def load_products(db):
    """Inserta los productos del CSV. La base de datos asigna sus id."""
    with open(SEED_DIR / "products.csv", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            db.add(Product(
                barcode=row["barcode"],
                name=row["name"],
                brand=row["brand"],
                category=row["category"],
                quantity=float(row["quantity"]),
                unit=row["unit"],
                green_score=to_int(row["green_score"]),
                nutriscore=to_int(row["nutriscore"]),  # vacío en la sal: Nutri-Score no aplica
                nova=to_int(row["nova"]),
                co2_per_kg=to_float(row["co2_per_kg"]),
                estimated=row["estimated"] or None,
            ))
    # flush envía los productos a la base dentro de la transacción y les asigna id,
    # sin confirmarla. Sin esto, load_prices no los vería (la sesión usa autoflush=False).
    db.flush()


def load_prices(db):
    """Inserta los precios del CSV, enlazando cada uno con su producto por código de barras."""
    # Una sola consulta arma {barcode: id}, en vez de consultar la base por cada fila.
    product_ids = {p.barcode: p.id for p in db.scalars(select(Product))}

    with open(SEED_DIR / "prices.csv", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            db.add(Price(
                product_id=product_ids[row["barcode"]],
                store_id=int(row["store_id"]),
                price=int(row["price"]),  # CLP, sin decimales
            ))


def seed_database(db):
    """Carga el dataset completo solo si la base está vacía.

    La API llama a esta función cada vez que arranca: revisar primero evita
    duplicar datos (y el error de unicidad) en cada reinicio.
    """
    if db.query(Store).count() > 0:
        return
    load_stores(db)
    load_products(db)
    load_prices(db)
    db.commit()  # un solo commit: se guarda todo o nada


if __name__ == "__main__":
    # Prueba manual: python -m app.seed
    from app.db import Base, SessionLocal, engine

    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_database(db)

        print("Tiendas:", db.query(Store).count())
        print("Productos:", db.query(Product).count())
        print("Precios:", db.query(Price).count())

        leche = db.scalar(select(Product).where(Product.barcode == "7802920777542"))
        for p in leche.prices:
            print(f"  {leche.name} en {p.store.name}: ${p.price}")