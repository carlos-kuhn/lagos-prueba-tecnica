"""Tests del cliente de Open Food Facts, sin conexión a internet (se simula la respuesta de la API)."""

import httpx
import pytest

from app import open_food_facts
from app.open_food_facts import OpenFoodFactsError, fetch_product_details


class FakeResponse:
    def __init__(self, status_code, data=None):
        self.status_code = status_code
        self._data = data

    def json(self):
        return self._data


@pytest.fixture(autouse=True)
def empty_cache():
    """Cada test parte sin caché."""
    open_food_facts._cache.clear()


def fake_get(response, calls):
    def _get(*args, **kwargs):
        calls.append(kwargs)
        if isinstance(response, Exception):
            raise response
        return response
    return _get


def test_extrae_foto_ingredientes_alergenos_y_nutricion(monkeypatch):
    product = {
        "image_front_url": "https://ejemplo/foto.jpg",
        "ingredients_text_es": "Leche entera.",
        "allergens_tags": ["en:milk"],
        "nutriments": {"energy-kcal_100g": 59, "proteins_100g": 3.1, "sugars_100g": ""},
    }
    monkeypatch.setattr(httpx, "get", fake_get(FakeResponse(200, {"status": 1, "product": product}), []))

    details = fetch_product_details("123")

    assert details["found"] is True
    assert details["image_url"] == "https://ejemplo/foto.jpg"
    assert details["ingredients"] == "Leche entera."
    assert details["allergens"] == ["leche"]  # traducido desde "en:milk"
    # Solo los nutrientes con valor; "sugars_100g" vacío se omite
    assert details["nutrition"] == [
        {"name": "Energía", "value": 59.0, "unit": "kcal"},
        {"name": "Proteínas", "value": 3.1, "unit": "g"},
    ]


def test_producto_que_no_esta_en_open_food_facts(monkeypatch):
    monkeypatch.setattr(httpx, "get", fake_get(FakeResponse(404, {"status": 0}), []))
    assert fetch_product_details("999")["found"] is False


def test_usa_la_cache_y_no_repite_la_consulta(monkeypatch):
    calls = []
    monkeypatch.setattr(httpx, "get", fake_get(FakeResponse(200, {"status": 1, "product": {}}), calls))
    fetch_product_details("123")
    fetch_product_details("123")
    assert len(calls) == 1


def test_envia_user_agent_y_timeout(monkeypatch):
    calls = []
    monkeypatch.setattr(httpx, "get", fake_get(FakeResponse(200, {"status": 1, "product": {}}), calls))
    fetch_product_details("123")
    assert "User-Agent" in calls[0]["headers"]
    assert calls[0]["timeout"] > 0


@pytest.mark.parametrize(
    "response",
    [httpx.ConnectError("sin red"), httpx.ReadTimeout("lento"), FakeResponse(429), FakeResponse(500)],
)
def test_errores_de_la_api_se_informan_con_un_mensaje_claro(monkeypatch, response):
    monkeypatch.setattr(httpx, "get", fake_get(response, []))
    with pytest.raises(OpenFoodFactsError):
        fetch_product_details("123")
