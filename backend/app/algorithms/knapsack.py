"""Mochila de elección múltiple (Multiple-Choice Knapsack) con programación dinámica.

Función pura: no usa la base de datos, así que se puede testear con datos inventados.
Fórmulas y supuestos documentados en README.md (sección "Mochila Multi-objetivo").
"""

from dataclasses import dataclass
from math import ceil

PRICE_STEP = 10  # todos los precios son múltiplos de $10: el presupuesto se recorre en pasos de $10
NO_SOLUTION = float("-inf")  # marca un presupuesto que no se puede alcanzar


@dataclass(frozen=True)
class Option:
    """Un producto que se puede elegir para una categoría."""

    product_id: int
    price: int    # precio unitario en la tienda (CLP)
    score: float  # scoring total del producto (0 a 100)


@dataclass(frozen=True)
class Group:
    """Una categoría pedida por el usuario: se elige exactamente una de sus opciones."""

    category: str
    quantity: int
    options: list[Option]


def _cost_in_steps(option: Option, quantity: int) -> int:
    """Costo en pasos de $10. Se redondea hacia arriba para nunca pasarse del presupuesto."""
    return ceil(option.price * quantity / PRICE_STEP)


def optimize(groups: list[Group], budget: int) -> dict[str, Option] | None:
    """Elige una opción por grupo maximizando la suma de (score × cantidad) sin superar el presupuesto.

    Devuelve {categoría: opción elegida}, o None si ninguna combinación cabe en el presupuesto.
    Si hay empate de score, gana la combinación más barata.
    """
    capacity = budget // PRICE_STEP

    # dp[c] = mejor score total gastando EXACTAMENTE c pasos de $10 con los grupos procesados.
    # Con costo exacto (y no "como máximo"), al final es fácil preferir la lista más barata en un empate.
    dp = [NO_SOLUTION] * (capacity + 1)
    dp[0] = 0.0
    choices = []  # choices[g][c] = índice de la opción elegida en el grupo g para llegar al costo c

    for group in groups:
        new_dp = [NO_SOLUTION] * (capacity + 1)
        choice = [None] * (capacity + 1)
        for i, option in enumerate(group.options):
            cost = _cost_in_steps(option, group.quantity)
            value = option.score * group.quantity  # el promedio se pondera por unidades
            for c in range(cost, capacity + 1):
                previous = dp[c - cost]
                if previous != NO_SOLUTION and previous + value > new_dp[c]:
                    new_dp[c] = previous + value
                    choice[c] = i
        dp = new_dp
        choices.append(choice)

    # Mejor costo final: mayor score; en empate gana el menor costo porque se recorre de menor a mayor
    best_cost = None
    for c in range(capacity + 1):
        if dp[c] != NO_SOLUTION and (best_cost is None or dp[c] > dp[best_cost] + 1e-9):
            best_cost = c
    if best_cost is None:
        return None

    # Reconstrucción: se recorre hacia atrás restando el costo de cada opción elegida
    selection = {}
    c = best_cost
    for group, choice in zip(reversed(groups), reversed(choices)):
        option = group.options[choice[c]]
        selection[group.category] = option
        c -= _cost_in_steps(option, group.quantity)
    return selection