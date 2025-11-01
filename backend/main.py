"""
Symptom Sensei AI - Backend API
FastAPI backend with Supabase integration for medical AI diagnosis system
"""

from fastapi import FastAPI, HTTPException, Depends, status  # pyright: ignore[reportMissingImports]
from fastapi.middleware.cors import CORSMiddleware  # pyright: ignore[reportMissingImports]
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials  # pyright: ignore[reportMissingImports]
from pydantic import BaseModel, Field  # pyright: ignore[reportMissingImports]
from typing import List, Optional, Dict, Any
from datetime import datetime, date
import os
import json
import uuid
from supabase import create_client, Client
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Symptom Sensei AI API",
    description="Medical AI diagnosis system with Supabase backend",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security
security = HTTPBearer()

# Supabase configuration
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

# Make Supabase optional for development
if not SUPABASE_URL or not SUPABASE_KEY:
    logger.warning("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY not set - running in development mode without database")
    class DummySupabase:
        def table(self, *args, **kwargs):
            class DummyTable:
                def insert(self, *a, **kw):
                    class DummyExecuteResult:
                        def execute(self):
                            logger.info("DummySupabase: Skipping actual database insert (dev mode).")
                            return None
                    return DummyExecuteResult()
            return DummyTable()
    supabase = DummySupabase()
else:
    supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
class UserProfile(BaseModel):
    id: str
    email: str
    full_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    phone: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    medical_history: Optional[str] = None
    allergies: Optional[str] = None
    current_medications: Optional[str] = None

class DiagnosisRequest(BaseModel):
    symptoms: str = Field(..., description="Patient symptoms description")
    image_url: Optional[str] = Field(None, description="Base64 encoded image")
    image_analysis: Optional[str] = Field(None, description="AI analysis of uploaded image")

class DiagnosisResult(BaseModel):
    condition: str
    confidence: float = Field(..., ge=0, le=1)
    description: str

class DiagnosisResponse(BaseModel):
    diagnoses: List[DiagnosisResult]
    reasoning: str
    precautions: List[str]
    home_remedies: List[str]
    medications: List[str]
    triage_timing: str
    confidence_score: float

class FeedbackRequest(BaseModel):
    session_id: str
    helpful: bool
    feedback_text: Optional[str] = None
    rating: Optional[int] = Field(None, ge=1, le=5)

class MedicalHistoryEntry(BaseModel):
    condition_name: str
    diagnosis_date: Optional[date] = None
    status: Optional[str] = None
    notes: Optional[str] = None

class AppointmentRequest(BaseModel):
    appointment_date: datetime
    doctor_name: Optional[str] = None
    specialty: Optional[str] = None
    location: Optional[str] = None
    notes: Optional[str] = None
    session_id: Optional[str] = None

