from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header, Request, Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from sqlalchemy import select, update, delete, func, and_, or_
from sqlalchemy.orm import selectinload
import os
import logging
import asyncio
import httpx
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import json
import resend

# Database imports
from database import (
    get_db, AsyncSessionLocal, 
    User, Deal, WatchlistItem, DealSubmission, 
    SupportTicket, PaymentTransaction, ChatHistory,
    generate_uuid, utc_now
)
from sqlalchemy.ext.asyncio import AsyncSession

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'default_secret')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Admin email configuration
ADMIN_EMAIL = "nspios7799@gmail.com"

# Resend email configuration
RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ==================== Pydantic Models ====================

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    is_pro: bool = False
    is_admin: bool = False
    is_banned: bool = False
    interests: List[str] = []
    created_at: str

class UserPreferencesUpdate(BaseModel):
    interests: Optional[List[str]] = None
    notifications_enabled: Optional[bool] = None

class DealCreateModel(BaseModel):
    name: str
    description: str
    original_price: float
    deal_price: float
    category: str
    is_lifetime: bool = False
    website_url: str
    features: List[str] = []
    image_url: Optional[str] = None

class DealResponse(BaseModel):
    id: str
    name: str
    description: str
    original_price: float
    deal_price: float
    category: str
    is_lifetime: bool
    website_url: str
    features: List[str]
    image_url: Optional[str]
    roi_score: int
    ai_summary: Optional[str] = None
    ai_pros: List[str] = []
    ai_cons: List[str] = []
    ai_target_audience: Optional[str] = None
    ai_worth_buying: Optional[str] = None
    ai_best_use_cases: List[str] = []
    popularity: int = 0
    expires_at: Optional[str] = None
    created_at: str

class WatchlistItemModel(BaseModel):
    deal_id: str

class CompareRequest(BaseModel):
    deal_ids: List[str]

class CheckoutRequest(BaseModel):
    plan: str
    origin_url: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class DealSubmissionModel(BaseModel):
    name: str
    description: str
    original_price: float
    deal_price: float
    category: str
    is_lifetime: bool = False
    website_url: str
    features: List[str] = []
    image_url: Optional[str] = None

class DealApproval(BaseModel):
    deal_id: str
    approved: bool
    rejection_reason: Optional[str] = None

class UserAdminUpdate(BaseModel):
    user_id: str
    is_pro: Optional[bool] = None
    is_banned: Optional[bool] = None

class ChatMessage(BaseModel):
    message: str
    session_id: Optional[str] = None

class HelpTicket(BaseModel):
    subject: str
    message: str
    category: str = "general"

class TicketResponseModel(BaseModel):
    ticket_id: str
    response: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

# ==================== Auth Helpers ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(user_id: str, email: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(authorization: Optional[str] = Header(None), db: AsyncSession = Depends(get_db)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    token = authorization.split(" ")[1]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        result = await db.execute(select(User).where(User.id == payload["user_id"]))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_optional_user(authorization: Optional[str] = Header(None), db: AsyncSession = Depends(get_db)):
    if not authorization or not authorization.startswith("Bearer "):
        return None
    try:
        token = authorization.split(" ")[1]
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        result = await db.execute(select(User).where(User.id == payload["user_id"]))
        return result.scalar_one_or_none()
    except:
        return None

async def get_admin_user(authorization: Optional[str] = Header(None), db: AsyncSession = Depends(get_db)):
    user = await get_current_user(authorization, db)
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# ==================== Helper Functions ====================

def user_to_response(user: User) -> UserResponse:
    return UserResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        is_pro=user.is_pro,
        is_admin=user.is_admin,
        is_banned=user.is_banned,
        interests=user.interests or [],
        created_at=user.created_at.isoformat() if user.created_at else ""
    )

def deal_to_dict(deal: Deal) -> dict:
    return {
        "id": deal.id,
        "name": deal.name,
        "description": deal.description,
        "original_price": deal.original_price,
        "deal_price": deal.deal_price,
        "category": deal.category,
        "is_lifetime": deal.is_lifetime,
        "website_url": deal.website_url,
        "features": deal.features or [],
        "image_url": deal.image_url,
        "roi_score": deal.roi_score,
        "ai_summary": deal.ai_summary,
        "ai_pros": deal.ai_pros or [],
        "ai_cons": deal.ai_cons or [],
        "ai_target_audience": deal.ai_target_audience,
        "ai_worth_buying": deal.ai_worth_buying,
        "ai_best_use_cases": deal.ai_best_use_cases or [],
        "popularity": deal.popularity,
        "expires_at": deal.expires_at.isoformat() if deal.expires_at else None,
        "created_at": deal.created_at.isoformat() if deal.created_at else ""
    }

# ==================== AI Service ====================

async def generate_deal_insights(deal_data: dict) -> dict:
    """Generate AI insights for a deal using OpenAI GPT-5.2"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            return get_default_insights(deal_data)
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"deal-analysis-{deal_data.get('id', 'unknown')}",
            system_message="""You are a SaaS deal analyst. Analyze deals and provide insights in JSON format.
            Be concise, practical, and focus on ROI potential. Always respond with valid JSON only."""
        ).with_model("openai", "gpt-5.2")
        
        prompt = f"""Analyze this SaaS deal and provide insights:
        
Name: {deal_data.get('name')}
Description: {deal_data.get('description')}
Original Price: ${deal_data.get('original_price')}
Deal Price: ${deal_data.get('deal_price')}
Category: {deal_data.get('category')}
Is Lifetime Deal: {deal_data.get('is_lifetime')}
Features: {', '.join(deal_data.get('features', []))}

