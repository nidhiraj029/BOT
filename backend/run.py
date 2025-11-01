#!/usr/bin/env python3
"""
Symptom Sensei AI Backend Runner
Simple script to run the FastAPI application
"""

try:
    import importlib
    uvicorn = importlib.import_module("uvicorn")
except ImportError:
    import sys
    sys.exit(
        "Missing dependency 'uvicorn'. Install it with:\n"
        "    pip install uvicorn\n\n"
        "If you're using a virtual environment, activate it first."
    )

from config import get_settings

if __name__ == "__main__":
    settings = get_settings()
    
    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
        log_level=settings.log_level.lower()
    )