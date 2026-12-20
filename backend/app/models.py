
from sqlalchemy import Column, Integer, String, Float, Date, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from .database import Base


class Seller(Base):
    __tablename__ = "sellers"

    id = Column(Integer, primary_key=True, index=True)
    store_name = Column(String(150), nullable=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)

    products = relationship(
        "ProductBatch",
        back_populates="seller",
        cascade="all, delete-orphan"
    )

    sales = relationship(
        "SalesTransaction",
        back_populates="seller",
        cascade="all, delete-orphan"
    )


class ProductBatch(Base):
    __tablename__ = "product_batches"

    id = Column(Integer, primary_key=True, index=True)
    seller_id = Column(Integer, ForeignKey("sellers.id"), nullable=False, index=True)

    product_name = Column(String(150), nullable=False)
    category = Column(String(100), nullable=False)
    batch_id = Column(String(100), nullable=True)

    quantity = Column(Integer, nullable=False)
    min_stock = Column(Integer, nullable=False)

    purchase_price = Column(Float, nullable=False)
    selling_price = Column(Float, nullable=False)

    manufacturing_date = Column(Date, nullable=False)
    expiry_date = Column(Date, nullable=False)

    image_path = Column(String(255), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    seller = relationship("Seller", back_populates="products")

    sales = relationship(
        "SalesTransaction",
        back_populates="product_batch"
    )


class SalesTransaction(Base):
    __tablename__ = "sales_transactions"

    id = Column(Integer, primary_key=True, index=True)

    seller_id = Column(
        Integer,
        ForeignKey("sellers.id"),
        nullable=False,
        index=True
    )

    product_batch_id = Column(
        Integer,
        ForeignKey("product_batches.id"),
        nullable=False,
        index=True
    )

    product_name = Column(String(150), nullable=False)
    batch_id = Column(String(100), nullable=False)

    quantity_sold = Column(Integer, nullable=False)
    unit_selling_price = Column(Float, nullable=False)
    total_amount = Column(Float, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    seller = relationship("Seller", back_populates="sales")
    product_batch = relationship("ProductBatch", back_populates="sales")
