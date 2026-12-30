"""Sustitución inteligente de productos (fórmulas documentadas en README.md).

Función pura: no usa la base de datos, así que se puede testear con datos inventados.
Dado un producto, sugiere alternativas de su misma categoría que sean una mejor compra,
combinando tres criterios: sostenibilidad (score), ahorro y similitud del envase.
"""

from dataclasses import dataclass

MAX_SCORE_LOSS = 5      # no se sugiere algo más barato que sea más de 5 puntos menos sostenible
SAVINGS_WEIGHT = 0.5    # cada 1 % de ahorro vale medio punto de score
DEFAULT_LIMIT = 3


@dataclass(frozen=True)
class Candidate:
    """Datos de un producto necesarios para compararlo."""

    product_id: int
    score: float          # scoring total (0 a 100)
    unit_price: float     # mejor precio por kg o litro (CLP)
    quantity: float       # tamaño del envase en g o ml
    co2_per_kg: float | None


@dataclass(frozen=True)
class Substitute:
    """Una alternativa sugerida y por qué conviene."""

    candidate: Candidate
    score_gain: float       # puntos de score que se ganan
    savings: float          # pesos que se ahorran comprando la misma cantidad que el original
    co2_saved_kg: float     # kg de CO₂ que se evitan por la misma cantidad (0 si falta el dato)
    similarity: float       # 0,5 a 1: qué tan parecido es el tamaño del envase
    rank: float             # beneficio × similitud: el criterio para ordenar


def size_similarity(a: float, b: float) -> float:
    """1 si los envases son del mismo tamaño; baja hasta 0,5 cuanto más distintos son."""
    return 0.5 + 0.5 * min(a, b) / max(a, b)


def find_substitutes(
    target: Candidate, candidates: list[Candidate], limit: int = DEFAULT_LIMIT
) -> list[Substitute]:
    """Alternativas para `target` entre `candidates` (de la misma categoría), de la mejor a la peor.

    Para cada candidato:
      beneficio = diferencia de score + SAVINGS_WEIGHT × porcentaje de ahorro por kg o litro
      rank      = beneficio × similitud del tamaño del envase
    Se sugieren solo los que tienen beneficio positivo y no son mucho menos sostenibles.
    """
    amount_kg = target.quantity / 1000  # se compara siempre la misma cantidad que el original
    substitutes = []

    for candidate in candidates:
        if candidate.product_id == target.product_id:
            continue

        score_gain = candidate.score - target.score
        savings_pct = 100 * (target.unit_price - candidate.unit_price) / target.unit_price
        benefit = score_gain + SAVINGS_WEIGHT * savings_pct
        if benefit <= 0 or score_gain < -MAX_SCORE_LOSS:
            continue

        similarity = size_similarity(target.quantity, candidate.quantity)
        co2_saved = (
            (target.co2_per_kg - candidate.co2_per_kg) * amount_kg
            if target.co2_per_kg is not None and candidate.co2_per_kg is not None
            else 0.0
        )
        substitutes.append(
            Substitute(
                candidate=candidate,
                score_gain=score_gain,
                savings=(target.unit_price - candidate.unit_price) * amount_kg,
                co2_saved_kg=co2_saved,
                similarity=similarity,
                rank=benefit * similarity,
            )
        )

    substitutes.sort(key=lambda s: s.rank, reverse=True)
    return substitutes[:limit]
