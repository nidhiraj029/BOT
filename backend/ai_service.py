"""
AI Service for Symptom Sensei
Integrates with various AI providers for medical diagnosis
"""

import os
import json
from typing import Dict, Any, Optional
# import openai module dynamically to avoid static typing issues
import openai as openai_lib  # pyright: ignore[reportMissingImports]
import anthropic   # pyright: ignore[reportMissingImports]
import logging

logger = logging.getLogger(__name__)

class AIService:
    """AI service for medical diagnosis"""
    def __init__(self):
        # Annotate clients with Any to satisfy static type checkers (e.g., pyright)
        # Use getattr to access OpenAI constructor dynamically to avoid "Type of 'OpenAI' is unknown"
        self.openai_client: Any = getattr(openai_lib, "OpenAI")(api_key=os.getenv("OPENAI_API_KEY"))
        # Use getattr to access Anthropic constructor dynamically so static type checkers
        # won't report the type of "Anthropic" as unknown; keep runtime behavior the same.
        self.anthropic_client: Any = getattr(anthropic, "Anthropic")(api_key=os.getenv("ANTHROPIC_API_KEY"))
    
    async def analyze_symptoms(
        self, 
        symptoms: str, 
        image_base64: Optional[str] = None,
        user_context: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Analyze symptoms using AI and return diagnosis
        """
        try:
            # Prepare the prompt
            system_prompt = self._get_system_prompt()
            user_prompt = self._build_user_prompt(symptoms, image_base64, user_context)
            
            # Use Claude for analysis (better for medical reasoning)
            response = await self._call_claude(system_prompt, user_prompt, image_base64)
            
            return self._parse_response(response)
            
        except Exception as e:
            logger.error(f"AI analysis error: {e}")
            # Fallback to basic analysis
            return self._fallback_analysis(symptoms)
    
    def _get_system_prompt(self) -> str:
        """Get the system prompt for medical AI"""
        return """You are Symptom Sensei AI, an advanced medical AI assistant. Analyze symptoms and/or images to provide:

1. Top 3 differential diagnoses with confidence scores (0-1)
2. Step-by-step clinical reasoning
3. Specific precautions
4. Evidence-based home remedies
5. OTC medication suggestions (with disclaimers)
6. Triage timing (immediate/24hrs/72hrs/routine)

Format response as JSON:
{
  "diagnoses": [
    {
      "condition": "string",
      "confidence": number,
      "description": "string"
    }
  ],
  "reasoning": "string (detailed step-by-step explanation)",
  "precautions": ["string"],
  "home_remedies": ["string"],
  "medications": ["string (with dosage guidance)"],
  "triage_timing": "string"
}

IMPORTANT: 
- Be cautious and evidence-based
- Highlight red flags requiring immediate care
- Always include medical disclaimer
- Use clear, patient-friendly language"""
    
    def _build_user_prompt(
        self, 
        symptoms: str, 
        image_base64: Optional[str] = None,
        user_context: Optional[Dict[str, Any]] = None
    ) -> str:
        """Build user prompt with context"""
        prompt = f"Patient symptoms: {symptoms}"
        
        if user_context:
            if user_context.get("age"):
                prompt += f"\nPatient age: {user_context['age']}"
            if user_context.get("gender"):
                prompt += f"\nPatient gender: {user_context['gender']}"
            if user_context.get("medical_history"):
                prompt += f"\nMedical history: {user_context['medical_history']}"
            if user_context.get("allergies"):
                prompt += f"\nKnown allergies: {user_context['allergies']}"
            if user_context.get("current_medications"):
                prompt += f"\nCurrent medications: {user_context['current_medications']}"
        
        if image_base64:
            prompt += "\nImage analysis: Please analyze the uploaded image for visual symptoms."
        
        return prompt
    
    async def _call_claude(
        self, 
        system_prompt: str, 
        user_prompt: str, 
        image_base64: Optional[str] = None
    ) -> str:
        """Call Claude API for analysis"""
        try:
            messages: list[dict[str, Any]] = [
                {"role": "user", "content": user_prompt}
            ]
            
            if image_base64:
                # Add image to message
                messages[0]["content"] = [
                    {"type": "text", "text": user_prompt},
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": f"data:image/jpeg;base64,{image_base64}"
                        }
                    }
                ]
            
            response = self.anthropic_client.messages.create(
                model="claude-3-sonnet-20240229",
                max_tokens=4000,
                temperature=0.1,
                system=system_prompt,
                messages=messages
            )
            
            return response.content[0].text
            
        except Exception as e:
            logger.error(f"Claude API error: {e}")
            raise
    
    async def _call_openai(
        self, 
        system_prompt: str, 
        user_prompt: str, 
        image_base64: Optional[str] = None
    ) -> str:
        """Call OpenAI API for analysis"""
        try:
            messages: list[dict[str, Any]] = [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ]
            
            if image_base64:
                messages[1]["content"] = [
                    {"type": "text", "text": user_prompt},
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": f"data:image/jpeg;base64,{image_base64}"
                        }
                    }
                ]
            
            response = self.openai_client.chat.completions.create(
                model="gpt-4-vision-preview",
                messages=messages,
                max_tokens=4000,
                temperature=0.1
            )
            
            return response.choices[0].message.content
            
        except Exception as e:
            logger.error(f"OpenAI API error: {e}")
            raise
    
    def _parse_response(self, response: str) -> Dict[str, Any]:
        """Parse AI response and extract structured data"""
        try:
            # Try to parse as JSON
            if response.strip().startswith('{'):
                return json.loads(response)
            
            # If not JSON, extract information using regex or other methods
            return self._extract_from_text(response)
            
        except json.JSONDecodeError:
            logger.warning("Failed to parse JSON response, using text extraction")
            return self._extract_from_text(response)
    
    def _extract_from_text(self, text: str) -> Dict[str, Any]:
        """Extract structured data from text response"""
        # This is a simplified extraction - in production, use more sophisticated NLP
        return {
            "diagnoses": [
                {
                    "condition": "General Assessment",
                    "confidence": 0.5,
                    "description": "Based on symptoms provided"
                }
            ],
            "reasoning": text[:500] + "..." if len(text) > 500 else text,
            "precautions": [
                "Monitor symptoms closely",
                "Seek medical attention if symptoms worsen"
            ],
            "home_remedies": [
                "Rest and stay hydrated",
                "Monitor vital signs"
            ],
            "medications": [
                "Consult with healthcare provider before taking any medications"
            ],
            "triage_timing": "Monitor for 24-48 hours, seek care if symptoms worsen"
        }
    
    def _fallback_analysis(self, symptoms: str) -> Dict[str, Any]:
        """Fallback analysis when AI services are unavailable"""
        return {
            "diagnoses": [
                {
                    "condition": "Symptom Assessment",
                    "confidence": 0.3,
                    "description": "Requires professional medical evaluation"
                }
            ],
            "reasoning": f"Based on symptoms: {symptoms}. This requires professional medical evaluation.",
            "precautions": [
                "Seek professional medical advice",
                "Monitor symptoms closely",
                "Do not self-diagnose serious conditions"
            ],
            "home_remedies": [
                "Rest and stay hydrated",
                "Keep a symptom diary"
            ],
            "medications": [
                "Consult healthcare provider before taking any medications"
            ],
            "triage_timing": "Seek professional medical evaluation within 24-48 hours"
        }
    
    async def analyze_image(self, image_base64: str) -> str:
        """Analyze medical images (rashes, wounds, etc.)"""
        try:
            prompt = "Analyze this medical image for visible symptoms, rashes, wounds, or other medical conditions. Provide a detailed description of what you observe."
            
            response = await self._call_claude(
                "You are a medical AI assistant specializing in visual symptom analysis.",
                prompt,
                image_base64
            )
            
            return response
            
        except Exception as e:
            logger.error(f"Image analysis error: {e}")
            return "Unable to analyze image. Please consult a healthcare provider for visual symptom assessment."

# Global AI service instance
ai_service = AIService()