# Authentication dependency
async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Verify JWT token and return user"""
    # Verify token with Supabase
    response = getattr(getattr(supabase, "auth", None), "get_user", None)
    if not callable(response):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Supabase authentication not properly configured"
        )
    # Ensure the supabase object has 'auth' and 'get_user'
    auth_obj = getattr(supabase, "auth", None)
    if auth_obj is None or not hasattr(auth_obj, "get_user") or not callable(auth_obj.get_user):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Supabase 'auth' or 'get_user' method not available"
        )
    try:
        result = auth_obj.get_user(credentials.credentials)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Failed to authenticate user: {str(e)}"
        )
    user = getattr(result, "user", None)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials"
        )
    return user
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Supabase authentication not properly configured"
            )
        # Ensure the supabase object has 'auth' and 'get_user'
        auth_obj = getattr(supabase, "auth", None)
        if not hasattr(auth_obj, "get_user") or not callable(auth_obj.get_user):
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Supabase 'auth' or 'get_user' method not available"
            )
        try:
            result = auth_obj.get_user(credentials.credentials)
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Failed to authenticate user: {str(e)}"
            )
        user = getattr(result, "user", None)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication credentials"
            )
        return user
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials"
        )
    """Health check endpoint"""
    return {"message": "Symptom Sensei AI API", "status": "healthy"}

@app.get("/health")
async def health_check():
    """Detailed health check"""
    try:
        # Test Supabase connection
        users_table = getattr(supabase, "table", None)
        if not callable(users_table):
            raise Exception("Supabase 'table' method not available")
        table_obj = users_table("users")
        select_method = getattr(table_obj, "select", None)
        if not callable(select_method):
            raise Exception("Supabase 'select' method not available on users table")
        query = select_method("id")
        limit_method = getattr(query, "limit", None)
        if not callable(limit_method):
            raise Exception("Supabase 'limit' method not available on select query")
        result = limit_method(1)
        execute_method = getattr(result, "execute", None)
        if not callable(execute_method):
            raise Exception("Supabase 'execute' method not available on limited query")
        execute_method()
        return {
            "status": "healthy",
            "database": "connected",
            "timestamp": datetime.utcnow().isoformat()
        }
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        raise HTTPException(status_code=500, detail="Service unhealthy")

@app.post("/diagnosis", response_model=DiagnosisResponse)
async def create_diagnosis(
    request: DiagnosisRequest,
    current_user = Depends(get_current_user)
):
    """Create AI diagnosis for symptoms"""
    try:
        # Create diagnosis session
        session_data = {
            "id": str(uuid.uuid4()),
            "user_id": current_user.id,
            "symptoms": request.symptoms,
            "image_url": request.image_url,
            "image_analysis": request.image_analysis,
            "created_at": datetime.utcnow().isoformat()
        }
        
        # Insert session into database
        session_result = supabase.table("diagnosis_sessions").insert(session_data).execute()
        session_id = session_data["id"]
        
        # TODO: Integrate with AI service (OpenAI, Claude, etc.)
        # For now, return mock diagnosis
        mock_diagnosis = DiagnosisResponse(
            diagnoses=[
                DiagnosisResult(
                    condition="Common Cold",
                    confidence=0.75,
                    description="Viral upper respiratory infection"
                ),
                DiagnosisResult(
                    condition="Allergic Rhinitis",
                    confidence=0.25,
                    description="Allergic reaction to environmental triggers"
                )
            ],
            reasoning="Based on symptoms of runny nose, sneezing, and mild fatigue, the most likely diagnosis is a common cold. Consider allergies if symptoms persist or worsen.",
            precautions=[
                "Rest and stay hydrated",
                "Monitor for fever above 100.4°F",
                "Seek medical attention if symptoms worsen"
            ],
            home_remedies=[
                "Drink plenty of fluids",
                "Use saline nasal spray",
                "Get adequate rest"
            ],
            medications=[
                "Over-the-counter decongestants (consult pharmacist)",
                "Antihistamines for allergy symptoms"
            ],
            triage_timing="Monitor for 3-5 days, seek care if symptoms worsen",
            confidence_score=0.75
        )
        
        # Save diagnosis results
        diagnosis_data = {
            "id": str(uuid.uuid4()),
            "session_id": session_id,
            "diagnoses": [d.dict() for d in mock_diagnosis.diagnoses],
            "reasoning": mock_diagnosis.reasoning,
            "precautions": mock_diagnosis.precautions,
            "home_remedies": mock_diagnosis.home_remedies,
            "medications": mock_diagnosis.medications,
            "triage_timing": mock_diagnosis.triage_timing,
            "confidence_score": mock_diagnosis.confidence_score,
            "created_at": datetime.utcnow().isoformat()
        }
        
        supabase.table("diagnosis_results").insert(diagnosis_data).execute()
        
        return mock_diagnosis
        
    except Exception as e:
        logger.error(f"Diagnosis creation error: {e}")
        raise HTTPException(status_code=500, detail="Failed to create diagnosis")

@app.post("/feedback")
async def submit_feedback(
    feedback: FeedbackRequest,
    current_user = Depends(get_current_user)
):
    """Submit user feedback for diagnosis"""
    try:
        feedback_data = {
            "id": str(uuid.uuid4()),
            "session_id": feedback.session_id,
            "user_id": current_user.id,
            "helpful": feedback.helpful,
            "feedback_text": feedback.feedback_text,
            "rating": feedback.rating,
            "created_at": datetime.utcnow().isoformat()
        }
        
        result = supabase.table("diagnosis_feedback").insert(feedback_data).execute()
        
        return {"message": "Feedback submitted successfully", "feedback_id": feedback_data["id"]}
        
    except Exception as e:
        logger.error(f"Feedback submission error: {e}")
        raise HTTPException(status_code=500, detail="Failed to submit feedback")

@app.get("/user/history")
async def get_user_history(
    limit: int = 10,
    offset: int = 0,
    current_user = Depends(get_current_user)
):
    """Get user's diagnosis history and medical records"""
    # Get diagnosis sessions with results
    sessions = supabase.table("diagnosis_sessions").select(
        """
        id,
        symptoms,
        image_url,
        created_at,
        diagnosis_results (
            id,
            diagnoses,
            reasoning,
            precautions,
            home_remedies,
            medications,
            triage_timing,
            confidence_score,
            created_at
        )
        """
    )\
    .eq("user_id", current_user.id)\
    .order("created_at", desc=True)\
    .range(offset, offset + limit - 1)\
    .execute()
        )
        """
    )\
    .eq("user_id", current_user.id)\
    .order("created_at", desc=True)\
    .range(offset, offset + limit - 1)\
    .execute()
        created_at,
        diagnosis_results (
            id,
            diagnoses,
            reasoning,
            precautions,
            home_remedies,
            medications,
            triage_timing,
            confidence_score,
            created_at
        )
        """
    )
        created_at,
        diagnosis_results (
            id,
            diagnoses,
            reasoning,
            precautions,
            home_remedies,
            medications,
            triage_timing,
            confidence_score,
            created_at
        )
        """
    )\
    .eq("user_id", current_user.id)\
    .order("created_at", desc=True)\
    .range(offset, offset + limit - 1)\
    .execute()
            precautions,
            home_remedies,
            medications,
            triage_timing,
            confidence_score,
            created_at
        )
        """
    )
        created_at,
        diagnosis_results (
            id,
            diagnoses,
            reasoning,
            precautions,
            home_remedies,
            medications,
            triage_timing,
            confidence_score,
            created_at
        )
        """
    )\
    .eq("user_id", current_user.id)\
    .order("created_at", desc=True)\
    .range(offset, offset + limit - 1)\
    .execute()
        created_at,
        diagnosis_results (
            id,
            diagnoses,
            reasoning,
            precautions,
            home_remedies,
            medications,
            triage_timing,
            confidence_score,
            created_at
        )
        """
    )
        created_at,
        diagnosis_results (
            id,
            diagnoses,
            reasoning,
            precautions,
            home_remedies,
            medications,
            triage_timing,
            confidence_score,
            created_at
        )
        """
    )\
    .eq("user_id", current_user.id)\
    .order("created_at", desc=True)\
    .range(offset, offset + limit - 1)\
    .execute()
        created_at,
        diagnosis_results (
            id,
            diagnoses,
            reasoning,
            precautions,
            home_remedies,
            medications,
            triage_timing,
            confidence_score,
            created_at
        )
        """
    )
        created_at,
        diagnosis_results (
            id,
            diagnoses,
            reasoning,
            precautions,
            home_remedies,
            medications,
            triage_timing,
            confidence_score,
            created_at
        )
        """
    )\
    .eq("user_id", current_user.id)\
    .order("created_at", desc=True)\
    .range(offset, offset + limit - 1)\
    .execute()
        created_at,
        diagnosis_results (
            id,
            diagnoses,
            reasoning,
            precautions,
            home_remedies,
            medications,
            triage_timing,
            confidence_score,
            created_at
        )
        """
    )\
    .eq("user_id", current_user.id)\
    .order("created_at", desc=True)\
    .range(offset, offset + limit - 1)\
    .execute()
        created_at,
        diagnosis_results (
            id,
            diagnoses,
            reasoning,
            precautions,
            home_remedies,
            medications,
            triage_timing,
            confidence_score,
            created_at
        )
        """
    )\
    .eq("user_id", current_user.id)\
    .order("created_at", desc=True)\
    .range(offset, offset + limit - 1)\
    .execute()
        created_at,
        diagnosis_results (
            id,
            diagnoses,
            reasoning,
            precautions,
            home_remedies,
            medications,
            triage_timing,
            confidence_score,
            created_at
        )
        """
    )
        created_at,
        diagnosis_results (
            id,
            diagnoses,
            reasoning,
            precautions,
            home_remedies,
            medications,
            triage_timing,
            confidence_score,
            created_at
        )
        """
    )\
    .eq("user_id", current_user.id)\
    .order("created_at", desc=True)\
    .range(offset, offset + limit - 1)\
    .execute()
        created_at,
        diagnosis_results (
            id,
            diagnoses,
            reasoning,
            precautions,
            home_remedies,
            medications,
            triage_timing,
            confidence_score,
            created_at
        )
        """
    )\
    .eq("user_id", current_user.id)\
    .order("created_at", desc=True)\
    .range(offset, offset + limit - 1)\
    .execute()
            created_at,
            diagnosis_results (
                id,
                diagnoses,
                reasoning,
                precautions,
                home_remedies,
                medications,
                triage_timing,
                confidence_score,
                created_at
            )
            """
        ).eq("user_id", current_user.id)\
         .order("created_at", desc=True)\
         .range(offset, offset + limit - 1)\
         .execute()
                    confidence_score, created_at
                )
            """)\
            .eq("user_id", current_user.id)\
            .order("created_at", desc=True)\
            .range(offset, offset + limit - 1)\
            .execute()
        
        # Get medical history
        medical_history = supabase.table("medical_history")\
            .select("*")\
            .eq("user_id", current_user.id)\
            .order("created_at", desc=True)\
            .execute()
        
        # Get appointments
        appointments = supabase.table("appointments")\
            .select("*")\
            .eq("user_id", current_user.id)\
            .gte("appointment_date", datetime.utcnow().isoformat())\
            .order("appointment_date")\
            .execute()
        
        return {
            "diagnosis_sessions": sessions.data,
            "medical_history": medical_history.data,
            "appointments": appointments.data
        }
        
    except Exception as e:
        logger.error(f"History retrieval error: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve user history")

