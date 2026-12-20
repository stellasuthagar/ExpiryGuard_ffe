
import os
import re
import hashlib
import hmac
import secrets
from datetime import date, datetime, timedelta, timezone
#from datetime import datetime, timedelta, timezone
from contextlib import asynccontextmanager

import jwt

from fastapi import (
    FastAPI,
    Depends,
    UploadFile,
    File,
    HTTPException,
    status
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import inspect, text

from .database import Base, engine, get_db
from . import models
from .models import Seller
from .services.ocr_service import scan_grocery_package


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

SECRET_KEY = os.getenv(
    "EXPIRYGUARD_SECRET_KEY",
    "dev-only-change-this-secret-before-deployment"
)

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24

bearer_scheme = HTTPBearer()


# --------------------------------------------------
# DATABASE INITIALIZATION
# --------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)

    # Add store_name to an existing SQLite database
    # if the sellers table was created before this change.
    inspector = inspect(engine)

    if "sellers" in inspector.get_table_names():
        columns = [
            column["name"]
            for column in inspector.get_columns("sellers")
        ]

        if "store_name" not in columns:
            with engine.begin() as connection:
                connection.execute(
                    text(
                        "ALTER TABLE sellers "
                        "ADD COLUMN store_name VARCHAR(150)"
                    )
                )

    yield


app = FastAPI(
    title="ExpiryGuard API",
    description="Smart Grocery Inventory and Expiry Management",
    version="1.0.0",
    lifespan=lifespan
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# --------------------------------------------------
# REQUEST MODELS
# --------------------------------------------------

class SignupRequest(BaseModel):
    store_name: str = Field(min_length=2, max_length=150)
    seller_name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=150)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str
    password: str


class ProductCreateRequest(BaseModel):
    product_name: str = Field(min_length=1, max_length=150)
    category: str = Field(min_length=1, max_length=100)
    batch_id: str | None = Field(default=None, max_length=100)

    quantity: int = Field(ge=0)
    min_stock: int = Field(ge=0)

    purchase_price: float = Field(ge=0)
    selling_price: float = Field(ge=0)

    manufacturing_date: date
    expiry_date: date

class SaleCreateRequest(BaseModel):
    batch_id: str = Field(min_length=1, max_length=100)
    product_name: str | None = Field(default=None, max_length=150)
    quantity_sold: int = Field(gt=0)
    unit_selling_price: float | None = Field(default=None, ge=0)
# --------------------------------------------------
# PASSWORD SECURITY
# --------------------------------------------------

def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)

    hashed = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=16384,
        r=8,
        p=1
    )

    return (
        salt.hex()
        + ":"
        + hashed.hex()
    )


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt_hex, hash_hex = stored_hash.split(":")

        salt = bytes.fromhex(salt_hex)
        expected_hash = bytes.fromhex(hash_hex)

        actual_hash = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=16384,
            r=8,
            p=1
        )

        return hmac.compare_digest(
            actual_hash,
            expected_hash
        )

    except (ValueError, TypeError):
        return False


# --------------------------------------------------
# JWT TOKEN
# --------------------------------------------------

def create_access_token(seller_id: int) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(seller_id),
        "exp": expiration
    }

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


def seller_response(seller: Seller):
    return {
        "id": seller.id,
        "store_name": seller.store_name,
        "seller_name": seller.name,
        "email": seller.email
    }


# --------------------------------------------------
# AUTHENTICATION DEPENDENCY
# --------------------------------------------------

def get_current_seller(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db)
):
    credentials_error = HTTPException(
        status_code=401,
        detail="Invalid or expired login session."
    )

    try:
        token = credentials.credentials

        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        seller_id = payload.get("sub")

        if seller_id is None:
            raise credentials_error

        seller_id = int(seller_id)

    except (jwt.InvalidTokenError, ValueError, TypeError):
        raise credentials_error

    seller = db.query(Seller).filter(
        Seller.id == seller_id
    ).first()

    if seller is None:
        raise credentials_error

    return seller
# --------------------------------------------------
# HOME AND HEALTH
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "message": "Welcome to ExpiryGuard API",
        "status": "running",
        "application": "Smart Grocery Management"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "database": "connected"
    }


# --------------------------------------------------
# SELLER REGISTRATION
# --------------------------------------------------

