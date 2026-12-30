"""Tests del scoring de sostenibilidad (fórmulas del README, sección "Sistema de Scoring")."""

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.algorithms.scoring import _average, _grade_score, _nova_score, _ratio_to_best, score_product
from app.db import Base
from app.models import Price, Product, Store


# ---------- Fórmulas (funciones puras) ----------

def test_grade_score_convierte_letras_a_puntaje():
    # 1 = A … 5 = E
    assert [_grade_score(g) for g in (1, 2, 3, 4, 5)] == [100, 75, 50, 25, 0]
    assert _grade_score(None) is None


def test_nova_score_premia_lo_menos_procesado():
    assert _nova_score(1) == 100
    assert _nova_score(4) == 0
    assert _nova_score(2) == pytest.approx(66.67, abs=0.01)
    assert _nova_score(None) is None


def test_ratio_to_best_es_proporcional():
    assert _ratio_to_best(1000, 1000) == 100  # el mejor de la categoría
    assert _ratio_to_best(2000, 1000) == 50   # el doble de caro
    # Una diferencia pequeña resta pocos puntos (el caso del yogur: 1,98 vs 1,89 de CO₂)
    assert _ratio_to_best(1.98, 1.89) == pytest.approx(95.45, abs=0.01)
    assert _ratio_to_best(None, 1000) is None


def test_average_ignora_datos_faltantes():
    assert _average([100, 50]) == 75
    assert _average([100, None]) == 100
    assert _average([None, None]) is None


# ---------- score_product con una base de datos de prueba ----------

@pytest.fixture
def db():
    """Base SQLite en memoria con un mini dataset: cada test parte limpio."""
    engine = create_engine("sqlite://", poolclass=StaticPool)
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        session.add_all([Store(id=1, name="Tienda 1", address="A"), Store(id=2, name="Tienda 2", address="B")])
        session.add_all([
            # Leche A: 1 L a $1.000 en la tienda 1 y $1.200 en la tienda 2
            Product(id=1, barcode="1", name="Leche A", category="leche", quantity=1000, unit="ml",
                    green_score=1, nutriscore=1, nova=1, co2_per_kg=1.0),
            # Leche B: 1 L a $2.000 y el doble de CO₂
            Product(id=2, barcode="2", name="Leche B", category="leche", quantity=1000, unit="ml",
                    green_score=5, nutriscore=5, nova=4, co2_per_kg=2.0),
            # Leche C: 500 ml a $600 → $1.200 por litro
            Product(id=3, barcode="3", name="Leche C", category="leche", quantity=500, unit="ml",
                    green_score=3, nutriscore=3, nova=2, co2_per_kg=1.0),
            # Sal: sin Nutri-Score (no aplica)
            Product(id=4, barcode="4", name="Sal", category="sal", quantity=1000, unit="g",
                    green_score=1, nutriscore=None, nova=2, co2_per_kg=0.5),
        ])
        session.add_all([
            Price(product_id=1, store_id=1, price=1000), Price(product_id=1, store_id=2, price=1200),
            Price(product_id=2, store_id=1, price=2000),
            Price(product_id=3, store_id=1, price=600),
            Price(product_id=4, store_id=1, price=500),
        ])
        session.commit()
        yield session


def test_el_mas_barato_por_litro_obtiene_100_en_economico(db):
    assert score_product(db, 1)["economic"] == 100   # $1.000/L, el mínimo de la categoría
    assert score_product(db, 2)["economic"] == 50    # $2.000/L, el doble


def test_compara_precio_por_litro_y_no_precio_total(db):
    # La leche C cuesta menos ($600) pero rinde la mitad: $1.200/L
    assert score_product(db, 3)["economic"] == pytest.approx(100 * 1000 / 1200)


def test_usa_el_precio_mas_bajo_entre_tiendas(db):
    # La leche A cuesta $1.200 en la tienda 2, pero se usa su mejor precio ($1.000)
    assert score_product(db, 1)["economic"] == 100


def test_ambiental_combina_green_score_y_co2(db):
    assert score_product(db, 1)["environmental"] == 100            # A y el menor CO₂
    assert score_product(db, 2)["environmental"] == (0 + 50) / 2   # E y el doble de CO₂


def test_social_sin_nutriscore_usa_solo_nova(db):
    # La sal no tiene Nutri-Score: el eje social es solo su puntaje NOVA (NOVA 2 → 66,67)
    assert score_product(db, 4)["social"] == pytest.approx(_nova_score(2))


def test_total_es_el_promedio_de_los_tres_ejes(db):
    scores = score_product(db, 2)
    assert scores["total"] == pytest.approx((scores["economic"] + scores["environmental"] + scores["social"]) / 3)
    assert 0 <= scores["total"] <= 100


def test_producto_inexistente_devuelve_none(db):
    assert score_product(db, 999) is None