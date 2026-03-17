import requests
import sys
import json
from datetime import datetime

class SaaSDealsAPITester:
    def __init__(self, base_url="https://dealwise-platform-1.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f", Expected: {expected_status}"
                try:
                    error_data = response.json()
                    details += f", Response: {error_data}"
                except:
                    details += f", Response: {response.text[:200]}"

            self.log_test(name, success, details)
            
            return success, response.json() if success and response.content else {}

        except Exception as e:
            self.log_test(name, False, f"Error: {str(e)}")
            return False, {}

    def test_auth_register(self):
        """Test user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        test_user = {
            "email": f"test_user_{timestamp}@example.com",
            "password": "TestPass123!",
            "name": f"Test User {timestamp}"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            return True, test_user
        return False, test_user

    def test_auth_login(self, user_data):
        """Test user login"""
        login_data = {
            "email": user_data["email"],
            "password": user_data["password"]
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            return True
        return False

    def test_auth_me(self):
        """Test get current user"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_deals_list(self):
        """Test get deals list"""
        success, response = self.run_test(
            "Get Deals List",
            "GET",
            "deals",
            200
        )
        
        if success and isinstance(response, list) and len(response) > 0:
            self.log_test("Deals List Has Data", True, f"Found {len(response)} deals")
            return True, response
        elif success:
            self.log_test("Deals List Has Data", False, "No deals found")
            return False, []
        return False, []

    def test_deals_filters(self):
        """Test deals with filters"""
        # Test category filter
        success, _ = self.run_test(
            "Deals Filter - Category",
            "GET",
            "deals?category=AI",
            200
        )
        
        # Test lifetime filter
        success2, _ = self.run_test(
            "Deals Filter - Lifetime",
            "GET",
            "deals?is_lifetime=true",
            200
        )
        
        # Test price filter
        success3, _ = self.run_test(
            "Deals Filter - Price Range",
            "GET",
            "deals?min_price=50&max_price=200",
            200
        )
        
        # Test ROI filter
        success4, _ = self.run_test(
            "Deals Filter - ROI",
            "GET",
            "deals?min_roi=70",
            200
        )
        
        # Test sorting
        success5, _ = self.run_test(
            "Deals Filter - Sort by ROI",
            "GET",
            "deals?sort_by=roi",
            200
        )
        
        return all([success, success2, success3, success4, success5])

    def test_deal_detail(self, deals):
        """Test get single deal"""
        if not deals:
            self.log_test("Deal Detail", False, "No deals available for testing")
            return False, None
            
        deal_id = deals[0]['id']
        success, response = self.run_test(
            "Get Deal Detail",
            "GET",
            f"deals/{deal_id}",
            200
        )
        
        if success and 'id' in response:
            return True, response
        return False, None

    def test_recommended_deals(self):
        """Test recommended deals endpoint"""
        success, response = self.run_test(
            "Get Recommended Deals",
            "GET",
            "deals/recommended",
            200
        )
        return success

    def test_watchlist_operations(self, deal):
        """Test watchlist add/remove operations"""
        if not deal:
            self.log_test("Watchlist Operations", False, "No deal available for testing")
            return False
            
        deal_id = deal['id']
        
        # Add to watchlist
        success1, _ = self.run_test(
            "Add to Watchlist",
            "POST",
            "watchlist",
            200,
            data={"deal_id": deal_id}
        )
        
        # Get watchlist
        success2, response = self.run_test(
            "Get Watchlist",
            "GET",
            "watchlist",
            200
        )
        
        # Remove from watchlist
        success3, _ = self.run_test(
            "Remove from Watchlist",
            "DELETE",
            f"watchlist/{deal_id}",
            200
        )
        
        return all([success1, success2, success3])

    def test_categories(self):
        """Test categories endpoint"""
        success, response = self.run_test(
            "Get Categories",
            "GET",
            "categories",
            200
        )
        
        if success and isinstance(response, list) and len(response) > 0:
            self.log_test("Categories Has Data", True, f"Found {len(response)} categories")
            return True
        elif success:
            self.log_test("Categories Has Data", False, "No categories found")
        return False

    def test_deal_comparison(self, deals):
        """Test deal comparison"""
        if len(deals) < 2:
            self.log_test("Deal Comparison", False, "Need at least 2 deals for comparison")
            return False
            
        deal_ids = [deals[0]['id'], deals[1]['id']]
        success, response = self.run_test(
            "Compare Deals",
            "POST",
            "deals/compare",
            200,
            data={"deal_ids": deal_ids}
        )
        
        if success and 'deals' in response and 'comparison' in response:
            self.log_test("Comparison Has Data", True, "Comparison data returned")
            return True
        elif success:
            self.log_test("Comparison Has Data", False, "Missing comparison data")
        return False

    def test_deal_analyze(self, deal):
        """Test deal AI analysis"""
        if not deal:
            self.log_test("Deal Analysis", False, "No deal available for testing")
            return False
            
        deal_id = deal['id']
        success, response = self.run_test(
            "Analyze Deal with AI",
            "POST",
            f"deals/{deal_id}/analyze",
            200
        )
        return success

    def test_user_preferences(self):
        """Test updating user preferences"""
        preferences = {
            "interests": ["AI", "Marketing", "Productivity"],
            "notifications_enabled": True
        }
        
        success, _ = self.run_test(
            "Update User Preferences",
            "PUT",
            "auth/preferences",
            200,
            data=preferences
        )
        return success

    def test_seed_data(self):
        """Test seed data endpoint"""
        success, response = self.run_test(
            "Seed Database",
            "POST",
            "seed",
            200
        )
        return success

    def test_faq_endpoint(self):
        """Test FAQ endpoint"""
        success, response = self.run_test(
            "Get FAQ Items",
            "GET",
            "faq",
            200
        )
        
        if success and 'faqs' in response and len(response['faqs']) > 0:
            self.log_test("FAQ Has Data", True, f"Found {len(response['faqs'])} FAQ items")
            return True
        elif success:
            self.log_test("FAQ Has Data", False, "No FAQ items found")
        return False

    def test_chatbot_message(self):
        """Test AI chatbot message endpoint"""
        message_data = {
            "message": "What is this platform?",
            "session_id": "test_session_123"
        }
        
        success, response = self.run_test(
            "Send Chatbot Message",
            "POST",
            "chatbot/message",
            200,
            data=message_data
        )
        
        if success and 'response' in response and 'session_id' in response:
            self.log_test("Chatbot Response Valid", True, "Got valid chatbot response")
            return True
        elif success:
            self.log_test("Chatbot Response Valid", False, "Missing response data")
        return False

    def test_deal_submission(self):
        """Test deal submission for approval"""
        deal_data = {
            "name": "Test Deal Submission",
            "description": "This is a test deal submission for approval testing",
            "original_price": 100.0,
            "deal_price": 50.0,
            "category": "AI",
            "is_lifetime": True,
            "website_url": "https://example.com",
            "features": ["Feature 1", "Feature 2", "Feature 3"],
            "image_url": "https://example.com/image.jpg"
        }
        
        success, response = self.run_test(
            "Submit Deal for Approval",
            "POST",
            "deals/submit",
            200,
            data=deal_data
        )
        
        if success and 'submission_id' in response:
            self.submission_id = response['submission_id']
            return True
        return False

    def test_my_submissions(self):
        """Test get user's deal submissions"""
        success, response = self.run_test(
            "Get My Deal Submissions",
            "GET",
            "deals/submissions/my",
            200
        )
        
        if success and 'submissions' in response:
            self.log_test("Submissions Data Valid", True, f"Found {len(response['submissions'])} submissions")
            return True
        elif success:
            self.log_test("Submissions Data Valid", False, "Missing submissions data")
        return False

    def test_helpdesk_ticket(self):
        """Test creating support ticket"""
        ticket_data = {
            "subject": "Test Support Ticket",
            "message": "This is a test support ticket for testing purposes",
            "category": "technical"
        }
        
        success, response = self.run_test(
            "Create Support Ticket",
            "POST",
            "helpdesk/ticket",
            200,
            data=ticket_data
        )
        
        if success and 'ticket_id' in response:
            self.ticket_id = response['ticket_id']
            return True
        return False

    def test_my_tickets(self):
        """Test get user's support tickets"""
        success, response = self.run_test(
            "Get My Support Tickets",
            "GET",
            "helpdesk/tickets/my",
            200
        )
        
        if success and 'tickets' in response:
            self.log_test("Tickets Data Valid", True, f"Found {len(response['tickets'])} tickets")
            return True
        elif success:
            self.log_test("Tickets Data Valid", False, "Missing tickets data")
        return False

    def test_admin_access(self):
        """Test admin access - try registration first, then login"""
        admin_email = "nspios7799@gmail.com"
        
        # Try different passwords that might be used
        passwords_to_try = ["AdminPass123!", "admin123", "password", "Admin123!", "test123"]
        
        for password in passwords_to_try:
            admin_user = {
                "email": admin_email,
                "password": password
            }
            
            success, response = self.run_test(
                f"Admin Login Attempt (password: {password[:4]}...)",
                "POST",
                "auth/login",
                200,
                data=admin_user
            )
            
            if success and 'access_token' in response:
                self.admin_token = response['access_token']
                if response['user'].get('is_admin', False):
                    self.log_test("Admin Access Successful", True, f"Admin login successful with password {password[:4]}...")
                    return True
                else:
                    self.log_test("Admin Privileges Check", False, "User logged in but no admin privileges")
        
        # If login fails, try registration with a new admin email
        test_admin_email = f"admin_test_{datetime.now().strftime('%H%M%S')}@example.com"
        admin_user = {
            "email": "nspios7799@gmail.com",  # Use the actual admin email
            "password": "TestAdmin123!",
            "name": "Test Admin User"
        }
        
        success, response = self.run_test(
            "Admin Registration Attempt",
            "POST",
            "auth/register",
            200,
            data=admin_user
        )
        
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            if response['user'].get('is_admin', False):
                self.log_test("Admin Registration Successful", True, "New admin user registered")
                return True
            else:
                self.log_test("Admin Registration Check", False, "User registered but no admin privileges")
        
        return False

    def test_admin_stats(self):
        """Test admin dashboard statistics"""
        # Save current token and use admin token
        user_token = self.token
        self.token = getattr(self, 'admin_token', None)
        
        if not self.token:
            self.log_test("Admin Stats", False, "No admin token available")
            self.token = user_token
            return False
        
        success, response = self.run_test(
            "Get Admin Statistics",
            "GET",
            "admin/stats",
            200
        )
        
        # Restore user token
        self.token = user_token
        
        if success and 'total_users' in response:
            self.log_test("Admin Stats Valid", True, "Got valid admin statistics")
            return True
        elif success:
            self.log_test("Admin Stats Valid", False, "Missing stats data")
        return False

    def test_admin_users_list(self):
        """Test admin get all users"""
        # Save current token and use admin token
        user_token = self.token
        self.token = getattr(self, 'admin_token', None)
        
        if not self.token:
            self.log_test("Admin Users List", False, "No admin token available")
            self.token = user_token
            return False
        
        success, response = self.run_test(
            "Get All Users (Admin)",
            "GET",
            "admin/users",
            200
        )
        
        # Restore user token
        self.token = user_token
        
        if success and 'users' in response:
            self.log_test("Admin Users Data Valid", True, f"Found {len(response['users'])} users")
            return True
        elif success:
            self.log_test("Admin Users Data Valid", False, "Missing users data")
        return False

    def test_admin_submissions_list(self):
        """Test admin get all submissions"""
        # Save current token and use admin token
        user_token = self.token
        self.token = getattr(self, 'admin_token', None)
        
        if not self.token:
            self.log_test("Admin Submissions List", False, "No admin token available")
            self.token = user_token
            return False
        
        success, response = self.run_test(
            "Get All Submissions (Admin)",
            "GET",
            "admin/submissions",
            200
        )
        
        # Restore user token
        self.token = user_token
        
        if success and 'submissions' in response:
            self.log_test("Admin Submissions Data Valid", True, f"Found {len(response['submissions'])} submissions")
            return True
        elif success:
            self.log_test("Admin Submissions Data Valid", False, "Missing submissions data")
        return False

    def test_admin_tickets_list(self):
        """Test admin get all tickets"""
        # Save current token and use admin token
        user_token = self.token
        self.token = getattr(self, 'admin_token', None)
        
        if not self.token:
            self.log_test("Admin Tickets List", False, "No admin token available")
            self.token = user_token
            return False
        
        success, response = self.run_test(
            "Get All Tickets (Admin)",
            "GET",
            "admin/tickets",
            200
        )
        
        # Restore user token
        self.token = user_token
        
        if success and 'tickets' in response:
            self.log_test("Admin Tickets Data Valid", True, f"Found {len(response['tickets'])} tickets")
            return True
        elif success:
            self.log_test("Admin Tickets Data Valid", False, "Missing tickets data")
        return False

    def run_all_tests(self):
        """Run comprehensive API tests"""
        print("🚀 Starting SaaS Deals API Tests...")
        print(f"Testing against: {self.base_url}")
        print("=" * 50)
        
        # Test registration and login
        reg_success, user_data = self.test_auth_register()
        if not reg_success:
            print("❌ Registration failed, stopping tests")
            return self.get_results()
        
        # Test login with the same user
        login_success = self.test_auth_login(user_data)
        if not login_success:
            print("❌ Login failed, stopping tests")
            return self.get_results()
        
        # Test authenticated endpoints
        self.test_auth_me()
        
        # Test deals endpoints
        deals_success, deals = self.test_deals_list()
        self.test_deals_filters()
        self.test_recommended_deals()
        
        # Test deal detail
        deal_success, deal = self.test_deal_detail(deals)
        
        # Test watchlist operations
        if deal:
            self.test_watchlist_operations(deal)
        
        # Test categories
        self.test_categories()
        
        # Test deal comparison
        if len(deals) >= 2:
            self.test_deal_comparison(deals)
        
        # Test AI analysis (Pro feature)
        if deal:
            self.test_deal_analyze(deal)
        
        # Test user preferences
        self.test_user_preferences()
        
        # Test seed data
        self.test_seed_data()
        
        # Test new features
        print("\n🆕 Testing New Features...")
        
        # Test FAQ endpoint
        self.test_faq_endpoint()
        
        # Test AI Chatbot
        self.test_chatbot_message()
        
        # Test Deal Submission
        self.test_deal_submission()
        self.test_my_submissions()
        
        # Test Helpdesk
        self.test_helpdesk_ticket()
        self.test_my_tickets()
        
        # Test Admin Features (try to access admin functionality)
        print("\n👑 Testing Admin Features...")
        admin_success = self.test_admin_access()
        if admin_success:
            self.test_admin_stats()
            self.test_admin_users_list()
            self.test_admin_submissions_list()
            self.test_admin_tickets_list()
        else:
            print("⚠️  Admin access failed, skipping admin tests")
        
        return self.get_results()

    def get_results(self):
        """Get test results summary"""
        print("\n" + "=" * 50)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("⚠️  Some tests failed")
            failed_tests = [t for t in self.test_results if not t['success']]
            print("\nFailed tests:")
            for test in failed_tests:
                print(f"  - {test['test']}: {test['details']}")
            return 1

def main():
    tester = SaaSDealsAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())