@app.post("/api/auth/signup")
def signup(
    data: SignupRequest,
    db: Session = Depends(get_db)
):
    email = data.email.strip().lower()

    if not re.fullmatch(
        r"[^@\s]+@[^@\s]+\.[^@\s]+",
        email
    ):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid email address."
        )

    if not data.store_name.strip() or not data.seller_name.strip():
        raise HTTPException(
            status_code=400,
            detail="Store name and seller name are required."
        )

    existing_seller = db.query(Seller).filter(
        Seller.email == email
    ).first()

    if existing_seller:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    seller = Seller(
        store_name=data.store_name.strip(),
        name=data.seller_name.strip(),
        email=email,
        password_hash=hash_password(data.password)
    )

    db.add(seller)
    db.commit()
    db.refresh(seller)

    token = create_access_token(seller.id)

    return {
        "message": "Seller account created successfully.",
        "access_token": token,
        "token_type": "bearer",
        "seller": seller_response(seller)
    }


# --------------------------------------------------
# SELLER LOGIN
# --------------------------------------------------

@app.post("/api/auth/login")
def login(
    data: LoginRequest,
    db: Session = Depends(get_db)
):
    email = data.email.strip().lower()

    seller = db.query(Seller).filter(
        Seller.email == email
    ).first()

    if (
        seller is None
        or not verify_password(
            data.password,
            seller.password_hash
        )
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password."
        )

    token = create_access_token(seller.id)

    return {
        "message": "Login successful.",
        "access_token": token,
        "token_type": "bearer",
        "seller": seller_response(seller)
    }


# --------------------------------------------------
# CURRENT SELLER PROFILE
# --------------------------------------------------

@app.get("/api/auth/me")
def get_my_profile(
    current_seller: Seller = Depends(get_current_seller)
):
    return seller_response(current_seller)


# --------------------------------------------------
# OCR ENDPOINT
# --------------------------------------------------

@app.post("/api/ocr/scan")
async def scan_product_image(
    file: UploadFile = File(...)
):
    if (
        not file.content_type
        or not file.content_type.startswith("image/")
    ):
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid image."
        )

    image_bytes = await file.read()

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="The uploaded image is empty."
        )

    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="Image size must be below 10 MB."
        )

    try:
        result = scan_grocery_package(image_bytes)
        return result

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        print("OCR Error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to process the image. Please try another image."
        )


# --------------------------------------------------
# CREATE PRODUCT BATCH
# --------------------------------------------------

@app.post("/api/products")
def create_product(
    data: ProductCreateRequest,
    current_seller: Seller = Depends(get_current_seller),
    db: Session = Depends(get_db)
):
    if data.expiry_date < data.manufacturing_date:
        raise HTTPException(
            status_code=400,
            detail="Expiry date cannot be earlier than manufacturing date."
        )

    if data.selling_price < data.purchase_price:
        raise HTTPException(
            status_code=400,
            detail="Selling price cannot be lower than purchase price."
        )

    product = models.ProductBatch(
        seller_id=current_seller.id,
        product_name=data.product_name.strip(),
        category=data.category.strip(),
        batch_id=data.batch_id.strip() if data.batch_id else None,
        quantity=data.quantity,
        min_stock=data.min_stock,
        purchase_price=data.purchase_price,
        selling_price=data.selling_price,
        manufacturing_date=data.manufacturing_date,
        expiry_date=data.expiry_date
    )

    db.add(product)
    db.commit()
    db.refresh(product)

    return {
        "message": "Product saved successfully.",
        "product": {
            "id": product.id,
            "seller_id": product.seller_id,
            "product_name": product.product_name,
            "category": product.category,
            "batch_id": product.batch_id,
            "quantity": product.quantity,
            "min_stock": product.min_stock,
            "purchase_price": product.purchase_price,
            "selling_price": product.selling_price,
            "manufacturing_date": product.manufacturing_date.isoformat(),
            "expiry_date": product.expiry_date.isoformat()
        }
    }
@app.get("/api/products")
def get_products(
    current_seller: Seller = Depends(get_current_seller),
    db: Session = Depends(get_db)
):
    products = (
        db.query(models.ProductBatch)
        .filter(models.ProductBatch.seller_id == current_seller.id)
        .order_by(models.ProductBatch.expiry_date.asc())
        .all()
    )

    return {
        "total": len(products),
        "products": [
            {
                "id": product.id,
                "seller_id": product.seller_id,
                "product_name": product.product_name,
                "category": product.category,
                "batch_id": product.batch_id,
                "quantity": product.quantity,
                "min_stock": product.min_stock,
                "purchase_price": product.purchase_price,
                "selling_price": product.selling_price,
                "manufacturing_date": product.manufacturing_date.isoformat(),
                "expiry_date": product.expiry_date.isoformat()
            }
            for product in products
        ]
    }

