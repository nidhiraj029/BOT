"""
Tests for the main FastAPI application
"""

import pytest
from fastapi import TestClient
from unittest.mock import patch, MagicMock
import json

# Import the main app
from main import app

client = TestClient(app)

class TestHealthEndpoints:
    """Test health check endpoints"""
    
    def test_root_endpoint(self):
        """Test root endpoint"""
        response = client.get("/")
        assert response.status_code == 200
        assert response.json()["status"] == "healthy"
    
    @patch('main.supabase')
    def test_health_check_success(self, mock_supabase):
        """Test successful health check"""
        mock_supabase.table.return_value.select.return_value.limit.return_value.execute.return_value = MagicMock()
        
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json()["status"] == "healthy"
        assert response.json()["database"] == "connected"
    
    @patch('main.supabase')
    def test_health_check_failure(self, mock_supabase):
        """Test health check failure"""
        mock_supabase.table.side_effect = Exception("Database connection failed")
        
        response = client.get("/health")
        assert response.status_code == 500

class TestAuthentication:
    """Test authentication endpoints"""
    
    def test_protected_endpoint_without_auth(self):
        """Test that protected endpoints require authentication"""
        response = client.get("/user/profile")
        assert response.status_code == 401
    
    @patch('main.get_current_user')
    def test_protected_endpoint_with_auth(self, mock_auth):
        """Test protected endpoint with valid authentication"""
        mock_user = MagicMock()
        mock_user.id = "test-user-id"
        mock_auth.return_value = mock_user
        
        # Mock Supabase response
        with patch('main.supabase') as mock_supabase:
            mock_supabase.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value.data = {
                "id": "test-user-id",
                "email": "test@example.com"
            }
            
            response = client.get("/user/profile")
            assert response.status_code == 200

class TestDiagnosisEndpoints:
    """Test diagnosis-related endpoints"""
    
    @patch('main.get_current_user')
    @patch('main.supabase')
    def test_create_diagnosis(self, mock_supabase, mock_auth):
        """Test diagnosis creation"""
        mock_user = MagicMock()
        mock_user.id = "test-user-id"
        mock_auth.return_value = mock_user
        
        # Mock Supabase responses
        mock_supabase.table.return_value.insert.return_value.execute.return_value = MagicMock()
        
        diagnosis_data = {
            "symptoms": "Headache and fever",
            "image_url": None
        }
        
        response = client.post("/diagnosis", json=diagnosis_data)
        assert response.status_code == 200
        assert "diagnoses" in response.json()
        assert "reasoning" in response.json()
    
    @patch('main.get_current_user')
    @patch('main.supabase')
    def test_submit_feedback(self, mock_supabase, mock_auth):
        """Test feedback submission"""
        mock_user = MagicMock()
        mock_user.id = "test-user-id"
        mock_auth.return_value = mock_user
        
        mock_supabase.table.return_value.insert.return_value.execute.return_value = MagicMock()
        
        feedback_data = {
            "session_id": "test-session-id",
            "helpful": True,
            "rating": 5
        }
        
        response = client.post("/feedback", json=feedback_data)
        assert response.status_code == 200
        assert "Feedback submitted successfully" in response.json()["message"]

class TestUserEndpoints:
    """Test user-related endpoints"""
    
    @patch('main.get_current_user')
    @patch('main.supabase')
    def test_get_user_history(self, mock_supabase, mock_auth):
        """Test getting user history"""
        mock_user = MagicMock()
        mock_user.id = "test-user-id"
        mock_auth.return_value = mock_user
        
        # Mock Supabase responses
        mock_supabase.table.return_value.select.return_value.eq.return_value.order.return_value.range.return_value.execute.return_value.data = []
        mock_supabase.table.return_value.select.return_value.eq.return_value.order.return_value.execute.return_value.data = []
        
        response = client.get("/user/history")
        assert response.status_code == 200
        assert "diagnosis_sessions" in response.json()
        assert "medical_history" in response.json()
        assert "appointments" in response.json()
    
    @patch('main.get_current_user')
    @patch('main.supabase')
    def test_update_user_profile(self, mock_supabase, mock_auth):
        """Test updating user profile"""
        mock_user = MagicMock()
        mock_user.id = "test-user-id"
        mock_auth.return_value = mock_user
        
        mock_supabase.table.return_value.update.return_value.eq.return_value.execute.return_value = MagicMock()
        
        profile_data = {
            "full_name": "John Doe",
            "phone": "+1234567890"
        }
        
        response = client.put("/user/profile", json=profile_data)
        assert response.status_code == 200
        assert "Profile updated successfully" in response.json()["message"]

class TestMedicalEndpoints:
    """Test medical-related endpoints"""
    
    @patch('main.get_current_user')
    @patch('main.supabase')
    def test_add_medical_history(self, mock_supabase, mock_auth):
        """Test adding medical history entry"""
        mock_user = MagicMock()
        mock_user.id = "test-user-id"
        mock_auth.return_value = mock_user
        
        mock_supabase.table.return_value.insert.return_value.execute.return_value = MagicMock()
        
        history_data = {
            "condition_name": "Diabetes",
            "diagnosis_date": "2023-01-01",
            "status": "active",
            "notes": "Type 2 diabetes"
        }
        
        response = client.post("/medical-history", json=history_data)
        assert response.status_code == 200
        assert "Medical history entry added" in response.json()["message"]
    
    @patch('main.get_current_user')
    @patch('main.supabase')
    def test_create_appointment(self, mock_supabase, mock_auth):
        """Test creating appointment"""
        mock_user = MagicMock()
        mock_user.id = "test-user-id"
        mock_auth.return_value = mock_user
        
        mock_supabase.table.return_value.insert.return_value.execute.return_value = MagicMock()
        
        appointment_data = {
            "appointment_date": "2024-01-15T10:00:00Z",
            "doctor_name": "Dr. Smith",
            "specialty": "Cardiology",
            "location": "Medical Center"
        }
        
        response = client.post("/appointments", json=appointment_data)
        assert response.status_code == 200
        assert "Appointment created" in response.json()["message"]

class TestAnalyticsEndpoints:
    """Test analytics endpoints"""
    
    @patch('main.get_current_user')
    @patch('main.supabase')
    def test_get_feedback_analytics(self, mock_supabase, mock_auth):
        """Test getting feedback analytics"""
        mock_user = MagicMock()
        mock_user.id = "test-user-id"
        mock_auth.return_value = mock_user
        
        # Mock feedback data
        mock_feedback_data = [
            {"helpful": True, "rating": 5},
            {"helpful": False, "rating": 2},
            {"helpful": True, "rating": 4}
        ]
        
        mock_supabase.table.return_value.select.return_value.execute.return_value.data = mock_feedback_data
        
        response = client.get("/analytics/feedback")
        assert response.status_code == 200
        assert "total_feedback" in response.json()
        assert "helpful_percentage" in response.json()
        assert "average_rating" in response.json()

if __name__ == "__main__":
    pytest.main([__file__])
