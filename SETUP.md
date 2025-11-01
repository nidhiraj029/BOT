# Backend Setup Instructions

## Prerequisites

1. **Supabase Account**: Create a free account at [supabase.com](https://supabase.com)
2. **Node.js**: Version 18 or higher
3. **npm/yarn**: Package manager

## Database Setup

### 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Note down your project URL and anon key from the project settings

### 2. Run Database Migrations

```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Link your project (replace with your project reference)
supabase link --project-ref YOUR_PROJECT_REF

# Run migrations
supabase db push
```

### 3. Deploy Edge Functions

```bash
# Deploy all functions
supabase functions deploy

# Or deploy individual functions
supabase functions deploy diagnose-symptoms
supabase functions deploy save-diagnosis
supabase functions deploy save-feedback
supabase functions deploy get-user-history
```

## Environment Variables

Create a `.env.local` file in your project root:

```env
# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key

# Lovable AI Configuration (for diagnosis function)
LOVABLE_API_KEY=your_lovable_api_key
```

## Database Schema

The backend includes the following tables:

- **users**: Extended user profiles with medical information
- **diagnosis_sessions**: Records of each diagnosis session
- **diagnosis_results**: AI diagnosis results and recommendations
- **diagnosis_feedback**: User feedback on diagnoses
- **medical_history**: User's medical history
- **appointments**: Scheduled medical appointments

## Edge Functions

### 1. diagnose-symptoms
- **Purpose**: Get AI diagnosis for symptoms
- **Input**: `{ symptoms: string, image?: string }`
- **Output**: Diagnosis results with reasoning and recommendations

### 2. save-diagnosis
- **Purpose**: Save diagnosis results to database
- **Input**: Complete diagnosis data
- **Output**: Session and result IDs

### 3. save-feedback
- **Purpose**: Save user feedback for diagnoses
- **Input**: `{ session_id: string, helpful: boolean, feedback_text?: string, rating?: number }`
- **Output**: Feedback ID

### 4. get-user-history
- **Purpose**: Retrieve user's medical history
- **Input**: `{ limit?: number, offset?: number }`
- **Output**: User's diagnosis sessions, medical history, and appointments

## Authentication

The backend uses Supabase Auth with Row Level Security (RLS) policies:

- Users can only access their own data
- All database operations require authentication
- JWT tokens are verified for all protected endpoints

## Features

### User Management
- User registration with medical profile
- Profile updates
- Secure authentication

### Diagnosis System
- AI-powered symptom analysis
- Multimodal input (text, voice, images)
- Persistent diagnosis history
- User feedback collection

### Medical Records
- Personal medical history tracking
- Appointment scheduling
- Secure data storage

## Development

### Local Development

```bash
# Start Supabase locally
supabase start

# Run the application
npm run dev
```

### Testing

```bash
# Test database connection
npm run test:db

# Test edge functions
npm run test:functions
```

## Security

- All API endpoints use JWT authentication
- Row Level Security (RLS) enabled on all tables
- Data encryption at rest and in transit
- User data isolation

## Monitoring

- Supabase Dashboard for database monitoring
- Edge function logs in Supabase dashboard
- Real-time metrics and analytics

## Troubleshooting

### Common Issues

1. **Authentication Errors**: Check JWT token validity
2. **Database Connection**: Verify Supabase URL and keys
3. **Function Deployment**: Ensure all dependencies are installed
4. **RLS Policies**: Check user permissions and policies

### Support

- Supabase Documentation: [docs.supabase.com](https://docs.supabase.com)
- Community Forum: [github.com/supabase/supabase/discussions](https://github.com/supabase/supabase/discussions)
