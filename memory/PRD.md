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
- **Database**: PostgreSQL (Supabase)
- **AI**: OpenAI GPT-5.2 via Emergent LLM Key
- **Payments**: Stripe via Emergent Integration
- **Auth**: JWT-based + Google OAuth (Emergent Auth)
- **Email**: Resend (for password reset emails)

### Key Components
- DashboardLayout with Sidebar navigation
- AuthContext for user state management
- AI-powered deal analysis service
- Stripe checkout integration
- Admin panel for management
- AI Chatbot for user assistance
- Google OAuth integration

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

### Auth Features (Dec 2025 - Phase 3)
- [x] Email/Password login
- [x] User registration
- [x] Forgot Password with Resend email
- [x] Reset Password flow
- [x] Google Social Login (Emergent OAuth)

### Phase 2 Features (Jan 2026)
- [x] FAQ Section on landing page (what, why, who)
- [x] Dedicated /faq page with search and category filters
- [x] AI Chatbot (GPT-5.2 powered) for app questions
- [x] Submit Deal form for user submissions
- [x] Admin Panel with full capabilities:
  - Approve/reject deal submissions
  - Edit/delete any deal
  - Manage users (view, ban, upgrade to Pro)
  - View analytics (signups, deals viewed)
  - Respond to support tickets
- [x] Helpdesk for support tickets
- [x] Admin role for nspios7799@gmail.com

### User Flows
- [x] Landing page with value proposition + FAQ
- [x] User registration/login (email or Google)
- [x] Forgot password flow
- [x] Dashboard deal discovery
- [x] Deal detail viewing with AI insights
- [x] Adding deals to watchlist
- [x] Comparing multiple deals
- [x] Upgrading to Pro via Stripe
- [x] Submitting deals for approval
- [x] Creating support tickets
- [x] Chatting with AI Assistant

## Subscription Plans
- **Free**: Browse deals, basic filters, 5 AI insights/day, 5 watchlist items
- **Pro Monthly ($10/mo)**: Unlimited AI insights, comparisons, watchlist, early alerts
- **Pro Yearly ($99/yr)**: Everything in monthly + 2 months free

## API Endpoints

### Auth
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/preferences` - Update user preferences
- `POST /api/auth/forgot-password` - Request password reset email
- `POST /api/auth/reset-password` - Reset password with token
- `POST /api/auth/google/session` - Exchange Google OAuth session for JWT

### Deals
- `GET /api/deals` - List deals with filters
- `GET /api/deals/:id` - Get deal detail
- `POST /api/deals` - Create deal (admin)
- `POST /api/deals/compare` - Compare multiple deals
- `GET /api/deals/recommended` - Get AI recommendations
- `POST /api/deals/submit` - Submit deal for approval
- `GET /api/deals/submissions/my` - Get user's submissions

### Watchlist
- `GET/POST/DELETE /api/watchlist` - Watchlist CRUD

### Chatbot & Support
- `POST /api/chatbot/message` - AI chatbot conversation
- `GET /api/faq` - Get FAQ items
- `POST /api/helpdesk/ticket` - Create support ticket
- `GET /api/helpdesk/tickets/my` - Get user's tickets

### Admin
- `GET /api/admin/stats` - Dashboard statistics
- `GET /api/admin/users` - List all users
- `PUT /api/admin/user` - Update user (ban, upgrade)
- `GET /api/admin/submissions` - Get pending submissions
- `POST /api/admin/submissions/approve` - Approve/reject deal
- `DELETE /api/admin/deal/:id` - Delete deal
- `PUT /api/admin/deal/:id` - Edit deal
- `GET /api/admin/tickets` - Get all support tickets
- `POST /api/admin/ticket/:id/respond` - Respond to ticket

### Payments
- `POST /api/payments/checkout` - Create Stripe checkout
- `GET /api/payments/status/:sessionId` - Check payment status

## Admin Access
- Email: nspios7799@gmail.com
- Password: Thodaystreet7@
- Auto-assigned admin role on registration
- Full access to Admin Panel

## Current Status

### Working ✅
- All authentication flows (email, Google OAuth)
- Password reset with Resend email
- Dashboard with AI deal analysis
- Admin panel
- Deal submission and approval
- Watchlist
- AI Chatbot

### Known Limitations
- Resend emails only work to verified addresses in test mode
- Apple Social Login not yet implemented

## Backlog

### P0 - In Progress
- [ ] Apple Social Login

### P1 Features
- [ ] Email notifications for deal alerts
- [ ] Chrome extension for deal alerts
- [ ] Community ratings and reviews
- [ ] Trending score algorithm
- [ ] Affiliate link tracking

### P2 Features
- [ ] Deal expiration alerts
- [ ] Price drop notifications
- [ ] Deal history tracking
- [ ] Export watchlist
- [ ] Team accounts
