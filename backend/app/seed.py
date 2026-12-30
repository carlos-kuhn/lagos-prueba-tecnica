import csv
from pathlib import Path

from app.models import Price, Product, Store

SEED_DIR = Path(__file__).parent.parent / "seed"

def to_int(value):
    return int(value) if value != "" else None

def to_float(value):
    return float(value) if value != "" else None

def load_stores(db):
    with open(SEED_DIR / "stores.csv", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            store = Store(
                id=int(row["id"]),
                name=row["name"],
                address=row["address"],
            )
            db.add(store)
    db.commit()
    
def load_products(db):
    products_by_barcode = {}

    with open(SEED_DIR / "products.csv", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            product = Product(
                barcode=row["barcode"],
                name=row["name"],
                brand=row["brand"],
                category=row["category"],
                quantity=float(row["quantity"]),
                unit=row["unit"],
                green_score=to_int(row["green_score"]),
                nutriscore=to_int(row["nutriscore"]),
                nova=to_int(row["nova"]),
                co2_per_kg=to_float(row["co2_per_kg"]),
                estimated=row["estimated"] or None,
            )
            db.add(product)
            products_by_barcode[product.barcode] = product

    db.flush()
    return products_by_barcode

def load_prices(db, products_by_barcode):
    count = 0
    with open(SEED_DIR / "prices.csv", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            product = products_by_barcode[row["barcode"]]
            price = Price(
                product_id=product.id,
                store_id=int(row["store_id"]),
                price=int(row["price"]),
            )
            db.add(price)
            count += 1
    return count

def seed_database(db):
    if db.query(Store).count() > 0:
        return
    load_stores(db)
    products = load_products(db)
    load_prices(db, products)
    db.commit()
    
if __name__ == "__main__":
    from app.db import Base, SessionLocal, engine

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    load_stores(db)
    products = load_products(db)
    n_prices = load_prices(db, products)
    db.commit()

    print("Tiendas:", db.query(Store).count())
    print("Productos:", db.query(Product).count())
    print("Precios:", n_prices)

    leche = products["7802920777542"]
    for p in leche.prices:
        print(f"  {leche.name} en {p.store.name}: ${p.price}")

    db.close()