@app.get("/user/profile")
async def get_user_profile(current_user = Depends(get_current_user)):
    """Get user profile information"""
    try:
        profile = supabase.table("users")\
            .select("*")\
            .eq("id", current_user.id)\
            .single()\
            .execute()
        
        return profile.data
        
    except Exception as e:
        logger.error(f"Profile retrieval error: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve user profile")

@app.put("/user/profile")
async def update_user_profile(
    profile_data: UserProfile,
    current_user = Depends(get_current_user)
):
    """Update user profile"""
    try:
        update_data = profile_data.dict(exclude_unset=True)
        update_data["updated_at"] = datetime.utcnow().isoformat()
        
        result = supabase.table("users")\
            .update(update_data)\
            .eq("id", current_user.id)\
            .execute()
        
        return {"message": "Profile updated successfully"}
        
    except Exception as e:
        logger.error(f"Profile update error: {e}")
        raise HTTPException(status_code=500, detail="Failed to update profile")

@app.post("/medical-history")
async def add_medical_history(
    entry: MedicalHistoryEntry,
    current_user = Depends(get_current_user)
):
    """Add medical history entry"""
    try:
        history_data = {
            "id": str(uuid.uuid4()),
            "user_id": current_user.id,
            **entry.dict(),
            "created_at": datetime.utcnow().isoformat()
        }
        
        result = supabase.table("medical_history").insert(history_data).execute()
        
        return {"message": "Medical history entry added", "entry_id": history_data["id"]}
        
    except Exception as e:
        logger.error(f"Medical history error: {e}")
        raise HTTPException(status_code=500, detail="Failed to add medical history entry")

