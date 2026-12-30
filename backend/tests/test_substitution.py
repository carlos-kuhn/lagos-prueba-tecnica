"""Tests de la sustitución inteligente (función pura, sin base de datos)."""

import pytest

from app.algorithms.substitution import Candidate, find_substitutes, size_similarity

# Un yogur de 155 g a $4.000/kg con score 60
ORIGINAL = Candidate(product_id=1, score=60, unit_price=4000, quantity=155, co2_per_kg=1.9)


def candidate(product_id, score, unit_price, quantity=155, co2_per_kg=1.9):
    return Candidate(product_id, score, unit_price, quantity, co2_per_kg)


def test_no_se_sugiere_a_si_mismo():
    assert find_substitutes(ORIGINAL, [ORIGINAL]) == []


def test_sugiere_uno_mas_sostenible_y_mas_barato():
    better = candidate(2, score=75, unit_price=3000)
    [result] = find_substitutes(ORIGINAL, [ORIGINAL, better])
    assert result.candidate == better
    assert result.score_gain == 15
    # Misma cantidad que el original (155 g): (4.000 − 3.000) × 0,155 = $155
    assert result.savings == pytest.approx(155)


def test_no_sugiere_uno_peor_en_todo():
    worse = candidate(2, score=50, unit_price=5000)
    assert find_substitutes(ORIGINAL, [worse]) == []


def test_no_sugiere_uno_mas_barato_pero_mucho_menos_sostenible():
    # 40 % más barato, pero 10 puntos menos de score: supera el máximo permitido (5)
    cheap_but_bad = candidate(2, score=50, unit_price=2400)
    assert find_substitutes(ORIGINAL, [cheap_but_bad]) == []


def test_acepta_uno_un_poco_menos_sostenible_si_ahorra_bastante():
    # 3 puntos menos, pero 30 % más barato: beneficio = −3 + 0,5 × 30 = 12
    [result] = find_substitutes(ORIGINAL, [candidate(2, score=57, unit_price=2800)])
    assert result.score_gain == -3


def test_prefiere_envases_de_tamano_parecido():
    # Igual de buenos, pero uno es de 800 g y el otro de 150 g: gana el de tamaño parecido
    big = candidate(2, score=75, unit_price=3000, quantity=800)
    similar = candidate(3, score=75, unit_price=3000, quantity=150)
    results = find_substitutes(ORIGINAL, [big, similar])
    assert [r.candidate for r in results] == [similar, big]


def test_size_similarity():
    assert size_similarity(100, 100) == 1
    assert size_similarity(100, 200) == 0.75
    assert size_similarity(1, 1000) == pytest.approx(0.5, abs=0.001)


def test_co2_evitado_por_la_misma_cantidad():
    greener = candidate(2, score=70, unit_price=4000, co2_per_kg=0.9)
    [result] = find_substitutes(ORIGINAL, [greener])
    assert result.co2_saved_kg == pytest.approx((1.9 - 0.9) * 0.155)


def test_respeta_el_limite_de_sugerencias():
    options = [candidate(i, score=60 + i, unit_price=4000) for i in range(2, 10)]
    assert len(find_substitutes(ORIGINAL, options, limit=3)) == 3
