from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header, Request
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'default_secret')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ==================== Models ====================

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

class DealCreate(BaseModel):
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

class WatchlistItem(BaseModel):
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

# ==================== New Models for Admin/Chatbot/Helpdesk ====================

class DealSubmission(BaseModel):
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

class TicketResponse(BaseModel):
    ticket_id: str
    response: str

# Admin email configuration
ADMIN_EMAIL = "nspios7799@gmail.com"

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

async def get_current_user(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    token = authorization.split(" ")[1]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_optional_user(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        return None
    try:
        return await get_current_user(authorization)
    except:
        return None

async def get_admin_user(authorization: Optional[str] = Header(None)):
    user = await get_current_user(authorization)
    if not user.get("is_admin", False):
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# ==================== AI Service ====================

async def generate_deal_insights(deal: dict) -> dict:
    """Generate AI insights for a deal using OpenAI GPT-5.2"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            logger.warning("EMERGENT_LLM_KEY not found, using default insights")
            return get_default_insights(deal)
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"deal-analysis-{deal.get('id', 'unknown')}",
            system_message="""You are a SaaS deal analyst. Analyze deals and provide insights in JSON format.
            Be concise, practical, and focus on ROI potential. Always respond with valid JSON only."""
        ).with_model("openai", "gpt-5.2")
        
        prompt = f"""Analyze this SaaS deal and provide insights:
        
Name: {deal.get('name')}
Description: {deal.get('description')}
Original Price: ${deal.get('original_price')}
Deal Price: ${deal.get('deal_price')}
Category: {deal.get('category')}
Is Lifetime Deal: {deal.get('is_lifetime')}
Features: {', '.join(deal.get('features', []))}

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
        
        # Parse JSON response
        try:
            # Clean response if needed
            response_text = response.strip()
            if response_text.startswith("```"):
                response_text = response_text.split("```")[1]
                if response_text.startswith("json"):
                    response_text = response_text[4:]
            insights = json.loads(response_text)
            return insights
        except json.JSONDecodeError:
            logger.error(f"Failed to parse AI response: {response}")
            return get_default_insights(deal)
            
    except Exception as e:
        logger.error(f"AI analysis error: {str(e)}")
        return get_default_insights(deal)

def get_default_insights(deal: dict) -> dict:
    """Generate default insights when AI is unavailable"""
    discount = ((deal.get('original_price', 100) - deal.get('deal_price', 50)) / deal.get('original_price', 100)) * 100
    roi_score = min(95, int(discount + 20)) if deal.get('is_lifetime') else min(85, int(discount))
    
    return {
        "summary": f"{deal.get('name')} offers a {discount:.0f}% discount. {'Lifetime deal provides excellent long-term value.' if deal.get('is_lifetime') else 'Consider renewal costs.'}",
        "pros": [
            f"{discount:.0f}% savings from original price",
            "Well-established in the market" if deal.get('popularity', 0) > 50 else "Emerging solution worth considering",
            "Lifetime access" if deal.get('is_lifetime') else "Regular updates included"
        ],
        "cons": [
            "Market competition exists",
            "Learning curve may apply"
        ],
        "target_audience": f"Best for professionals in {deal.get('category', 'various')} looking for cost-effective solutions",
        "best_use_cases": [
            f"{deal.get('category')} workflow automation",
            "Small to medium team collaboration",
            "Cost-conscious startups"
        ],
        "roi_score": roi_score,
        "worth_buying": f"{'Yes' if roi_score > 60 else 'Maybe'} - {'Excellent value for lifetime access' if deal.get('is_lifetime') else 'Good value if you need these features'}"
    }

async def generate_comparison(deals: List[dict]) -> dict:
    """Generate AI comparison for multiple deals"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            return get_default_comparison(deals)
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"comparison-{uuid.uuid4()}",
            system_message="You are a SaaS comparison expert. Compare tools objectively and respond in JSON only."
        ).with_model("openai", "gpt-5.2")
        
        deals_info = "\n".join([
            f"- {d.get('name')}: ${d.get('deal_price')} ({'Lifetime' if d.get('is_lifetime') else 'Subscription'}), Category: {d.get('category')}, Features: {', '.join(d.get('features', [])[:3])}"
            for d in deals
        ])
        
        prompt = f"""Compare these SaaS deals:
{deals_info}

Respond with ONLY valid JSON:
{{
    "winner": "name of best overall deal",
    "winner_reason": "brief reason",
    "comparison_table": [
        {{"feature": "Price", "values": {{"Deal1": "$X", "Deal2": "$Y"}}}},
        {{"feature": "Best For", "values": {{"Deal1": "...", "Deal2": "..."}}}}
    ],
    "recommendations": ["recommendation 1", "recommendation 2"]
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
        except:
            return get_default_comparison(deals)
            
    except Exception as e:
        logger.error(f"Comparison error: {str(e)}")
        return get_default_comparison(deals)

def get_default_comparison(deals: List[dict]) -> dict:
    """Generate default comparison"""
    if not deals:
        return {"error": "No deals to compare"}
    
    # Find winner based on ROI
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

async def generate_personalized_recommendations(user: dict, deals: List[dict]) -> List[dict]:
    """Generate personalized deal recommendations"""
    user_interests = user.get('interests', [])
    
    if not user_interests:
        # Return top deals by ROI score
        sorted_deals = sorted(deals, key=lambda d: d.get('roi_score', 0), reverse=True)
        return sorted_deals[:5]
    
    # Filter and score deals based on interests
    scored_deals = []
    for deal in deals:
        score = deal.get('roi_score', 0)
        if deal.get('category', '').lower() in [i.lower() for i in user_interests]:
            score += 20
        if deal.get('is_lifetime'):
            score += 10
        scored_deals.append({**deal, 'recommendation_score': score})
    
    sorted_deals = sorted(scored_deals, key=lambda d: d.get('recommendation_score', 0), reverse=True)
    return sorted_deals[:5]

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
- KEY FEATURES: 
  * AI Deal Analysis with ROI scores (0-100)
  * Smart deal comparisons
  * Personalized recommendations
  * Watchlist with alerts
  * Advanced filtering

Be helpful, concise, and friendly. If asked about specific deals, explain that users should browse the platform to see current deals with AI insights."""
        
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
        return "SaaS Deals Intelligence Platform is an AI-powered application that helps you discover and analyze SaaS deals. Unlike regular deal sites, we provide AI insights including ROI scores, pros & cons, and personalized recommendations to help you make smarter buying decisions."
    
    if any(word in message_lower for word in ['why', 'need', 'benefit', 'useful']):
        return "Our platform saves you time and money by providing AI-powered analysis for every deal. Instead of spending hours researching, you get instant insights on ROI potential, target audience fit, and whether a deal is worth buying. Perfect for startup founders, marketers, and anyone looking for the best SaaS tools."
    
    if any(word in message_lower for word in ['who', 'user', 'for']):
        return "SaaS Deals Intelligence Platform is designed for startup founders, marketers, freelancers, agencies, and indie hackers. Anyone who wants to find great SaaS deals with intelligent analysis rather than just browsing endless lists will benefit from our AI-powered insights."
    
    if any(word in message_lower for word in ['feature', 'do', 'can']):
        return "Key features include: AI Deal Analysis with ROI scores (0-100), smart deal comparisons, personalized recommendations based on your interests, watchlist with expiry alerts, and advanced filtering by category, price, and deal type. Pro users get unlimited AI insights and early deal alerts!"
    
    if any(word in message_lower for word in ['price', 'cost', 'pro', 'subscription']):
        return "We offer a Free plan with basic features and limited AI insights. Pro subscription is $10/month or $99/year (save 2 months!) and includes unlimited AI insights, deal comparisons, unlimited watchlist, and early deal alerts."
    
    return "I'm here to help you learn about SaaS Deals Intelligence Platform! Ask me about what the platform does, why it's useful, who it's for, or any features you'd like to know about."

# ==================== Auth Routes ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Check if this is the admin email
    is_admin = user_data.email.lower() == ADMIN_EMAIL.lower()
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "name": user_data.name,
        "password_hash": hash_password(user_data.password),
        "is_pro": is_admin,  # Admin gets Pro by default
        "is_admin": is_admin,
        "is_banned": False,
        "interests": [],
        "notifications_enabled": True,
        "created_at": now
    }
    
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id, user_data.email)
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user_id,
            email=user_data.email,
            name=user_data.name,
            is_pro=is_admin,
            is_admin=is_admin,
            is_banned=False,
            interests=[],
            created_at=now
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Check if user is banned
    if user.get("is_banned", False):
        raise HTTPException(status_code=403, detail="Account has been suspended")
    
    if not verify_password(credentials.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["email"])
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            is_pro=user.get("is_pro", False),
            is_admin=user.get("is_admin", False),
            is_banned=user.get("is_banned", False),
            interests=user.get("interests", []),
            created_at=user.get("created_at", "")
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    return UserResponse(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        is_pro=user.get("is_pro", False),
        is_admin=user.get("is_admin", False),
        is_banned=user.get("is_banned", False),
        interests=user.get("interests", []),
        created_at=user.get("created_at", "")
    )

@api_router.put("/auth/preferences")
async def update_preferences(prefs: UserPreferencesUpdate, user: dict = Depends(get_current_user)):
    update_data = {}
    if prefs.interests is not None:
        update_data["interests"] = prefs.interests
    if prefs.notifications_enabled is not None:
        update_data["notifications_enabled"] = prefs.notifications_enabled
    
    if update_data:
        await db.users.update_one({"id": user["id"]}, {"$set": update_data})
    
    return {"message": "Preferences updated"}

# ==================== Deals Routes ====================

@api_router.get("/deals", response_model=List[DealResponse])
async def get_deals(
    category: Optional[str] = None,
    is_lifetime: Optional[bool] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    min_roi: Optional[int] = None,
    sort_by: Optional[str] = "popularity"
):
    query = {}
    if category:
        query["category"] = {"$regex": category, "$options": "i"}
    if is_lifetime is not None:
        query["is_lifetime"] = is_lifetime
    if min_price is not None:
        query["deal_price"] = {"$gte": min_price}
    if max_price is not None:
        query["deal_price"] = {**query.get("deal_price", {}), "$lte": max_price}
    if min_roi is not None:
        query["roi_score"] = {"$gte": min_roi}
    
    sort_field = "popularity"
    if sort_by == "price_low":
        sort_field = "deal_price"
    elif sort_by == "price_high":
        sort_field = ("deal_price", -1)
    elif sort_by == "roi":
        sort_field = ("roi_score", -1)
    elif sort_by == "newest":
        sort_field = ("created_at", -1)
    
    if isinstance(sort_field, tuple):
        deals = await db.deals.find(query, {"_id": 0}).sort(sort_field[0], sort_field[1]).to_list(100)
    else:
        deals = await db.deals.find(query, {"_id": 0}).sort(sort_field, -1).to_list(100)
    
    return deals

@api_router.get("/deals/recommended")
async def get_recommended_deals(user: dict = Depends(get_optional_user)):
    deals = await db.deals.find({}, {"_id": 0}).to_list(100)
    
    if user:
        recommended = await generate_personalized_recommendations(user, deals)
        return {"deals": recommended, "personalized": True}
    
    # Return top deals for non-authenticated users
    sorted_deals = sorted(deals, key=lambda d: d.get('roi_score', 0), reverse=True)[:5]
    return {"deals": sorted_deals, "personalized": False}

@api_router.get("/deals/{deal_id}", response_model=DealResponse)
async def get_deal(deal_id: str):
    deal = await db.deals.find_one({"id": deal_id}, {"_id": 0})
    if not deal:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    # Increment popularity
    await db.deals.update_one({"id": deal_id}, {"$inc": {"popularity": 1}})
    
    return deal

@api_router.post("/deals", response_model=DealResponse)
async def create_deal(deal_data: DealCreate):
    deal_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    deal_dict = {
        "id": deal_id,
        **deal_data.model_dump(),
        "popularity": 0,
        "created_at": now,
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
    }
    
    # Generate AI insights
    insights = await generate_deal_insights(deal_dict)
    
    deal_dict.update({
        "roi_score": insights.get("roi_score", 70),
        "ai_summary": insights.get("summary"),
        "ai_pros": insights.get("pros", []),
        "ai_cons": insights.get("cons", []),
        "ai_target_audience": insights.get("target_audience"),
        "ai_worth_buying": insights.get("worth_buying"),
        "ai_best_use_cases": insights.get("best_use_cases", [])
    })
    
    await db.deals.insert_one(deal_dict)
    
    # Return without _id
    deal_dict.pop("_id", None)
    return deal_dict

@api_router.post("/deals/compare")
async def compare_deals(request: CompareRequest):
    if len(request.deal_ids) < 2:
        raise HTTPException(status_code=400, detail="Need at least 2 deals to compare")
    
    deals = await db.deals.find({"id": {"$in": request.deal_ids}}, {"_id": 0}).to_list(10)
    
    if len(deals) < 2:
        raise HTTPException(status_code=404, detail="Not enough deals found")
    
    comparison = await generate_comparison(deals)
    
    return {
        "deals": deals,
        "comparison": comparison
    }

@api_router.post("/deals/{deal_id}/analyze")
async def analyze_deal(deal_id: str):
    """Re-analyze a deal with AI"""
    deal = await db.deals.find_one({"id": deal_id}, {"_id": 0})
    if not deal:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    insights = await generate_deal_insights(deal)
    
    update_data = {
        "roi_score": insights.get("roi_score", deal.get("roi_score", 70)),
        "ai_summary": insights.get("summary"),
        "ai_pros": insights.get("pros", []),
        "ai_cons": insights.get("cons", []),
        "ai_target_audience": insights.get("target_audience"),
        "ai_worth_buying": insights.get("worth_buying"),
        "ai_best_use_cases": insights.get("best_use_cases", [])
    }
    
    await db.deals.update_one({"id": deal_id}, {"$set": update_data})
    
    return {"message": "Deal analyzed", "insights": insights}

# ==================== Watchlist Routes ====================

@api_router.get("/watchlist")
async def get_watchlist(user: dict = Depends(get_current_user)):
    watchlist = await db.watchlists.find({"user_id": user["id"]}, {"_id": 0}).to_list(100)
    
    deal_ids = [item["deal_id"] for item in watchlist]
    deals = await db.deals.find({"id": {"$in": deal_ids}}, {"_id": 0}).to_list(100)
    
    # Add watchlist metadata
    watchlist_map = {item["deal_id"]: item for item in watchlist}
    for deal in deals:
        wl_item = watchlist_map.get(deal["id"], {})
        deal["watchlist_added_at"] = wl_item.get("added_at")
    
    return {"deals": deals}

@api_router.post("/watchlist")
async def add_to_watchlist(item: WatchlistItem, user: dict = Depends(get_current_user)):
    # Check if deal exists
    deal = await db.deals.find_one({"id": item.deal_id})
    if not deal:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    # Check if already in watchlist
    existing = await db.watchlists.find_one({
        "user_id": user["id"],
        "deal_id": item.deal_id
    })
    if existing:
        raise HTTPException(status_code=400, detail="Already in watchlist")
    
    watchlist_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "deal_id": item.deal_id,
        "added_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.watchlists.insert_one(watchlist_doc)
    
    return {"message": "Added to watchlist"}

@api_router.delete("/watchlist/{deal_id}")
async def remove_from_watchlist(deal_id: str, user: dict = Depends(get_current_user)):
    result = await db.watchlists.delete_one({
        "user_id": user["id"],
        "deal_id": deal_id
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not in watchlist")
    
    return {"message": "Removed from watchlist"}

# ==================== Categories Routes ====================

@api_router.get("/categories")
async def get_categories():
    categories = [
        {"id": "ai", "name": "AI & Automation", "icon": "brain", "count": 0},
        {"id": "marketing", "name": "Marketing", "icon": "megaphone", "count": 0},
        {"id": "seo", "name": "SEO Tools", "icon": "search", "count": 0},
        {"id": "design", "name": "Design", "icon": "palette", "count": 0},
        {"id": "productivity", "name": "Productivity", "icon": "zap", "count": 0},
        {"id": "development", "name": "Development", "icon": "code", "count": 0},
        {"id": "analytics", "name": "Analytics", "icon": "bar-chart", "count": 0},
        {"id": "communication", "name": "Communication", "icon": "message-circle", "count": 0},
        {"id": "finance", "name": "Finance", "icon": "dollar-sign", "count": 0},
        {"id": "security", "name": "Security", "icon": "shield", "count": 0}
    ]
    
    # Get counts from database
    pipeline = [
        {"$group": {"_id": {"$toLower": "$category"}, "count": {"$sum": 1}}}
    ]
    counts = await db.deals.aggregate(pipeline).to_list(100)
    count_map = {c["_id"]: c["count"] for c in counts}
    
    for cat in categories:
        cat["count"] = count_map.get(cat["id"], count_map.get(cat["name"].lower(), 0))
    
    return categories

# ==================== Payment Routes ====================

SUBSCRIPTION_PLANS = {
    "pro_monthly": {"amount": 10.00, "name": "Pro Monthly", "period": "monthly"},
    "pro_yearly": {"amount": 99.00, "name": "Pro Yearly", "period": "yearly"}
}

@api_router.post("/payments/checkout")
async def create_checkout(request: CheckoutRequest, user: dict = Depends(get_current_user)):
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
            "user_id": user["id"],
            "plan": request.plan,
            "user_email": user["email"]
        }
    )
    
    session = await stripe_checkout.create_checkout_session(checkout_request)
    
    # Create payment transaction record
    transaction_doc = {
        "id": str(uuid.uuid4()),
        "session_id": session.session_id,
        "user_id": user["id"],
        "user_email": user["email"],
        "plan": request.plan,
        "amount": plan["amount"],
        "currency": "usd",
        "payment_status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payment_transactions.insert_one(transaction_doc)
    
    return {"url": session.url, "session_id": session.session_id}

@api_router.get("/payments/status/{session_id}")
async def get_payment_status(session_id: str, user: dict = Depends(get_current_user)):
    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    
    api_key = os.environ.get('STRIPE_API_KEY')
    stripe_checkout = StripeCheckout(api_key=api_key, webhook_url="")
    
    status = await stripe_checkout.get_checkout_status(session_id)
    
    # Update transaction and user if paid
    if status.payment_status == "paid":
        # Check if already processed
        transaction = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
        if transaction and transaction.get("payment_status") != "paid":
            await db.payment_transactions.update_one(
                {"session_id": session_id},
                {"$set": {"payment_status": "paid", "paid_at": datetime.now(timezone.utc).isoformat()}}
            )
            await db.users.update_one(
                {"id": user["id"]},
                {"$set": {"is_pro": True, "pro_since": datetime.now(timezone.utc).isoformat()}}
            )
    
    return {
        "status": status.status,
        "payment_status": status.payment_status,
        "amount_total": status.amount_total,
        "currency": status.currency
    }

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    
    body = await request.body()
    signature = request.headers.get("Stripe-Signature")
    
    api_key = os.environ.get('STRIPE_API_KEY')
    stripe_checkout = StripeCheckout(api_key=api_key, webhook_url="")
    
    try:
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        if webhook_response.payment_status == "paid":
            user_id = webhook_response.metadata.get("user_id")
            if user_id:
                await db.users.update_one(
                    {"id": user_id},
                    {"$set": {"is_pro": True, "pro_since": datetime.now(timezone.utc).isoformat()}}
                )
                await db.payment_transactions.update_one(
                    {"session_id": webhook_response.session_id},
                    {"$set": {"payment_status": "paid"}}
                )
        
        return {"status": "success"}
    except Exception as e:
        logger.error(f"Webhook error: {str(e)}")
        return {"status": "error", "message": str(e)}

# ==================== Seed Data ====================

@api_router.post("/seed")
async def seed_data():
    """Seed the database with sample deals"""
    
    sample_deals = [
        {
            "name": "Notion AI",
            "description": "AI-powered workspace for notes, docs, and project management. Includes AI writing assistant, summarization, and automation features.",
            "original_price": 120.0,
            "deal_price": 49.0,
            "category": "Productivity",
            "is_lifetime": True,
            "website_url": "https://notion.so",
            "features": ["AI Writing Assistant", "Unlimited Blocks", "Team Collaboration", "API Access", "Templates Library"],
            "image_url": "https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=400"
        },
        {
            "name": "Jasper AI",
            "description": "Enterprise-grade AI content platform for marketing teams. Generate blog posts, ads, emails, and more with AI.",
            "original_price": 588.0,
            "deal_price": 199.0,
            "category": "AI",
            "is_lifetime": True,
            "website_url": "https://jasper.ai",
            "features": ["AI Content Generation", "Brand Voice", "SEO Optimization", "Team Workflows", "50+ Templates"],
            "image_url": "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400"
        },
        {
            "name": "Ahrefs Lite",
            "description": "Professional SEO toolset for keyword research, competitor analysis, and backlink monitoring.",
            "original_price": 999.0,
            "deal_price": 297.0,
            "category": "SEO",
            "is_lifetime": False,
            "website_url": "https://ahrefs.com",
            "features": ["Keyword Explorer", "Site Audit", "Rank Tracker", "Content Explorer", "Backlink Analysis"],
            "image_url": "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400"
        },
        {
            "name": "Canva Pro",
            "description": "Design platform with AI-powered tools for creating stunning graphics, presentations, and social media content.",
            "original_price": 155.0,
            "deal_price": 79.0,
            "category": "Design",
            "is_lifetime": True,
            "website_url": "https://canva.com",
            "features": ["AI Image Generator", "Brand Kit", "Background Remover", "100M+ Assets", "Team Collaboration"],
            "image_url": "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=400"
        },
        {
            "name": "Surfer SEO",
            "description": "AI-powered content optimization tool that helps you rank higher on Google with data-driven recommendations.",
            "original_price": 1188.0,
            "deal_price": 399.0,
            "category": "SEO",
            "is_lifetime": True,
            "website_url": "https://surferseo.com",
            "features": ["Content Editor", "SERP Analyzer", "Keyword Research", "AI Writer", "Content Audit"],
            "image_url": "https://images.unsplash.com/photo-1432888498266-38ffec3eaf0a?w=400"
        },
        {
            "name": "Mailchimp Pro",
            "description": "All-in-one marketing platform with email automation, landing pages, and AI-powered audience insights.",
            "original_price": 350.0,
            "deal_price": 149.0,
            "category": "Marketing",
            "is_lifetime": False,
            "website_url": "https://mailchimp.com",
            "features": ["Email Automation", "Landing Pages", "Audience Segmentation", "A/B Testing", "Analytics"],
            "image_url": "https://images.unsplash.com/photo-1563986768494-4dee2763ff3f?w=400"
        },
        {
            "name": "Zapier Teams",
            "description": "Automation platform connecting 5000+ apps. Automate workflows without code using AI-powered suggestions.",
            "original_price": 948.0,
            "deal_price": 299.0,
            "category": "AI",
            "is_lifetime": True,
            "website_url": "https://zapier.com",
            "features": ["5000+ App Integrations", "Multi-step Zaps", "AI Workflow Builder", "Team Sharing", "Premium Support"],
            "image_url": "https://images.unsplash.com/photo-1518770660439-4636190af475?w=400"
        },
        {
            "name": "Figma Pro",
            "description": "Collaborative design tool for UI/UX with AI-powered features for prototyping and handoff.",
            "original_price": 180.0,
            "deal_price": 89.0,
            "category": "Design",
            "is_lifetime": True,
            "website_url": "https://figma.com",
            "features": ["Real-time Collaboration", "Prototyping", "Design Systems", "Dev Mode", "Plugins"],
            "image_url": "https://images.unsplash.com/photo-1581291518633-83b4ebd1d83e?w=400"
        },
        {
            "name": "Buffer Analyze",
            "description": "Social media analytics and scheduling platform with AI-powered posting recommendations.",
            "original_price": 240.0,
            "deal_price": 99.0,
            "category": "Marketing",
            "is_lifetime": True,
            "website_url": "https://buffer.com",
            "features": ["Social Scheduling", "Analytics Dashboard", "AI Best Time to Post", "Team Collaboration", "Multi-platform"],
            "image_url": "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=400"
        },
        {
            "name": "Grammarly Business",
            "description": "AI writing assistant for teams with style guides, snippets, and brand tone consistency.",
            "original_price": 300.0,
            "deal_price": 129.0,
            "category": "AI",
            "is_lifetime": True,
            "website_url": "https://grammarly.com",
            "features": ["AI Writing Suggestions", "Brand Tones", "Style Guides", "Plagiarism Checker", "Analytics"],
            "image_url": "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=400"
        },
        {
            "name": "Hotjar Plus",
            "description": "Product analytics with heatmaps, session recordings, and AI-powered user behavior insights.",
            "original_price": 468.0,
            "deal_price": 179.0,
            "category": "Analytics",
            "is_lifetime": True,
            "website_url": "https://hotjar.com",
            "features": ["Heatmaps", "Session Recordings", "Surveys", "Funnels", "AI Insights"],
            "image_url": "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400"
        },
        {
            "name": "Slack Pro",
            "description": "Team communication platform with AI-powered search, summaries, and workflow automation.",
            "original_price": 150.0,
            "deal_price": 69.0,
            "category": "Communication",
            "is_lifetime": False,
            "website_url": "https://slack.com",
            "features": ["Channels", "AI Search", "Workflows", "App Integrations", "Huddles"],
            "image_url": "https://images.unsplash.com/photo-1563986768609-322da13575f3?w=400"
        }
    ]
    
    # Clear existing deals
    await db.deals.delete_many({})
    
    # Insert new deals with AI analysis
    for deal_data in sample_deals:
        deal_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        
        deal_dict = {
            "id": deal_id,
            **deal_data,
            "popularity": 50 + hash(deal_data["name"]) % 100,
            "created_at": now,
            "expires_at": (datetime.now(timezone.utc) + timedelta(days=30 + hash(deal_data["name"]) % 60)).isoformat()
        }
        
        # Generate insights
        insights = get_default_insights(deal_dict)
        deal_dict.update({
            "roi_score": insights["roi_score"],
            "ai_summary": insights["summary"],
            "ai_pros": insights["pros"],
            "ai_cons": insights["cons"],
            "ai_target_audience": insights["target_audience"],
            "ai_worth_buying": insights["worth_buying"],
            "ai_best_use_cases": insights["best_use_cases"]
        })
        
        await db.deals.insert_one(deal_dict)
    
    return {"message": f"Seeded {len(sample_deals)} deals"}

# ==================== Deal Submission Routes ====================

@api_router.post("/deals/submit")
async def submit_deal(deal_data: DealSubmission, user: dict = Depends(get_current_user)):
    """Submit a new deal for admin approval"""
    deal_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    submission_doc = {
        "id": deal_id,
        "submitted_by": user["id"],
        "submitted_by_email": user["email"],
        "submitted_by_name": user["name"],
        "status": "pending",  # pending, approved, rejected
        "rejection_reason": None,
        **deal_data.model_dump(),
        "created_at": now
    }
    
    await db.deal_submissions.insert_one(submission_doc)
    
    return {"message": "Deal submitted for review", "submission_id": deal_id}

@api_router.get("/deals/submissions/my")
async def get_my_submissions(user: dict = Depends(get_current_user)):
    """Get user's own deal submissions"""
    submissions = await db.deal_submissions.find(
        {"submitted_by": user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return {"submissions": submissions}

# ==================== Chatbot Routes ====================

@api_router.post("/chatbot/message")
async def chatbot_message(chat_msg: ChatMessage):
    """AI chatbot for application questions"""
    session_id = chat_msg.session_id or str(uuid.uuid4())
    
    response = await generate_chatbot_response(chat_msg.message, session_id)
    
    # Store chat history
    chat_doc = {
        "id": str(uuid.uuid4()),
        "session_id": session_id,
        "user_message": chat_msg.message,
        "bot_response": response,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.chat_history.insert_one(chat_doc)
    
    return {
        "response": response,
        "session_id": session_id
    }

# ==================== Helpdesk Routes ====================

@api_router.post("/helpdesk/ticket")
async def create_ticket(ticket: HelpTicket, user: dict = Depends(get_current_user)):
    """Create a new support ticket"""
    ticket_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    ticket_doc = {
        "id": ticket_id,
        "user_id": user["id"],
        "user_email": user["email"],
        "user_name": user["name"],
        "subject": ticket.subject,
        "message": ticket.message,
        "category": ticket.category,
        "status": "open",  # open, in_progress, resolved, closed
        "responses": [],
        "created_at": now,
        "updated_at": now
    }
    
    await db.support_tickets.insert_one(ticket_doc)
    
    return {"message": "Ticket created", "ticket_id": ticket_id}

@api_router.get("/helpdesk/tickets/my")
async def get_my_tickets(user: dict = Depends(get_current_user)):
    """Get user's support tickets"""
    tickets = await db.support_tickets.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return {"tickets": tickets}

@api_router.get("/helpdesk/ticket/{ticket_id}")
async def get_ticket(ticket_id: str, user: dict = Depends(get_current_user)):
    """Get a specific ticket"""
    ticket = await db.support_tickets.find_one(
        {"id": ticket_id, "user_id": user["id"]},
        {"_id": 0}
    )
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

# ==================== Admin Routes ====================

@api_router.get("/admin/stats")
async def get_admin_stats(admin: dict = Depends(get_admin_user)):
    """Get admin dashboard statistics"""
    total_users = await db.users.count_documents({})
    pro_users = await db.users.count_documents({"is_pro": True})
    total_deals = await db.deals.count_documents({})
    pending_submissions = await db.deal_submissions.count_documents({"status": "pending"})
    open_tickets = await db.support_tickets.count_documents({"status": "open"})
    
    # Get signups by day (last 30 days)
    thirty_days_ago = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
    recent_users = await db.users.find(
        {"created_at": {"$gte": thirty_days_ago}},
        {"_id": 0, "created_at": 1}
    ).to_list(1000)
    
    # Group by date
    signups_by_day = {}
    for user in recent_users:
        date = user["created_at"][:10]
        signups_by_day[date] = signups_by_day.get(date, 0) + 1
    
    return {
        "total_users": total_users,
        "pro_users": pro_users,
        "total_deals": total_deals,
        "pending_submissions": pending_submissions,
        "open_tickets": open_tickets,
        "signups_by_day": signups_by_day
    }

@api_router.get("/admin/users")
async def get_all_users(admin: dict = Depends(get_admin_user)):
    """Get all users for admin management"""
    users = await db.users.find(
        {},
        {"_id": 0, "password_hash": 0}
    ).sort("created_at", -1).to_list(1000)
    
    return {"users": users}

@api_router.put("/admin/user")
async def update_user_admin(update: UserAdminUpdate, admin: dict = Depends(get_admin_user)):
    """Admin update user (ban, upgrade to pro)"""
    update_data = {}
    if update.is_pro is not None:
        update_data["is_pro"] = update.is_pro
    if update.is_banned is not None:
        update_data["is_banned"] = update.is_banned
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No updates provided")
    
    result = await db.users.update_one(
        {"id": update.user_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"message": "User updated"}

@api_router.get("/admin/submissions")
async def get_pending_submissions(admin: dict = Depends(get_admin_user)):
    """Get all deal submissions for review"""
    submissions = await db.deal_submissions.find(
        {},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return {"submissions": submissions}

@api_router.post("/admin/submissions/approve")
async def approve_deal(approval: DealApproval, admin: dict = Depends(get_admin_user)):
    """Approve or reject a deal submission"""
    submission = await db.deal_submissions.find_one({"id": approval.deal_id}, {"_id": 0})
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    
    if approval.approved:
        # Create the actual deal
        deal_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        
        deal_dict = {
            "id": deal_id,
            "name": submission["name"],
            "description": submission["description"],
            "original_price": submission["original_price"],
            "deal_price": submission["deal_price"],
            "category": submission["category"],
            "is_lifetime": submission["is_lifetime"],
            "website_url": submission["website_url"],
            "features": submission.get("features", []),
            "image_url": submission.get("image_url"),
            "popularity": 0,
            "submitted_by": submission["submitted_by"],
            "created_at": now,
            "expires_at": (datetime.now(timezone.utc) + timedelta(days=60)).isoformat()
        }
        
        # Generate AI insights
        insights = await generate_deal_insights(deal_dict)
        deal_dict.update({
            "roi_score": insights.get("roi_score", 70),
            "ai_summary": insights.get("summary"),
            "ai_pros": insights.get("pros", []),
            "ai_cons": insights.get("cons", []),
            "ai_target_audience": insights.get("target_audience"),
            "ai_worth_buying": insights.get("worth_buying"),
            "ai_best_use_cases": insights.get("best_use_cases", [])
        })
        
        await db.deals.insert_one(deal_dict)
        
        # Update submission status
        await db.deal_submissions.update_one(
            {"id": approval.deal_id},
            {"$set": {"status": "approved", "approved_deal_id": deal_id}}
        )
        
        return {"message": "Deal approved and published", "deal_id": deal_id}
    else:
        # Reject the deal
        await db.deal_submissions.update_one(
            {"id": approval.deal_id},
            {"$set": {"status": "rejected", "rejection_reason": approval.rejection_reason}}
        )
        
        return {"message": "Deal rejected"}

@api_router.delete("/admin/deal/{deal_id}")
async def delete_deal_admin(deal_id: str, admin: dict = Depends(get_admin_user)):
    """Admin delete a deal"""
    result = await db.deals.delete_one({"id": deal_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Deal not found")
    return {"message": "Deal deleted"}

@api_router.put("/admin/deal/{deal_id}")
async def edit_deal_admin(deal_id: str, deal_data: DealCreate, admin: dict = Depends(get_admin_user)):
    """Admin edit a deal"""
    existing = await db.deals.find_one({"id": deal_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    update_data = deal_data.model_dump()
    
    # Regenerate AI insights if description changed
    if update_data.get("description") != existing.get("description"):
        insights = await generate_deal_insights({**existing, **update_data})
        update_data.update({
            "roi_score": insights.get("roi_score", existing.get("roi_score", 70)),
            "ai_summary": insights.get("summary"),
            "ai_pros": insights.get("pros", []),
            "ai_cons": insights.get("cons", []),
            "ai_target_audience": insights.get("target_audience"),
            "ai_worth_buying": insights.get("worth_buying"),
            "ai_best_use_cases": insights.get("best_use_cases", [])
        })
    
    await db.deals.update_one({"id": deal_id}, {"$set": update_data})
    
    return {"message": "Deal updated"}

@api_router.get("/admin/tickets")
async def get_all_tickets(admin: dict = Depends(get_admin_user)):
    """Get all support tickets"""
    tickets = await db.support_tickets.find(
        {},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return {"tickets": tickets}

@api_router.post("/admin/ticket/{ticket_id}/respond")
async def respond_to_ticket(ticket_id: str, response: TicketResponse, admin: dict = Depends(get_admin_user)):
    """Admin respond to a support ticket"""
    ticket = await db.support_tickets.find_one({"id": ticket_id})
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    response_doc = {
        "id": str(uuid.uuid4()),
        "admin_id": admin["id"],
        "admin_name": admin["name"],
        "response": response.response,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.support_tickets.update_one(
        {"id": ticket_id},
        {
            "$push": {"responses": response_doc},
            "$set": {"status": "in_progress", "updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    return {"message": "Response sent"}

@api_router.put("/admin/ticket/{ticket_id}/status")
async def update_ticket_status(ticket_id: str, status: str, admin: dict = Depends(get_admin_user)):
    """Update ticket status"""
    if status not in ["open", "in_progress", "resolved", "closed"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    result = await db.support_tickets.update_one(
        {"id": ticket_id},
        {"$set": {"status": status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    return {"message": f"Ticket status updated to {status}"}

# ==================== FAQ Routes ====================

@api_router.get("/faq")
async def get_faq():
    """Get FAQ items"""
    faqs = [
        {
            "id": "1",
            "question": "What is SaaS Deals Intelligence Platform?",
            "answer": "SaaS Deals Intelligence Platform is an AI-powered application that helps you discover, analyze, and decide on SaaS deals. Unlike traditional deal sites that just list products, we provide intelligent insights including ROI scores (0-100), pros & cons analysis, target audience recommendations, and 'Is it worth buying?' verdicts powered by GPT-5.2.",
            "category": "general"
        },
        {
            "id": "2",
            "question": "Why do I need this platform?",
            "answer": "Traditional deal sites leave you to research and evaluate deals yourself, which is time-consuming. Our platform uses AI to analyze every deal and provide actionable insights instantly. You'll know the ROI potential, who the deal is best for, and whether it's worth buying - saving hours of research time.",
            "category": "general"
        },
        {
            "id": "3",
            "question": "Who uses this platform?",
            "answer": "Our platform is designed for startup founders, marketers, freelancers, agencies, and indie hackers - anyone looking to find the best SaaS tools at discounted prices. Whether you're building a new startup or optimizing your existing tech stack, our AI insights help you make smarter purchasing decisions.",
            "category": "general"
        },
        {
            "id": "4",
            "question": "How does the AI analysis work?",
            "answer": "Our AI (powered by OpenAI GPT-5.2) analyzes each deal based on its features, pricing, category, and market positioning. It generates an ROI score (0-100), identifies pros and cons, determines the target audience, and provides a 'Worth Buying?' recommendation. The analysis is objective and data-driven.",
            "category": "features"
        },
        {
            "id": "5",
            "question": "What's the difference between Free and Pro plans?",
            "answer": "Free users can browse all deals, use basic filters, and view 5 AI insights per day with a 5-item watchlist limit. Pro members ($10/month or $99/year) get unlimited AI insights, the deal comparison tool, unlimited watchlist, early deal alerts, and priority support.",
            "category": "pricing"
        },
        {
            "id": "6",
            "question": "Can I submit my own deals?",
            "answer": "Yes! Registered users can submit deals they've found for inclusion in our platform. Submitted deals go through an admin review process to ensure quality and accuracy. Once approved, your deal will be published with full AI analysis.",
            "category": "features"
        },
        {
            "id": "7",
            "question": "How does the deal comparison tool work?",
            "answer": "The comparison tool lets you select up to 4 deals and view them side-by-side. Our AI generates a comparison table with pricing, features, and ROI scores, plus a winner recommendation based on overall value. It's perfect for choosing between similar tools.",
            "category": "features"
        },
        {
            "id": "8",
            "question": "What are lifetime deals?",
            "answer": "Lifetime deals are one-time purchases that give you permanent access to a SaaS product without recurring subscription fees. They typically offer significant savings over time. Our platform highlights lifetime deals and factors this into ROI calculations.",
            "category": "general"
        },
        {
            "id": "9",
            "question": "How do I get support?",
            "answer": "You can use our AI chatbot for instant answers to common questions, or submit a support ticket through the Helpdesk section for personalized assistance. Pro members receive priority support with faster response times.",
            "category": "support"
        },
        {
            "id": "10",
            "question": "Is my payment information secure?",
            "answer": "Yes, absolutely. We use Stripe for all payment processing, which is PCI-DSS compliant and used by millions of businesses worldwide. We never store your credit card information on our servers.",
            "category": "pricing"
        }
    ]
    
    return {"faqs": faqs}

# ==================== App Setup ====================

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