@app.post("/appointments")
async def create_appointment(
    appointment: AppointmentRequest,
    current_user = Depends(get_current_user)
):
    """Create medical appointment"""
    try:
        appointment_data = {
            "id": str(uuid.uuid4()),
            "user_id": current_user.id,
            **appointment.dict(),
            "status": "scheduled",
            "created_at": datetime.utcnow().isoformat()
        }
        
        result = supabase.table("appointments").insert(appointment_data).execute()
        
        return {"message": "Appointment created", "appointment_id": appointment_data["id"]}
        
    except Exception as e:
        logger.error(f"Appointment creation error: {e}")
        raise HTTPException(status_code=500, detail="Failed to create appointment")

@app.get("/analytics/feedback")
async def get_feedback_analytics(current_user = Depends(get_current_user)):
    """Get feedback analytics for admin users"""
    try:
        # Get feedback statistics
        feedback_stats = supabase.table("diagnosis_feedback")\
            .select("helpful, rating")\
            .execute()

        total_feedback = 0
        helpful_count = 0
        rating_total = 0
        rating_count = 0

        for f in feedback_stats.data or []:
            if isinstance(f, dict):
                total_feedback += 1
                if f.get("helpful") is True:
                    helpful_count += 1
                rating = f.get("rating")
                if isinstance(rating, (int, float)):
                    rating_total += rating
                    rating_count += 1

        avg_rating = rating_total / rating_count if rating_count else 0

        return {
            "total_feedback": total_feedback,
            "helpful_percentage": (helpful_count / max(1, total_feedback)) * 100,
            "average_rating": round(avg_rating, 2)
        }
        
    except Exception as e:
        logger.error(f"Analytics error: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve analytics")

if __name__ == "__main__":
    import uvicorn  # pyright: ignore[reportMissingImports]
    uvicorn.run(app, host="0.0.0.0", port=8000)