Respond with ONLY valid JSON (no markdown, no explanation):
{{
    "summary": "2-3 sentence summary",
    "pros": ["pro1", "pro2", "pro3"],
    "cons": ["con1", "con2"],
    "target_audience": "who should buy this",
    "best_use_cases": ["use case 1", "use case 2", "use case 3"],
    "roi_score": 75,
    "worth_buying": "Yes/No with brief reason"
}}"""
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        try:
            response_text = response.strip()
            if response_text.startswith("```"):
                response_text = response_text.split("```")[1]
                if response_text.startswith("json"):
                    response_text = response_text[4:]
            return json.loads(response_text)
        except json.JSONDecodeError:
            return get_default_insights(deal_data)
            
    except Exception as e:
        logger.error(f"AI analysis error: {str(e)}")
        return get_default_insights(deal_data)

def get_default_insights(deal_data: dict) -> dict:
    """Generate default insights when AI is unavailable"""
    original = deal_data.get('original_price', 100)
    deal = deal_data.get('deal_price', 50)
    discount = ((original - deal) / original) * 100 if original > 0 else 0
    roi_score = min(95, int(discount + 20)) if deal_data.get('is_lifetime') else min(85, int(discount))
    
    return {
        "summary": f"{deal_data.get('name')} offers a {discount:.0f}% discount. {'Lifetime deal provides excellent long-term value.' if deal_data.get('is_lifetime') else 'Consider renewal costs.'}",
        "pros": [
            f"{discount:.0f}% savings from original price",
            "Well-established in the market",
            "Lifetime access" if deal_data.get('is_lifetime') else "Regular updates included"
        ],
        "cons": ["Market competition exists", "Learning curve may apply"],
        "target_audience": f"Best for professionals in {deal_data.get('category', 'various')} looking for cost-effective solutions",
        "best_use_cases": [
            f"{deal_data.get('category')} workflow automation",
            "Small to medium team collaboration",
            "Cost-conscious startups"
        ],
        "roi_score": roi_score,
        "worth_buying": f"{'Yes' if roi_score > 60 else 'Maybe'} - {'Excellent value for lifetime access' if deal_data.get('is_lifetime') else 'Good value if you need these features'}"
    }

async def generate_comparison(deals: List[dict]) -> dict:
    """Generate AI comparison for multiple deals"""
    if not deals:
        return {"error": "No deals to compare"}
    
    winner = max(deals, key=lambda d: d.get('roi_score', 0))
    
    comparison_table = [
        {"feature": "Price", "values": {d.get('name'): f"${d.get('deal_price')}" for d in deals}},
        {"feature": "Original Price", "values": {d.get('name'): f"${d.get('original_price')}" for d in deals}},
        {"feature": "Deal Type", "values": {d.get('name'): "Lifetime" if d.get('is_lifetime') else "Subscription" for d in deals}},
        {"feature": "ROI Score", "values": {d.get('name'): f"{d.get('roi_score')}/100" for d in deals}},
        {"feature": "Category", "values": {d.get('name'): d.get('category') for d in deals}}
    ]
    
    return {
        "winner": winner.get('name'),
        "winner_reason": f"Best ROI score of {winner.get('roi_score')}/100 with {'lifetime access' if winner.get('is_lifetime') else 'competitive pricing'}",
        "comparison_table": comparison_table,
        "recommendations": [
            f"Consider {winner.get('name')} for best overall value",
            "Evaluate based on your specific use case and team size"
        ]
    }

async def generate_chatbot_response(message: str, session_id: str) -> str:
    """Generate AI chatbot response for application questions"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            return get_default_chatbot_response(message)
        
        system_message = """You are a helpful AI assistant for the SaaS Deals Intelligence Platform. 
        
About the Platform:
- WHAT: An AI-powered platform that helps users discover, analyze, and decide on SaaS deals with intelligent insights.
- WHY: Traditional deal sites just list products. We provide AI analysis including ROI scores, pros/cons, target audience recommendations, and "Is it worth buying?" verdicts.
- WHO USES IT: Startup founders, marketers, freelancers, agencies, and indie hackers looking for the best SaaS tools at discounted prices.
- KEY FEATURES: AI Deal Analysis with ROI scores (0-100), Smart deal comparisons, Personalized recommendations, Watchlist with alerts, Advanced filtering

Be helpful, concise, and friendly."""
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"chatbot-{session_id}",
            system_message=system_message
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=message)
        response = await chat.send_message(user_message)
        return response.strip()
            
    except Exception as e:
        logger.error(f"Chatbot error: {str(e)}")
        return get_default_chatbot_response(message)

def get_default_chatbot_response(message: str) -> str:
    """Fallback responses for chatbot"""
    message_lower = message.lower()
    
    if any(word in message_lower for word in ['what', 'about', 'platform', 'app']):
        return "SaaS Deals Intelligence Platform is an AI-powered application that helps you discover and analyze SaaS deals with intelligent insights including ROI scores, pros & cons, and personalized recommendations."
    
    if any(word in message_lower for word in ['why', 'need', 'benefit', 'useful']):
        return "Our platform saves you time and money by providing AI-powered analysis for every deal. Instead of spending hours researching, you get instant insights on ROI potential and whether a deal is worth buying."
    
    if any(word in message_lower for word in ['who', 'user', 'for']):
        return "SaaS Deals Intelligence Platform is designed for startup founders, marketers, freelancers, agencies, and indie hackers looking for the best SaaS tools at discounted prices."
    
    return "I'm here to help you learn about SaaS Deals Intelligence Platform! Ask me about what the platform does, why it's useful, or any features you'd like to know about."

