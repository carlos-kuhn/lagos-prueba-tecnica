from sqlalchemy import ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base

class Product(Base):
    __tablename__ = "products"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    barcode: Mapped[str | None] = mapped_column(String(20), unique=True)
    name: Mapped[str] = mapped_column(String(150))
    brand: Mapped[str | None] = mapped_column(String(80))
    category: Mapped[str] = mapped_column(String(60))
    quantity: Mapped[float]
    unit: Mapped[str] = mapped_column(String(5))
    green_score: Mapped[int | None]
    nutriscore: Mapped[int | None]
    nova: Mapped[int | None]
    co2_per_kg: Mapped[float | None]
    estimated: Mapped[str | None] = mapped_column(String(40))
        
    prices: Mapped[list["Price"]] = relationship(back_populates="product")
    
class Store(Base):
    __tablename__ = "stores"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(150))
    address: Mapped[str | None] = mapped_column(String(250))
    
    prices: Mapped[list["Price"]] = relationship(back_populates="store")
    
class Price(Base):
    __tablename__ = "prices"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"))
    store_id: Mapped[int] = mapped_column(ForeignKey("stores.id"))
    price: Mapped[int]
    
    product: Mapped["Product"] = relationship(back_populates="prices")
    store: Mapped["Store"] = relationship(back_populates="prices")
    
    __table_args__ = (UniqueConstraint("product_id", "store_id", name="uix_product_store"),)