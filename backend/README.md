# Symptom Sensei AI - Backend API

A comprehensive Python backend for the Symptom Sensei AI medical diagnosis system, built with FastAPI and Supabase.

## Features

- **AI-Powered Diagnosis**: Integration with OpenAI and Anthropic Claude for medical analysis
- **User Management**: Complete user profiles with medical history
- **Diagnosis Tracking**: Persistent storage of all diagnosis sessions
- **Feedback System**: User feedback collection and analytics
- **Medical Records**: Personal medical history and appointment management
- **Security**: JWT authentication with Row Level Security (RLS)
- **Multimodal Input**: Support for text, voice, and image analysis

## Tech Stack

- **FastAPI**: Modern, fast web framework for building APIs
- **Supabase**: Backend-as-a-Service with PostgreSQL
- **Pydantic**: Data validation and settings management
- **OpenAI/Anthropic**: AI services for medical analysis
- **PostgreSQL**: Database with advanced features

## Quick Start

### 1. Prerequisites

- Python 3.8+
- Supabase account
- OpenAI or Anthropic API key

### 2. Installation

```bash
# Clone the repository
git clone <repository-url>
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Configuration

```bash
# Copy environment file
cp env.example .env

# Edit .env with your configuration
nano .env
```

Required environment variables:
```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
OPENAI_API_KEY=your_openai_api_key
ANTHROPIC_API_KEY=your_anthropic_api_key
```

### 4. Database Setup

```sql
-- Run the schema.sql file in your Supabase SQL editor
-- This creates all necessary tables, indexes, and RLS policies
```

### 5. Run the Server

```bash
# Development
uvicorn main:app --reload --host 0.0.0.0 --port 8000

# Production
uvicorn main:app --host 0.0.0.0 --port 8000
```

## API Endpoints

### Authentication
- All endpoints require JWT authentication via Supabase

### Core Endpoints

#### Diagnosis
- `POST /diagnosis` - Create AI diagnosis
- `GET /user/history` - Get diagnosis history
- `POST /feedback` - Submit feedback

#### User Management
- `GET /user/profile` - Get user profile
- `PUT /user/profile` - Update user profile
- `POST /medical-history` - Add medical history
- `POST /appointments` - Create appointment

#### Analytics
- `GET /analytics/feedback` - Get feedback analytics

## Database Schema

### Core Tables

1. **users** - Extended user profiles
2. **diagnosis_sessions** - Diagnosis session records
3. **diagnosis_results** - AI diagnosis results
4. **diagnosis_feedback** - User feedback
5. **medical_history** - Personal medical records
6. **appointments** - Medical appointments

### Library Tables

7. **symptoms_library** - Common symptoms database
8. **conditions_library** - Medical conditions database

## AI Integration

### Supported AI Providers

1. **Anthropic Claude** (Recommended)
   - Better medical reasoning
   - Multimodal support
   - More accurate diagnoses

2. **OpenAI GPT-4**
   - Vision capabilities
   - Good for general analysis
   - Fast response times

### AI Features

- **Symptom Analysis**: Text-based symptom evaluation
- **Image Analysis**: Visual symptom assessment
- **Differential Diagnosis**: Multiple condition evaluation
- **Risk Assessment**: Triage timing recommendations
- **Treatment Suggestions**: Home remedies and medications

## Security

### Authentication
- JWT tokens via Supabase Auth
- Automatic token validation
- User session management

### Data Protection
- Row Level Security (RLS) policies
- User data isolation
- Encrypted data transmission
- HIPAA-compliant architecture

### API Security
- CORS configuration
- Rate limiting
- Input validation
- Error handling

## Development

### Project Structure
```
backend/
├── main.py              # FastAPI application
├── ai_service.py        # AI integration service
├── config.py            # Configuration settings
├── requirements.txt     # Python dependencies
├── database/
│   └── schema.sql      # Database schema
├── tests/              # Test files
└── README.md           # This file
```

### Testing
```bash
# Run tests
pytest tests/

# Run with coverage
pytest --cov=backend tests/
```

### Code Quality
```bash
# Format code
black .

# Lint code
flake8 .

# Type checking
mypy .
```

## Deployment

### Docker Deployment
```dockerfile
FROM python:3.9-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### Environment Variables
- Set all required environment variables
- Configure CORS for your domain
- Set up SSL certificates
- Configure rate limiting

### Monitoring
- Health check endpoint: `/health`
- Logging configuration
- Error tracking
- Performance monitoring

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions:
- Create an issue on GitHub
- Contact the development team
- Check the documentation

## Roadmap

- [ ] Advanced AI model fine-tuning
- [ ] Real-time diagnosis updates
- [ ] Integration with EHR systems
- [ ] Mobile app support
- [ ] Multi-language support
- [ ] Advanced analytics dashboard
