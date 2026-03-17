# SaaS Deals Intelligence Platform - PRD

## Overview
AI-powered web application that helps users discover, analyze, and decide on SaaS deals using intelligent insights.

## Target Audience
- Startup founders
- Marketers
- Freelancers
- Agencies
- Indie hackers

## Architecture

### Tech Stack
- **Frontend**: React 19 + Tailwind CSS + shadcn/ui
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **AI**: OpenAI GPT-5.2 via Emergent LLM Key
- **Payments**: Stripe via Emergent Integration
- **Auth**: JWT-based custom authentication

### Key Components
- DashboardLayout with Sidebar navigation
- AuthContext for user state management
- AI-powered deal analysis service
- Stripe checkout integration

## Implemented Features ✅

### Core Features (Jan 2026)
- [x] Premium dark mode dashboard UI (Stripe/Linear style)
- [x] AI Deal Analysis (ROI score 0-100, pros/cons, target audience)
- [x] AI Recommendation Engine (personalized based on interests)
- [x] Deal Comparison Tool (compare up to 4 deals side-by-side)
- [x] Smart Watchlist (save/remove deals)
- [x] Advanced Filters (category, lifetime, price range, ROI)
- [x] Deal Detail Pages with full AI insights
- [x] Categories browsing
- [x] User settings with interest preferences
- [x] Stripe payment integration for Pro subscription

### User Flows
- [x] Landing page with value proposition
- [x] User registration/login
- [x] Dashboard deal discovery
- [x] Deal detail viewing with AI insights
- [x] Adding deals to watchlist
- [x] Comparing multiple deals
- [x] Upgrading to Pro via Stripe

## Subscription Plans
- **Free**: Browse deals, basic filters, 5 AI insights/day, 5 watchlist items
- **Pro Monthly ($10/mo)**: Unlimited AI insights, comparisons, watchlist, early alerts
- **Pro Yearly ($99/yr)**: Everything in monthly + 2 months free

## API Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/preferences` - Update user preferences
- `GET /api/deals` - List deals with filters
- `GET /api/deals/:id` - Get deal detail
- `POST /api/deals/compare` - Compare multiple deals
- `GET /api/deals/recommended` - Get AI recommendations
- `GET/POST/DELETE /api/watchlist` - Watchlist CRUD
- `GET /api/categories` - List categories
- `POST /api/payments/checkout` - Create Stripe checkout
- `GET /api/payments/status/:sessionId` - Check payment status

## Backlog (P1 Features)
- [ ] Email notifications (SendGrid/Resend integration)
- [ ] AI chatbot for deal questions
- [ ] Chrome extension for deal alerts
- [ ] Community ratings and reviews
- [ ] Trending score algorithm
- [ ] Affiliate link tracking

## P2 Features
- [ ] Deal expiration alerts
- [ ] Price drop notifications
- [ ] Deal history tracking
- [ ] Export watchlist
- [ ] Team accounts