# --------------------------------------------------
# RECORD A SALE AND REDUCE BATCH STOCK
# --------------------------------------------------

@app.post("/api/sales")
def create_sale(
    data: SaleCreateRequest,
    current_seller: Seller = Depends(get_current_seller),
    db: Session = Depends(get_db)
):
    # Find the batch belonging to the logged-in seller.
    query = db.query(models.ProductBatch).filter(
        models.ProductBatch.seller_id == current_seller.id,
        models.ProductBatch.batch_id == data.batch_id.strip()
    )

    # Product name can distinguish repeated batch IDs.
    if data.product_name:
        query = query.filter(
            models.ProductBatch.product_name == data.product_name.strip()
        )

    matching_batches = query.all()

    if not matching_batches:
        raise HTTPException(
            status_code=404,
            detail="Batch not found in your inventory."
        )

    if len(matching_batches) > 1:
        raise HTTPException(
            status_code=409,
            detail="This batch name matches multiple products. Please provide the product name too."
        )

    product = matching_batches[0]

    # Do not allow sales from expired batches.
    if product.expiry_date < date.today():
        raise HTTPException(
            status_code=400,
            detail="This batch has expired and cannot be sold."
        )

    if product.quantity < data.quantity_sold:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient stock. Only {product.quantity} units are available."
        )

    selling_price = (
        data.unit_selling_price
        if data.unit_selling_price is not None
        else product.selling_price
    )

    total_amount = round(selling_price * data.quantity_sold, 2)

    try:
        # Atomic stock reduction: prevents stock becoming negative.
        result = db.query(models.ProductBatch).filter(
            models.ProductBatch.id == product.id,
            models.ProductBatch.seller_id == current_seller.id,
            models.ProductBatch.quantity >= data.quantity_sold
        ).update(
            {
                models.ProductBatch.quantity:
                    models.ProductBatch.quantity - data.quantity_sold
            },
            synchronize_session=False
        )

        if result == 0:
            db.rollback()
            raise HTTPException(
                status_code=400,
                detail="Stock changed or is insufficient. Please refresh and try again."
            )

        db.refresh(product)

        sale = models.SalesTransaction(
            seller_id=current_seller.id,
            product_batch_id=product.id,
            product_name=product.product_name,
            batch_id=product.batch_id,
            quantity_sold=data.quantity_sold,
            unit_selling_price=selling_price,
            total_amount=total_amount
        )

        db.add(sale)
        db.commit()
        db.refresh(sale)

        return {
            "message": "Sale recorded and inventory updated successfully.",
            "sale": {
                "id": sale.id,
                "product_name": sale.product_name,
                "batch_id": sale.batch_id,
                "quantity_sold": sale.quantity_sold,
                "unit_selling_price": sale.unit_selling_price,
                "total_amount": sale.total_amount,
                "remaining_quantity": product.quantity,
                "created_at": (
                    sale.created_at.isoformat()
                    if sale.created_at else None
                )
            }
        }

    except HTTPException:
        raise
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to record the sale. Please try again."
        )


# --------------------------------------------------
# GET SELLER SALES HISTORY
# --------------------------------------------------

@app.get("/api/sales")
def get_sales(
    current_seller: Seller = Depends(get_current_seller),
    db: Session = Depends(get_db)
):
    sales = (
        db.query(models.SalesTransaction)
        .filter(
            models.SalesTransaction.seller_id == current_seller.id
        )
        .order_by(models.SalesTransaction.created_at.desc())
        .all()
    )

    return {
        "total": len(sales),
        "sales": [
            {
                "id": sale.id,
                "product_name": sale.product_name,
                "batch_id": sale.batch_id,
                "quantity_sold": sale.quantity_sold,
                "unit_selling_price": sale.unit_selling_price,
                "total_amount": sale.total_amount,
                "created_at": (
                    sale.created_at.isoformat()
                    if sale.created_at else None
                )
            }
            for sale in sales
        ]
    }
