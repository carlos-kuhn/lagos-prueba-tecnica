"""Genera la lista de compras optimizada.

Arma las opciones de cada tienda, ejecuta la mochila en cada una y elige la de mejor
score promedio. Después calcula el ahorro y el CO₂ evitado frente a una compra promedio.
"""

from statistics import mean

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.algorithms.knapsack import Group, Option, optimize
from app.algorithms.scoring import score_product
from app.models import Price, Product, Store


class ShoppingListError(ValueError):
    """Error de entrada del usuario (el endpoint lo convierte en un 422)."""


def _co2_kg(product: Product) -> float:
    """CO₂ de una unidad del producto en kg: co2_per_kg × cantidad (g o ml) / 1000."""
    return product.co2_per_kg * product.quantity / 1000 if product.co2_per_kg is not None else 0.0


def build_shopping_list(db: Session, items: list[tuple[str, int]], budget: int) -> dict:
    """items = [(categoría, cantidad), ...]. Devuelve la lista óptima o una sugerencia si no alcanza."""
    categories = [category for category, _ in items]
    if len(set(categories)) != len(categories):
        raise ShoppingListError("Cada categoría puede aparecer una sola vez en la lista")

    existing = set(db.scalars(select(Product.category).where(Product.category.in_(categories))))
    missing = [c for c in categories if c not in existing]
    if missing:
        raise ShoppingListError(f"Categorías inexistentes: {', '.join(missing)}")

    # Todos los precios de las categorías pedidas, con su producto, en una sola consulta
    rows = db.execute(
        select(Price, Product).join(Product).where(Product.category.in_(categories))
    ).all()

    products = {product.id: product for _, product in rows}
    scores = {pid: score_product(db, pid)["total"] for pid in products}  # se calcula una vez por producto

    # options[tienda][categoría] = opciones de esa categoría disponibles en esa tienda
    options: dict[int, dict[str, list[Option]]] = {}
    for price, product in rows:
        options.setdefault(price.store_id, {}).setdefault(product.category, []).append(
            Option(product_id=product.id, price=price.price, score=scores[product.id])
        )

    # Referencia para el ahorro y el impacto: la "compra promedio" de cada categoría
    average_price = {c: mean(p.price for p, prod in rows if prod.category == c) for c in categories}
    average_co2 = {
        c: mean(_co2_kg(prod) for prod in products.values() if prod.category == c) for c in categories
    }
    quantity = dict(items)
    total_units = sum(quantity.values())

    def summarize(store_id: int, selection: dict[str, Option]) -> dict:
        store = db.get(Store, store_id)
        lines = []
        for category in categories:
            option = selection[category]
            product = products[option.product_id]
            lines.append({
                "category": category,
                "quantity": quantity[category],
                "product_id": product.id,
                "barcode": product.barcode,
                "name": product.name,
                "brand": product.brand,
                "unit_price": option.price,
                "subtotal": option.price * quantity[category],
                "score": round(option.score, 1),
            })
        total_price = sum(line["subtotal"] for line in lines)
        savings = sum((average_price[c] - selection[c].price) * quantity[c] for c in categories)
        co2_avoided = sum(
            (average_co2[c] - _co2_kg(products[selection[c].product_id])) * quantity[c] for c in categories
        )
        return {
            "store": {"id": store.id, "name": store.name, "address": store.address},
            "items": lines,
            "total_price": total_price,
            # promedio ponderado por unidades (README: "Mochila Multi-objetivo")
            "average_score": round(sum(o.score * quantity[c] for c, o in selection.items()) / total_units, 1),
            "savings": round(savings),
            "co2_avoided_kg": round(co2_avoided, 2),
        }

    results = []        # listas óptimas que caben en el presupuesto, una por tienda
    cheapest = None     # (total, tienda, selección) de la lista más barata posible
    for store_id, store_options in options.items():
        if any(c not in store_options for c in categories):
            continue  # la tienda no vende alguna categoría pedida: se descarta
        groups = [Group(c, quantity[c], store_options[c]) for c in categories]

        cheap = {g.category: min(g.options, key=lambda o: o.price) for g in groups}
        cheap_total = sum(cheap[c].price * quantity[c] for c in categories)
        if cheapest is None or cheap_total < cheapest[0]:
            cheapest = (cheap_total, store_id, cheap)

        selection = optimize(groups, budget)
        if selection is not None:
            results.append(summarize(store_id, selection))

    if cheapest is None:
        raise ShoppingListError("Ninguna tienda vende todas las categorías pedidas")

    if not results:
        # No alcanza ni para la lista más barata: se sugiere esa lista y el presupuesto mínimo
        return {"feasible": False, "min_budget": cheapest[0], "suggestion": summarize(cheapest[1], cheapest[2])}

    # Mejor tienda: mayor score promedio; en empate, la más barata
    results.sort(key=lambda r: (-r["average_score"], r["total_price"]))
    return {"feasible": True, "budget": budget, "best": results[0], "alternatives": results[1:]}