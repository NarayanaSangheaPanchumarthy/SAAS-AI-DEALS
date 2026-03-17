"""
Test suite for SaaS Deals Intelligence Platform - Auth Features
Tests: Login, Forgot Password, Reset Password, Google OAuth Session
"""
import pytest
import requests
import os
import jwt
from datetime import datetime, timedelta

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
TEST_EMAIL = "nspios7799@gmail.com"
TEST_PASSWORD = "Thodaystreet7@"

class TestHealthAndBasics:
    """Basic connectivity tests"""
    
    def test_api_reachable(self):
        """Test that API is reachable"""
        response = requests.get(f"{BASE_URL}/api/deals")
        assert response.status_code == 200, f"API not reachable: {response.status_code}"
        print(f"✓ API is reachable, deals endpoint returned {response.status_code}")


class TestUserLogin:
    """User login endpoint tests"""
    
    def test_login_success(self):
        """Test successful login with valid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        
        data = response.json()
        assert "access_token" in data, "No access_token in response"
        assert "user" in data, "No user in response"
        assert data["user"]["email"] == TEST_EMAIL
        assert data["user"]["is_admin"] == True, "User should be admin"
        print(f"✓ Login successful for {TEST_EMAIL}")
    
    def test_login_invalid_password(self):
        """Test login with wrong password"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": "wrongpassword"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Invalid password correctly rejected")
    
    def test_login_nonexistent_user(self):
        """Test login with non-existent email"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "nonexistent@example.com",
            "password": "anypassword"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Non-existent user correctly rejected")


class TestForgotPassword:
    """Forgot password endpoint tests"""
    
    def test_forgot_password_valid_email(self):
        """Test forgot password with valid email"""
        response = requests.post(f"{BASE_URL}/api/auth/forgot-password", json={
            "email": TEST_EMAIL
        })
        # Should always return 200 to prevent email enumeration
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "message" in data
        print(f"✓ Forgot password request accepted for {TEST_EMAIL}")
    
    def test_forgot_password_invalid_email(self):
        """Test forgot password with non-existent email (should still return 200)"""
        response = requests.post(f"{BASE_URL}/api/auth/forgot-password", json={
            "email": "nonexistent@example.com"
        })
        # Should return 200 to prevent email enumeration
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ Forgot password correctly handles non-existent email (no enumeration)")
    
    def test_forgot_password_invalid_format(self):
        """Test forgot password with invalid email format"""
        response = requests.post(f"{BASE_URL}/api/auth/forgot-password", json={
            "email": "not-an-email"
        })
        # Should return 422 for validation error
        assert response.status_code == 422, f"Expected 422, got {response.status_code}"
        print("✓ Invalid email format correctly rejected")


class TestResetPassword:
    """Reset password endpoint tests"""
    
    def test_reset_password_invalid_token(self):
        """Test reset password with invalid token"""
        response = requests.post(f"{BASE_URL}/api/auth/reset-password", json={
            "token": "invalid_token_here",
            "new_password": "newpassword123"
        })
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print("✓ Invalid reset token correctly rejected")
    
    def test_reset_password_expired_token(self):
        """Test reset password with expired token"""
        # Create an expired token
        JWT_SECRET = "saas_deals_secret_key_2024_secure"  # From .env
        expired_token = jwt.encode({
            "user_id": "test-user-id",
            "purpose": "password_reset",
            "exp": datetime.utcnow() - timedelta(hours=2)  # Expired 2 hours ago
        }, JWT_SECRET, algorithm="HS256")
        
        response = requests.post(f"{BASE_URL}/api/auth/reset-password", json={
            "token": expired_token,
            "new_password": "newpassword123"
        })
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        data = response.json()
        assert "expired" in data.get("detail", "").lower(), f"Expected expiry message, got: {data}"
        print("✓ Expired reset token correctly rejected")
    
    def test_reset_password_wrong_purpose_token(self):
        """Test reset password with token that has wrong purpose"""
        JWT_SECRET = "saas_deals_secret_key_2024_secure"
        wrong_purpose_token = jwt.encode({
            "user_id": "test-user-id",
            "purpose": "login",  # Wrong purpose
            "exp": datetime.utcnow() + timedelta(hours=1)
        }, JWT_SECRET, algorithm="HS256")
        
        response = requests.post(f"{BASE_URL}/api/auth/reset-password", json={
            "token": wrong_purpose_token,
            "new_password": "newpassword123"
        })
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print("✓ Token with wrong purpose correctly rejected")


class TestGoogleOAuthSession:
    """Google OAuth session exchange endpoint tests"""
    
    def test_google_session_missing_session_id(self):
        """Test Google session exchange without session_id"""
        response = requests.post(f"{BASE_URL}/api/auth/google/session", json={})
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        data = response.json()
        assert "session_id" in data.get("detail", "").lower()
        print("✓ Missing session_id correctly rejected")
    
    def test_google_session_invalid_session_id(self):
        """Test Google session exchange with invalid session_id"""
        response = requests.post(f"{BASE_URL}/api/auth/google/session", json={
            "session_id": "invalid_session_id_12345"
        })
        # Should return 401 for invalid session
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Invalid session_id correctly rejected")


class TestAuthenticatedEndpoints:
    """Test endpoints that require authentication"""
    
    @pytest.fixture
    def auth_token(self):
        """Get authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        if response.status_code == 200:
            return response.json().get("access_token")
        pytest.skip("Authentication failed")
    
    def test_get_current_user(self, auth_token):
        """Test /auth/me endpoint"""
        response = requests.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data["email"] == TEST_EMAIL
        assert data["is_admin"] == True
        print(f"✓ /auth/me returns correct user data")
    
    def test_get_watchlist(self, auth_token):
        """Test watchlist endpoint"""
        response = requests.get(
            f"{BASE_URL}/api/watchlist",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ Watchlist endpoint accessible")
    
    def test_get_deals(self, auth_token):
        """Test deals endpoint"""
        response = requests.get(f"{BASE_URL}/api/deals")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert isinstance(data, list), "Deals should be a list"
        print(f"✓ Deals endpoint returns {len(data)} deals")
    
    def test_get_recommended_deals(self, auth_token):
        """Test recommended deals endpoint"""
        response = requests.get(
            f"{BASE_URL}/api/deals/recommended",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ Recommended deals endpoint accessible")


class TestAdminEndpoints:
    """Test admin-only endpoints"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        if response.status_code == 200:
            return response.json().get("access_token")
        pytest.skip("Admin authentication failed")
    
    def test_admin_stats(self, admin_token):
        """Test admin stats endpoint"""
        response = requests.get(
            f"{BASE_URL}/api/admin/stats",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ Admin stats endpoint accessible")
    
    def test_admin_users(self, admin_token):
        """Test admin users list endpoint"""
        response = requests.get(
            f"{BASE_URL}/api/admin/users",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        # API returns {"users": [...]} format
        if isinstance(data, dict) and "users" in data:
            users = data["users"]
        else:
            users = data
        assert isinstance(users, list), "Users should be a list"
        print(f"✓ Admin users endpoint returns {len(users)} users")
    
    def test_admin_submissions(self, admin_token):
        """Test admin submissions endpoint"""
        response = requests.get(
            f"{BASE_URL}/api/admin/submissions",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ Admin submissions endpoint accessible")
    
    def test_admin_tickets(self, admin_token):
        """Test admin tickets endpoint"""
        response = requests.get(
            f"{BASE_URL}/api/admin/tickets",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ Admin tickets endpoint accessible")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
