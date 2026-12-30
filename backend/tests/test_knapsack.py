"""Tests de la mochila (función pura, sin base de datos)."""

from app.algorithms.knapsack import Group, Option, optimize

LECHE_BARATA = Option(product_id=1, price=900, score=40)
LECHE_BUENA = Option(product_id=2, price=1300, score=80)
ARROZ_BARATO = Option(product_id=3, price=1200, score=50)
ARROZ_BUENO = Option(product_id=4, price=1900, score=90)


def test_elige_lo_mejor_si_el_presupuesto_alcanza():
    groups = [Group("leche", 1, [LECHE_BARATA, LECHE_BUENA]), Group("arroz", 1, [ARROZ_BARATO, ARROZ_BUENO])]
    result = optimize(groups, budget=5000)
    assert result == {"leche": LECHE_BUENA, "arroz": ARROZ_BUENO}


def test_respeta_el_presupuesto():
    # $3.000 no alcanza para las dos "buenas" ($3.200): conviene la mejor combinación que cabe
    groups = [Group("leche", 1, [LECHE_BARATA, LECHE_BUENA]), Group("arroz", 1, [ARROZ_BARATO, ARROZ_BUENO])]
    result = optimize(groups, budget=3000)
    total = sum(o.price for o in result.values())
    assert total <= 3000
    # barata + arroz bueno = 130 ($2.800) y leche buena + barato = 130 ($2.500): empate, gana la más barata
    assert result == {"leche": LECHE_BUENA, "arroz": ARROZ_BARATO}


def test_no_hay_solucion_si_no_alcanza_ni_lo_mas_barato():
    groups = [Group("leche", 1, [LECHE_BARATA]), Group("arroz", 1, [ARROZ_BARATO])]
    assert optimize(groups, budget=2000) is None  # lo más barato cuesta $2.100


def test_en_empate_elige_la_mas_barata():
    cara = Option(product_id=5, price=2000, score=70)
    barata = Option(product_id=6, price=1500, score=70)
    result = optimize([Group("aceite", 1, [cara, barata])], budget=5000)
    assert result == {"aceite": barata}


def test_la_cantidad_multiplica_el_costo():
    # 3 leches buenas cuestan $3.900: con $3.000 solo alcanzan 3 baratas ($2.700)
    groups = [Group("leche", 3, [LECHE_BARATA, LECHE_BUENA])]
    assert optimize(groups, budget=3000) == {"leche": LECHE_BARATA}
    assert optimize(groups, budget=4000) == {"leche": LECHE_BUENA}


def test_no_es_voraz():
    # Un algoritmo voraz tomaría la leche buena (mejor score) y luego no le alcanzaría
    # para el arroz bueno. La programación dinámica encuentra la mejor combinación total.
    leche_premium = Option(product_id=7, price=2500, score=95)
    groups = [Group("leche", 1, [LECHE_BARATA, leche_premium]), Group("arroz", 1, [ARROZ_BARATO, ARROZ_BUENO])]
    result = optimize(groups, budget=3500)
    # opciones que caben: barata+barato (90), barata+bueno (130), premium+... no caben con bueno
    assert result == {"leche": LECHE_BARATA, "arroz": ARROZ_BUENO}