# ==================== Auth Routes ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == user_data.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = generate_uuid()
    is_admin = user_data.email.lower() == ADMIN_EMAIL.lower()
    
    user = User(
        id=user_id,
        email=user_data.email,
        name=user_data.name,
        password_hash=hash_password(user_data.password),
        is_pro=is_admin,
        is_admin=is_admin,
        is_banned=False,
        interests=[],
        notifications_enabled=True
    )
    
    db.add(user)
    await db.commit()
    await db.refresh(user)
    
    token = create_token(user_id, user_data.email)
    
    return TokenResponse(access_token=token, user=user_to_response(user))

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == credentials.email))
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if user.is_banned:
        raise HTTPException(status_code=403, detail="Account has been suspended")
    
    if not verify_password(credentials.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user.id, user.email)
    return TokenResponse(access_token=token, user=user_to_response(user))

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user: User = Depends(get_current_user)):
    return user_to_response(user)

@api_router.put("/auth/preferences")
async def update_preferences(prefs: UserPreferencesUpdate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if prefs.interests is not None:
        user.interests = prefs.interests
    if prefs.notifications_enabled is not None:
        user.notifications_enabled = prefs.notifications_enabled
    
    await db.commit()
    return {"message": "Preferences updated"}

@api_router.post("/auth/forgot-password")
async def forgot_password(request: ForgotPasswordRequest, db: AsyncSession = Depends(get_db)):
    """Send password reset email"""
    result = await db.execute(select(User).where(User.email == request.email))
    user = result.scalar_one_or_none()
    
    # Always return success to prevent email enumeration
    if not user:
        return {"message": "If your email is registered, you will receive a password reset link."}
    
    # Create reset token (valid for 1 hour)
    reset_token = jwt.encode(
        {
            "user_id": user.id,
            "email": user.email,
            "purpose": "password_reset",
            "exp": datetime.now(timezone.utc) + timedelta(hours=1)
        },
        JWT_SECRET,
        algorithm=JWT_ALGORITHM
    )
    
    # Get frontend URL for reset link
    frontend_url = os.environ.get('FRONTEND_URL', 'https://dealwise-platform-1.preview.emergentagent.com')
    reset_link = f"{frontend_url}/reset-password?token={reset_token}"
    
    # Send email via Resend
    if RESEND_API_KEY:
        try:
            html_content = f"""
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #18181b; color: #fff;">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #a78bfa; margin: 0;">SaaS Deals Intelligence</h1>
                </div>
                <div style="background-color: #27272a; border-radius: 8px; padding: 30px;">
                    <h2 style="margin-top: 0; color: #f4f4f5;">Reset Your Password</h2>
                    <p style="color: #a1a1aa; line-height: 1.6;">
                        Hi {user.name},<br><br>
                        We received a request to reset your password. Click the button below to create a new password:
                    </p>
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="{reset_link}" 
                           style="background-color: #a78bfa; color: #18181b; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                            Reset Password
                        </a>
                    </div>
                    <p style="color: #71717a; font-size: 14px;">
                        This link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.
                    </p>
                </div>
                <p style="color: #52525b; font-size: 12px; text-align: center; margin-top: 30px;">
                    © 2024 SaaS Deals Intelligence Platform
                </p>
            </div>
            """
            
            params = {
                "from": SENDER_EMAIL,
                "to": [user.email],
                "subject": "Reset Your Password - SaaS Deals Intelligence",
                "html": html_content
            }
            
            await asyncio.to_thread(resend.Emails.send, params)
            logger.info(f"Password reset email sent to {user.email}")
        except Exception as e:
            logger.error(f"Failed to send reset email: {str(e)}")
            # Still return success to prevent enumeration
    
    return {"message": "If your email is registered, you will receive a password reset link."}

@api_router.post("/auth/reset-password")
async def reset_password(request: ResetPasswordRequest, db: AsyncSession = Depends(get_db)):
    """Reset password using token"""
    try:
        payload = jwt.decode(request.token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        
        if payload.get("purpose") != "password_reset":
            raise HTTPException(status_code=400, detail="Invalid reset token")
        
        result = await db.execute(select(User).where(User.id == payload["user_id"]))
        user = result.scalar_one_or_none()
        
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Update password
        user.password_hash = hash_password(request.new_password)
        await db.commit()
        
        logger.info(f"Password reset successful for {user.email}")
        return {"message": "Password has been reset successfully"}
        
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=400, detail="Reset link has expired. Please request a new one.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=400, detail="Invalid reset token")

@api_router.post("/auth/google/session")
async def google_auth_session(request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    """Exchange Emergent OAuth session_id for a user session"""
    try:
        body = await request.json()
        session_id = body.get("session_id")
        
        if not session_id:
            raise HTTPException(status_code=400, detail="session_id is required")
        
        # Call Emergent Auth API to get user data
        async with httpx.AsyncClient() as client:
            auth_response = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
            
            if auth_response.status_code != 200:
                logger.error(f"Emergent Auth error: {auth_response.text}")
                raise HTTPException(status_code=401, detail="Invalid session")
            
            google_user = auth_response.json()
        
        email = google_user.get("email")
        name = google_user.get("name", email.split("@")[0])
        picture = google_user.get("picture")
        
        # Check if user exists
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()
        
        if user:
            # Existing user - update profile picture if available
            if picture and not user.profile_picture:
                user.profile_picture = picture
            await db.commit()
        else:
            # New user - create account
            user_id = generate_uuid()
            is_admin = email.lower() == ADMIN_EMAIL.lower()
            
            user = User(
                id=user_id,
                email=email,
                name=name,
                password_hash="",  # OAuth users don't have password
                is_pro=is_admin,
                is_admin=is_admin,
                is_banned=False,
                interests=[],
                notifications_enabled=True,
                profile_picture=picture,
                auth_provider="google"
            )
            
            db.add(user)
            await db.commit()
            await db.refresh(user)
        
        if user.is_banned:
            raise HTTPException(status_code=403, detail="Account has been suspended")
        
        # Create JWT token
        token = create_token(user.id, user.email)
        
        logger.info(f"Google OAuth login successful for {user.email}")
        
        return {
            "access_token": token,
            "token_type": "bearer",
            "user": user_to_response(user)
        }
        
    except HTTPException:
        # Re-raise HTTP exceptions as-is
        raise
    except httpx.RequestError as e:
        logger.error(f"HTTP error during Google auth: {str(e)}")
        raise HTTPException(status_code=500, detail="Authentication service unavailable")
    except Exception as e:
        logger.error(f"Google auth error: {str(e)}")
        raise HTTPException(status_code=500, detail="Authentication failed")

# ==================== Deals Routes ====================

@api_router.get("/deals")
async def get_deals(
    category: Optional[str] = None,
    is_lifetime: Optional[bool] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    min_roi: Optional[int] = None,
    sort_by: Optional[str] = "popularity",
    db: AsyncSession = Depends(get_db)
):
    query = select(Deal)
    
    if category:
        query = query.where(Deal.category.ilike(f"%{category}%"))
    if is_lifetime is not None:
        query = query.where(Deal.is_lifetime == is_lifetime)
    if min_price is not None:
        query = query.where(Deal.deal_price >= min_price)
    if max_price is not None:
        query = query.where(Deal.deal_price <= max_price)
    if min_roi is not None:
        query = query.where(Deal.roi_score >= min_roi)
    
    if sort_by == "price_low":
        query = query.order_by(Deal.deal_price.asc())
    elif sort_by == "price_high":
        query = query.order_by(Deal.deal_price.desc())
    elif sort_by == "roi":
        query = query.order_by(Deal.roi_score.desc())
    elif sort_by == "newest":
        query = query.order_by(Deal.created_at.desc())
    else:
        query = query.order_by(Deal.popularity.desc())
    
    result = await db.execute(query.limit(100))
    deals = result.scalars().all()
    
    return [deal_to_dict(deal) for deal in deals]

@api_router.get("/deals/recommended")
async def get_recommended_deals(user: User = Depends(get_optional_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Deal).order_by(Deal.roi_score.desc()).limit(20))
    deals = result.scalars().all()
    
    deal_list = [deal_to_dict(d) for d in deals]
    
    if user and user.interests:
        # Score deals based on user interests
        for deal in deal_list:
            if deal['category'].lower() in [i.lower() for i in user.interests]:
                deal['recommendation_score'] = deal['roi_score'] + 20
            else:
                deal['recommendation_score'] = deal['roi_score']
        
        deal_list.sort(key=lambda d: d.get('recommendation_score', 0), reverse=True)
        return {"deals": deal_list[:5], "personalized": True}
    
    return {"deals": deal_list[:5], "personalized": False}

@api_router.get("/deals/{deal_id}")
async def get_deal(deal_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Deal).where(Deal.id == deal_id))
    deal = result.scalar_one_or_none()
    
    if not deal:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    deal.popularity += 1
    await db.commit()
    
    return deal_to_dict(deal)

@api_router.post("/deals")
async def create_deal(deal_data: DealCreateModel, db: AsyncSession = Depends(get_db)):
    deal_dict = deal_data.model_dump()
    insights = await generate_deal_insights(deal_dict)
    
    deal = Deal(
        id=generate_uuid(),
        **deal_dict,
        roi_score=insights.get("roi_score", 70),
        ai_summary=insights.get("summary"),
        ai_pros=insights.get("pros", []),
        ai_cons=insights.get("cons", []),
        ai_target_audience=insights.get("target_audience"),
        ai_worth_buying=insights.get("worth_buying"),
        ai_best_use_cases=insights.get("best_use_cases", []),
        popularity=0,
        expires_at=datetime.now(timezone.utc) + timedelta(days=30)
    )
    
    db.add(deal)
    await db.commit()
    await db.refresh(deal)
    
    return deal_to_dict(deal)

@api_router.post("/deals/compare")
async def compare_deals(request: CompareRequest, db: AsyncSession = Depends(get_db)):
    if len(request.deal_ids) < 2:
        raise HTTPException(status_code=400, detail="Need at least 2 deals to compare")
    
    result = await db.execute(select(Deal).where(Deal.id.in_(request.deal_ids)))
    deals = result.scalars().all()
    
    if len(deals) < 2:
        raise HTTPException(status_code=404, detail="Not enough deals found")
    
    deal_list = [deal_to_dict(d) for d in deals]
    comparison = await generate_comparison(deal_list)
    
    return {"deals": deal_list, "comparison": comparison}

@api_router.post("/deals/{deal_id}/analyze")
async def analyze_deal(deal_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Deal).where(Deal.id == deal_id))
    deal = result.scalar_one_or_none()
    
    if not deal:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    insights = await generate_deal_insights(deal_to_dict(deal))
    
    deal.roi_score = insights.get("roi_score", deal.roi_score)
    deal.ai_summary = insights.get("summary")
    deal.ai_pros = insights.get("pros", [])
    deal.ai_cons = insights.get("cons", [])
    deal.ai_target_audience = insights.get("target_audience")
    deal.ai_worth_buying = insights.get("worth_buying")
    deal.ai_best_use_cases = insights.get("best_use_cases", [])
    
    await db.commit()
    
    return {"message": "Deal analyzed", "insights": insights}

# ==================== Watchlist Routes ====================

@api_router.get("/watchlist")
async def get_watchlist(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(WatchlistItem)
        .options(selectinload(WatchlistItem.deal))
        .where(WatchlistItem.user_id == user.id)
    )
    items = result.scalars().all()
    
    deals = []
    for item in items:
        deal_dict = deal_to_dict(item.deal)
        deal_dict['watchlist_added_at'] = item.added_at.isoformat() if item.added_at else None
        deals.append(deal_dict)
    
    return {"deals": deals}

@api_router.post("/watchlist")
async def add_to_watchlist(item: WatchlistItemModel, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Deal).where(Deal.id == item.deal_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Deal not found")
    
    result = await db.execute(
        select(WatchlistItem).where(
            and_(WatchlistItem.user_id == user.id, WatchlistItem.deal_id == item.deal_id)
        )
    )
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Already in watchlist")
    
    watchlist_item = WatchlistItem(
        id=generate_uuid(),
        user_id=user.id,
        deal_id=item.deal_id
    )
    
    db.add(watchlist_item)
    await db.commit()
    
    return {"message": "Added to watchlist"}

@api_router.delete("/watchlist/{deal_id}")
async def remove_from_watchlist(deal_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(WatchlistItem).where(
            and_(WatchlistItem.user_id == user.id, WatchlistItem.deal_id == deal_id)
        )
    )
    item = result.scalar_one_or_none()
    
    if not item:
        raise HTTPException(status_code=404, detail="Item not in watchlist")
    
    await db.delete(item)
    await db.commit()
    
    return {"message": "Removed from watchlist"}

# ==================== Categories Routes ====================

@api_router.get("/categories")
async def get_categories(db: AsyncSession = Depends(get_db)):
    categories = [
        {"id": "ai", "name": "AI & Automation", "icon": "brain"},
        {"id": "marketing", "name": "Marketing", "icon": "megaphone"},
        {"id": "seo", "name": "SEO Tools", "icon": "search"},
        {"id": "design", "name": "Design", "icon": "palette"},
        {"id": "productivity", "name": "Productivity", "icon": "zap"},
        {"id": "development", "name": "Development", "icon": "code"},
        {"id": "analytics", "name": "Analytics", "icon": "bar-chart"},
        {"id": "communication", "name": "Communication", "icon": "message-circle"},
        {"id": "finance", "name": "Finance", "icon": "dollar-sign"},
        {"id": "security", "name": "Security", "icon": "shield"}
    ]
    
    result = await db.execute(
        select(Deal.category, func.count(Deal.id).label('count'))
        .group_by(Deal.category)
    )
    counts = {row[0].lower(): row[1] for row in result.all()}
    
    for cat in categories:
        cat["count"] = counts.get(cat["id"], counts.get(cat["name"].lower(), 0))
    
    return categories

# ==================== Deal Submission Routes ====================

@api_router.post("/deals/submit")
async def submit_deal(deal_data: DealSubmissionModel, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    submission = DealSubmission(
        id=generate_uuid(),
        user_id=user.id,
        **deal_data.model_dump(),
        status="pending"
    )
    
    db.add(submission)
    await db.commit()
    
    return {"message": "Deal submitted for review", "submission_id": submission.id}

@api_router.get("/deals/submissions/my")
async def get_my_submissions(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(DealSubmission)
        .where(DealSubmission.user_id == user.id)
        .order_by(DealSubmission.created_at.desc())
    )
    submissions = result.scalars().all()
    
    return {"submissions": [{
        "id": s.id,
        "name": s.name,
        "description": s.description,
        "original_price": s.original_price,
        "deal_price": s.deal_price,
        "category": s.category,
        "is_lifetime": s.is_lifetime,
        "status": s.status,
        "rejection_reason": s.rejection_reason,
        "created_at": s.created_at.isoformat() if s.created_at else ""
    } for s in submissions]}

# ==================== Chatbot Routes ====================

@api_router.post("/chatbot/message")
async def chatbot_message(chat_msg: ChatMessage, db: AsyncSession = Depends(get_db)):
    session_id = chat_msg.session_id or generate_uuid()
    response = await generate_chatbot_response(chat_msg.message, session_id)
    
    chat_entry = ChatHistory(
        id=generate_uuid(),
        session_id=session_id,
        user_message=chat_msg.message,
        bot_response=response
    )
    db.add(chat_entry)
    await db.commit()
    
    return {"response": response, "session_id": session_id}

# ==================== Helpdesk Routes ====================

@api_router.post("/helpdesk/ticket")
async def create_ticket(ticket: HelpTicket, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    ticket_entry = SupportTicket(
        id=generate_uuid(),
        user_id=user.id,
        subject=ticket.subject,
        message=ticket.message,
        category=ticket.category,
        status="open",
        responses=[]
    )
    
    db.add(ticket_entry)
    await db.commit()
    
    return {"message": "Ticket created", "ticket_id": ticket_entry.id}

@api_router.get("/helpdesk/tickets/my")
async def get_my_tickets(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(SupportTicket)
        .where(SupportTicket.user_id == user.id)
        .order_by(SupportTicket.created_at.desc())
    )
    tickets = result.scalars().all()
    
    return {"tickets": [{
        "id": t.id,
        "subject": t.subject,
        "message": t.message,
        "category": t.category,
        "status": t.status,
        "responses": t.responses or [],
        "created_at": t.created_at.isoformat() if t.created_at else "",
        "updated_at": t.updated_at.isoformat() if t.updated_at else ""
    } for t in tickets]}

@api_router.get("/helpdesk/ticket/{ticket_id}")
async def get_ticket(ticket_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(SupportTicket).where(
            and_(SupportTicket.id == ticket_id, SupportTicket.user_id == user.id)
        )
    )
    ticket = result.scalar_one_or_none()
    
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    return {
        "id": ticket.id,
        "subject": ticket.subject,
        "message": ticket.message,
        "category": ticket.category,
        "status": ticket.status,
        "responses": ticket.responses or [],
        "created_at": ticket.created_at.isoformat() if ticket.created_at else "",
        "updated_at": ticket.updated_at.isoformat() if ticket.updated_at else ""
    }

# ==================== Admin Routes ====================

@api_router.get("/admin/stats")
async def get_admin_stats(admin: User = Depends(get_admin_user), db: AsyncSession = Depends(get_db)):
    total_users = await db.execute(select(func.count(User.id)))
    pro_users = await db.execute(select(func.count(User.id)).where(User.is_pro == True))
    total_deals = await db.execute(select(func.count(Deal.id)))
    pending_submissions = await db.execute(select(func.count(DealSubmission.id)).where(DealSubmission.status == "pending"))
    open_tickets = await db.execute(select(func.count(SupportTicket.id)).where(SupportTicket.status == "open"))
    
    thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)
    result = await db.execute(
        select(User.created_at).where(User.created_at >= thirty_days_ago)
    )
    recent_users = result.scalars().all()
    
    signups_by_day = {}
    for created_at in recent_users:
        if created_at:
            date = created_at.strftime("%Y-%m-%d")
            signups_by_day[date] = signups_by_day.get(date, 0) + 1
    
    return {
        "total_users": total_users.scalar() or 0,
        "pro_users": pro_users.scalar() or 0,
        "total_deals": total_deals.scalar() or 0,
        "pending_submissions": pending_submissions.scalar() or 0,
        "open_tickets": open_tickets.scalar() or 0,
        "signups_by_day": signups_by_day
    }

@api_router.get("/admin/users")
async def get_all_users(admin: User = Depends(get_admin_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).order_by(User.created_at.desc()))
    users = result.scalars().all()
    
    return {"users": [{
        "id": u.id,
        "email": u.email,
        "name": u.name,
        "is_pro": u.is_pro,
        "is_admin": u.is_admin,
        "is_banned": u.is_banned,
        "created_at": u.created_at.isoformat() if u.created_at else ""
    } for u in users]}

@api_router.put("/admin/user")
async def update_user_admin(update_data: UserAdminUpdate, admin: User = Depends(get_admin_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.id == update_data.user_id))
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if update_data.is_pro is not None:
        user.is_pro = update_data.is_pro
    if update_data.is_banned is not None:
        user.is_banned = update_data.is_banned
    
    await db.commit()
    return {"message": "User updated"}

@api_router.get("/admin/submissions")
async def get_pending_submissions(admin: User = Depends(get_admin_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(DealSubmission)
        .options(selectinload(DealSubmission.user))
        .order_by(DealSubmission.created_at.desc())
    )
    submissions = result.scalars().all()
    
    return {"submissions": [{
        "id": s.id,
        "name": s.name,
        "description": s.description,
        "original_price": s.original_price,
        "deal_price": s.deal_price,
        "category": s.category,
        "is_lifetime": s.is_lifetime,
        "website_url": s.website_url,
        "status": s.status,
        "submitted_by": s.user_id,
        "submitted_by_name": s.user.name if s.user else "Unknown",
        "submitted_by_email": s.user.email if s.user else "",
        "created_at": s.created_at.isoformat() if s.created_at else ""
    } for s in submissions]}

@api_router.post("/admin/submissions/approve")
async def approve_deal(approval: DealApproval, admin: User = Depends(get_admin_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(DealSubmission).where(DealSubmission.id == approval.deal_id))
    submission = result.scalar_one_or_none()
    
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    
    if approval.approved:
        deal_dict = {
            "name": submission.name,
            "description": submission.description,
            "original_price": submission.original_price,
            "deal_price": submission.deal_price,
            "category": submission.category,
            "is_lifetime": submission.is_lifetime,
            "features": submission.features or []
        }
        insights = await generate_deal_insights(deal_dict)
        
        deal = Deal(
            id=generate_uuid(),
            name=submission.name,
            description=submission.description,
            original_price=submission.original_price,
            deal_price=submission.deal_price,
            category=submission.category,
            is_lifetime=submission.is_lifetime,
            website_url=submission.website_url,
            features=submission.features or [],
            image_url=submission.image_url,
            roi_score=insights.get("roi_score", 70),
            ai_summary=insights.get("summary"),
            ai_pros=insights.get("pros", []),
            ai_cons=insights.get("cons", []),
            ai_target_audience=insights.get("target_audience"),
            ai_worth_buying=insights.get("worth_buying"),
            ai_best_use_cases=insights.get("best_use_cases", []),
            popularity=0,
            submitted_by=submission.user_id,
            expires_at=datetime.now(timezone.utc) + timedelta(days=60)
        )
        
        db.add(deal)
        submission.status = "approved"
        submission.approved_deal_id = deal.id
        await db.commit()
        
        return {"message": "Deal approved and published", "deal_id": deal.id}
    else:
        submission.status = "rejected"
        submission.rejection_reason = approval.rejection_reason
        await db.commit()
        
        return {"message": "Deal rejected"}

@api_router.delete("/admin/deal/{deal_id}")
async def delete_deal_admin(deal_id: str, admin: User = Depends(get_admin_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Deal).where(Deal.id == deal_id))
    deal = result.scalar_one_or_none()
    
    if not deal:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    await db.delete(deal)
    await db.commit()
    
    return {"message": "Deal deleted"}

@api_router.put("/admin/deal/{deal_id}")
async def edit_deal_admin(deal_id: str, deal_data: DealCreateModel, admin: User = Depends(get_admin_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Deal).where(Deal.id == deal_id))
    deal = result.scalar_one_or_none()
    
    if not deal:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    for key, value in deal_data.model_dump().items():
        setattr(deal, key, value)
    
    await db.commit()
    return {"message": "Deal updated"}

@api_router.get("/admin/tickets")
async def get_all_tickets(admin: User = Depends(get_admin_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(SupportTicket)
        .options(selectinload(SupportTicket.user))
        .order_by(SupportTicket.created_at.desc())
    )
    tickets = result.scalars().all()
    
    return {"tickets": [{
        "id": t.id,
        "subject": t.subject,
        "message": t.message,
        "category": t.category,
        "status": t.status,
        "responses": t.responses or [],
        "user_id": t.user_id,
        "user_name": t.user.name if t.user else "Unknown",
        "user_email": t.user.email if t.user else "",
        "created_at": t.created_at.isoformat() if t.created_at else "",
        "updated_at": t.updated_at.isoformat() if t.updated_at else ""
    } for t in tickets]}

@api_router.post("/admin/ticket/{ticket_id}/respond")
async def respond_to_ticket(ticket_id: str, response: TicketResponseModel, admin: User = Depends(get_admin_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(SupportTicket).where(SupportTicket.id == ticket_id))
    ticket = result.scalar_one_or_none()
    
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    response_doc = {
        "id": generate_uuid(),
        "admin_id": admin.id,
        "admin_name": admin.name,
        "response": response.response,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    responses = ticket.responses or []
    responses.append(response_doc)
    ticket.responses = responses
    ticket.status = "in_progress"
    ticket.updated_at = datetime.now(timezone.utc)
    
    await db.commit()
    return {"message": "Response sent"}

@api_router.put("/admin/ticket/{ticket_id}/status")
async def update_ticket_status(ticket_id: str, status: str, admin: User = Depends(get_admin_user), db: AsyncSession = Depends(get_db)):
    if status not in ["open", "in_progress", "resolved", "closed"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    result = await db.execute(select(SupportTicket).where(SupportTicket.id == ticket_id))
    ticket = result.scalar_one_or_none()
    
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    ticket.status = status
    ticket.updated_at = datetime.now(timezone.utc)
    await db.commit()
    
    return {"message": f"Ticket status updated to {status}"}

# ==================== Payment Routes ====================

SUBSCRIPTION_PLANS = {
    "pro_monthly": {"amount": 10.00, "name": "Pro Monthly", "period": "monthly"},
    "pro_yearly": {"amount": 99.00, "name": "Pro Yearly", "period": "yearly"}
}

@api_router.post("/payments/checkout")
async def create_checkout(request: CheckoutRequest, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest
    
    if request.plan not in SUBSCRIPTION_PLANS:
        raise HTTPException(status_code=400, detail="Invalid plan")
    
    plan = SUBSCRIPTION_PLANS[request.plan]
    api_key = os.environ.get('STRIPE_API_KEY')
    
    if not api_key:
        raise HTTPException(status_code=500, detail="Payment not configured")
    
    host_url = request.origin_url.rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=api_key, webhook_url=webhook_url)
    
    success_url = f"{host_url}/payment-success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{host_url}/pricing"
    
    checkout_request = CheckoutSessionRequest(
        amount=plan["amount"],
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "user_id": user.id,
            "plan": request.plan,
            "user_email": user.email
        }
    )
    
    session = await stripe_checkout.create_checkout_session(checkout_request)
    
    transaction = PaymentTransaction(
        id=generate_uuid(),
        session_id=session.session_id,
        user_id=user.id,
        user_email=user.email,
        plan=request.plan,
        amount=plan["amount"],
        currency="usd",
        payment_status="pending"
    )
    
    db.add(transaction)
    await db.commit()
    
    return {"url": session.url, "session_id": session.session_id}

@api_router.get("/payments/status/{session_id}")
async def get_payment_status(session_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    
    api_key = os.environ.get('STRIPE_API_KEY')
    stripe_checkout = StripeCheckout(api_key=api_key, webhook_url="")
    
    status = await stripe_checkout.get_checkout_status(session_id)
    
    if status.payment_status == "paid":
        result = await db.execute(
            select(PaymentTransaction).where(PaymentTransaction.session_id == session_id)
        )
        transaction = result.scalar_one_or_none()
        
        if transaction and transaction.payment_status != "paid":
            transaction.payment_status = "paid"
            transaction.paid_at = datetime.now(timezone.utc)
            user.is_pro = True
            user.pro_since = datetime.now(timezone.utc)
            await db.commit()
    
    return {
        "status": status.status,
        "payment_status": status.payment_status,
        "amount_total": status.amount_total,
        "currency": status.currency
    }

# ==================== FAQ Routes ====================

@api_router.get("/faq")
async def get_faq():
    faqs = [
        {"id": "1", "question": "What is SaaS Deals Intelligence Platform?", "answer": "SaaS Deals Intelligence Platform is an AI-powered application that helps you discover, analyze, and decide on SaaS deals with intelligent insights including ROI scores (0-100), pros & cons analysis, and recommendations.", "category": "general"},
        {"id": "2", "question": "Why do I need this platform?", "answer": "Our platform uses AI to analyze every deal and provide actionable insights instantly, saving you hours of research time.", "category": "general"},
        {"id": "3", "question": "Who uses this platform?", "answer": "Startup founders, marketers, freelancers, agencies, and indie hackers looking for the best SaaS tools at discounted prices.", "category": "general"},
        {"id": "4", "question": "How does the AI analysis work?", "answer": "Our AI (powered by GPT-5.2) analyzes each deal based on features, pricing, and market positioning to generate ROI scores and recommendations.", "category": "features"},
        {"id": "5", "question": "What's the difference between Free and Pro plans?", "answer": "Free users get basic access. Pro members ($10/month) get unlimited AI insights, deal comparisons, unlimited watchlist, and early alerts.", "category": "pricing"}
    ]
    return {"faqs": faqs}

# ==================== Seed Data ====================

@api_router.post("/seed")
async def seed_data(db: AsyncSession = Depends(get_db)):
    """Seed the database with sample deals"""
    
    sample_deals = [
        {"name": "Notion AI", "description": "AI-powered workspace for notes, docs, and project management.", "original_price": 120.0, "deal_price": 49.0, "category": "Productivity", "is_lifetime": True, "website_url": "https://notion.so", "features": ["AI Writing Assistant", "Unlimited Blocks", "Team Collaboration"], "image_url": "https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=400"},
        {"name": "Jasper AI", "description": "Enterprise-grade AI content platform for marketing teams.", "original_price": 588.0, "deal_price": 199.0, "category": "AI", "is_lifetime": True, "website_url": "https://jasper.ai", "features": ["AI Content Generation", "Brand Voice", "SEO Optimization"], "image_url": "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400"},
        {"name": "Ahrefs Lite", "description": "Professional SEO toolset for keyword research and competitor analysis.", "original_price": 999.0, "deal_price": 297.0, "category": "SEO", "is_lifetime": False, "website_url": "https://ahrefs.com", "features": ["Keyword Explorer", "Site Audit", "Rank Tracker"], "image_url": "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400"},
        {"name": "Canva Pro", "description": "Design platform with AI-powered tools for stunning graphics.", "original_price": 155.0, "deal_price": 79.0, "category": "Design", "is_lifetime": True, "website_url": "https://canva.com", "features": ["AI Image Generator", "Brand Kit", "100M+ Assets"], "image_url": "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=400"},
        {"name": "Surfer SEO", "description": "AI-powered content optimization tool for higher Google rankings.", "original_price": 1188.0, "deal_price": 399.0, "category": "SEO", "is_lifetime": True, "website_url": "https://surferseo.com", "features": ["Content Editor", "SERP Analyzer", "AI Writer"], "image_url": "https://images.unsplash.com/photo-1432888498266-38ffec3eaf0a?w=400"},
        {"name": "Mailchimp Pro", "description": "All-in-one marketing platform with email automation.", "original_price": 350.0, "deal_price": 149.0, "category": "Marketing", "is_lifetime": False, "website_url": "https://mailchimp.com", "features": ["Email Automation", "Landing Pages", "A/B Testing"], "image_url": "https://images.unsplash.com/photo-1563986768494-4dee2763ff3f?w=400"},
        {"name": "Zapier Teams", "description": "Automation platform connecting 5000+ apps.", "original_price": 948.0, "deal_price": 299.0, "category": "AI", "is_lifetime": True, "website_url": "https://zapier.com", "features": ["5000+ App Integrations", "Multi-step Zaps", "AI Workflow Builder"], "image_url": "https://images.unsplash.com/photo-1518770660439-4636190af475?w=400"},
        {"name": "Figma Pro", "description": "Collaborative design tool for UI/UX with AI-powered features.", "original_price": 180.0, "deal_price": 89.0, "category": "Design", "is_lifetime": True, "website_url": "https://figma.com", "features": ["Real-time Collaboration", "Prototyping", "Design Systems"], "image_url": "https://images.unsplash.com/photo-1581291518633-83b4ebd1d83e?w=400"},
        {"name": "Buffer Analyze", "description": "Social media analytics and scheduling platform.", "original_price": 240.0, "deal_price": 99.0, "category": "Marketing", "is_lifetime": True, "website_url": "https://buffer.com", "features": ["Social Scheduling", "Analytics Dashboard", "AI Best Time to Post"], "image_url": "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=400"},
        {"name": "Grammarly Business", "description": "AI writing assistant for teams with style guides.", "original_price": 300.0, "deal_price": 129.0, "category": "AI", "is_lifetime": True, "website_url": "https://grammarly.com", "features": ["AI Writing Suggestions", "Brand Tones", "Plagiarism Checker"], "image_url": "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=400"},
        {"name": "Hotjar Plus", "description": "Product analytics with heatmaps and session recordings.", "original_price": 468.0, "deal_price": 179.0, "category": "Analytics", "is_lifetime": True, "website_url": "https://hotjar.com", "features": ["Heatmaps", "Session Recordings", "AI Insights"], "image_url": "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400"},
        {"name": "Slack Pro", "description": "Team communication platform with AI-powered search.", "original_price": 150.0, "deal_price": 69.0, "category": "Communication", "is_lifetime": False, "website_url": "https://slack.com", "features": ["Channels", "AI Search", "Workflows"], "image_url": "https://images.unsplash.com/photo-1563986768609-322da13575f3?w=400"}
    ]
    
    # Clear existing deals
    await db.execute(delete(Deal))
    await db.commit()
    
    for deal_data in sample_deals:
        insights = get_default_insights(deal_data)
        
        deal = Deal(
            id=generate_uuid(),
            **deal_data,
            roi_score=insights["roi_score"],
            ai_summary=insights["summary"],
            ai_pros=insights["pros"],
            ai_cons=insights["cons"],
            ai_target_audience=insights["target_audience"],
            ai_worth_buying=insights["worth_buying"],
            ai_best_use_cases=insights["best_use_cases"],
            popularity=50 + hash(deal_data["name"]) % 100,
            expires_at=datetime.now(timezone.utc) + timedelta(days=30 + hash(deal_data["name"]) % 60)
        )
        db.add(deal)
    
    await db.commit()
    
    return {"message": f"Seeded {len(sample_deals)} deals"}

# ==================== App Setup ====================

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
