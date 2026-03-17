from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from sqlalchemy import Column, String, Float, Boolean, Text, Integer, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from dotenv import load_dotenv
from pathlib import Path
import os
import uuid
from datetime import datetime, timezone

load_dotenv(Path(__file__).parent / '.env')

DATABASE_URL = os.environ.get('DATABASE_URL')
ASYNC_DATABASE_URL = DATABASE_URL.replace('postgresql://', 'postgresql+asyncpg://').split('?')[0]

engine = create_async_engine(
    ASYNC_DATABASE_URL,
    pool_size=10,
    max_overflow=5,
    pool_timeout=30,
    pool_recycle=1800,
    pool_pre_ping=False,
    echo=False,
    connect_args={
        "statement_cache_size": 0,  # Required for transaction pooler
        "command_timeout": 30,
    }
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False
)

Base = declarative_base()

def generate_uuid():
    return str(uuid.uuid4())

def utc_now():
    return datetime.now(timezone.utc)

# ==================== Models ====================

class User(Base):
    __tablename__ = 'users'
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    password_hash = Column(String(255), nullable=True)  # Nullable for OAuth users
    is_pro = Column(Boolean, default=False)
    is_admin = Column(Boolean, default=False)
    is_banned = Column(Boolean, default=False)
    interests = Column(JSON, default=list)
    notifications_enabled = Column(Boolean, default=True)
    pro_since = Column(DateTime(timezone=True), nullable=True)
    profile_picture = Column(String(500), nullable=True)
    auth_provider = Column(String(50), default='email')  # 'email', 'google', 'apple'
    created_at = Column(DateTime(timezone=True), default=utc_now)
    
    watchlist_items = relationship('WatchlistItem', back_populates='user', cascade='all, delete-orphan')
    deal_submissions = relationship('DealSubmission', back_populates='user', cascade='all, delete-orphan')
    support_tickets = relationship('SupportTicket', back_populates='user', cascade='all, delete-orphan')
    payment_transactions = relationship('PaymentTransaction', back_populates='user', cascade='all, delete-orphan')


class Deal(Base):
    __tablename__ = 'deals'
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False, index=True)
    description = Column(Text, nullable=False)
    original_price = Column(Float, nullable=False)
    deal_price = Column(Float, nullable=False)
    category = Column(String(100), nullable=False, index=True)
    is_lifetime = Column(Boolean, default=False, index=True)
    website_url = Column(String(500), nullable=False)
    features = Column(JSON, default=list)
    image_url = Column(String(500), nullable=True)
    roi_score = Column(Integer, default=70, index=True)
    ai_summary = Column(Text, nullable=True)
    ai_pros = Column(JSON, default=list)
    ai_cons = Column(JSON, default=list)
    ai_target_audience = Column(Text, nullable=True)
    ai_worth_buying = Column(Text, nullable=True)
    ai_best_use_cases = Column(JSON, default=list)
    popularity = Column(Integer, default=0, index=True)
    submitted_by = Column(String(36), nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    
    watchlist_items = relationship('WatchlistItem', back_populates='deal', cascade='all, delete-orphan')


class WatchlistItem(Base):
    __tablename__ = 'watchlist_items'
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    deal_id = Column(String(36), ForeignKey('deals.id', ondelete='CASCADE'), nullable=False, index=True)
    added_at = Column(DateTime(timezone=True), default=utc_now)
    
    user = relationship('User', back_populates='watchlist_items')
    deal = relationship('Deal', back_populates='watchlist_items')


class DealSubmission(Base):
    __tablename__ = 'deal_submissions'
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    original_price = Column(Float, nullable=False)
    deal_price = Column(Float, nullable=False)
    category = Column(String(100), nullable=False)
    is_lifetime = Column(Boolean, default=False)
    website_url = Column(String(500), nullable=False)
    features = Column(JSON, default=list)
    image_url = Column(String(500), nullable=True)
    status = Column(String(20), default='pending', index=True)  # pending, approved, rejected
    rejection_reason = Column(Text, nullable=True)
    approved_deal_id = Column(String(36), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    
    user = relationship('User', back_populates='deal_submissions')


class SupportTicket(Base):
    __tablename__ = 'support_tickets'
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    subject = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    category = Column(String(50), default='general')
    status = Column(String(20), default='open', index=True)  # open, in_progress, resolved, closed
    responses = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    updated_at = Column(DateTime(timezone=True), default=utc_now)
    
    user = relationship('User', back_populates='support_tickets')


class PaymentTransaction(Base):
    __tablename__ = 'payment_transactions'
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    session_id = Column(String(255), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    user_email = Column(String(255), nullable=False)
    plan = Column(String(50), nullable=False)
    amount = Column(Float, nullable=False)
    currency = Column(String(10), default='usd')
    payment_status = Column(String(20), default='pending')
    paid_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    
    user = relationship('User', back_populates='payment_transactions')


class ChatHistory(Base):
    __tablename__ = 'chat_history'
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    session_id = Column(String(100), nullable=False, index=True)
    user_message = Column(Text, nullable=False)
    bot_response = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now)


# Database session dependency
async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()
