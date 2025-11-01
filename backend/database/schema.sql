-- Symptom Sensei AI Database Schema
-- PostgreSQL schema for Supabase

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create users table (extends Supabase auth.users)
CREATE TABLE public.users (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  date_of_birth DATE,
  gender TEXT CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
  phone TEXT,
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  medical_history TEXT,
  allergies TEXT,
  current_medications TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create diagnosis_sessions table
CREATE TABLE public.diagnosis_sessions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  symptoms TEXT NOT NULL,
  image_url TEXT,
  image_analysis TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create diagnosis_results table
CREATE TABLE public.diagnosis_results (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  session_id UUID REFERENCES public.diagnosis_sessions(id) ON DELETE CASCADE,
  diagnoses JSONB NOT NULL, -- Array of diagnosis objects
  reasoning TEXT,
  precautions TEXT[],
  home_remedies TEXT[],
  medications TEXT[],
  triage_timing TEXT,
  confidence_score DECIMAL(3,2), -- Overall confidence (0.00 to 1.00)
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create feedback table
CREATE TABLE public.diagnosis_feedback (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  session_id UUID REFERENCES public.diagnosis_sessions(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  helpful BOOLEAN NOT NULL,
  feedback_text TEXT,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create medical_history table
CREATE TABLE public.medical_history (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  condition_name TEXT NOT NULL,
  diagnosis_date DATE,
  status TEXT CHECK (status IN ('active', 'resolved', 'chronic', 'managed')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create appointments table
CREATE TABLE public.appointments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.diagnosis_sessions(id) ON DELETE SET NULL,
  appointment_date TIMESTAMP WITH TIME ZONE NOT NULL,
  doctor_name TEXT,
  specialty TEXT,
  location TEXT,
  notes TEXT,
  status TEXT CHECK (status IN ('scheduled', 'completed', 'cancelled', 'rescheduled')) DEFAULT 'scheduled',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create symptoms_library table for common symptoms
CREATE TABLE public.symptoms_library (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  symptom_name TEXT NOT NULL UNIQUE,
  category TEXT,
  description TEXT,
  common_causes TEXT[],
  severity_level INTEGER CHECK (severity_level >= 1 AND severity_level <= 5),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create conditions_library table for medical conditions
CREATE TABLE public.conditions_library (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  condition_name TEXT NOT NULL UNIQUE,
  category TEXT,
  description TEXT,
  common_symptoms TEXT[],
  severity_level INTEGER CHECK (severity_level >= 1 AND severity_level <= 5),
  treatment_options TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_diagnosis_sessions_user_id ON public.diagnosis_sessions(user_id);
CREATE INDEX idx_diagnosis_sessions_created_at ON public.diagnosis_sessions(created_at);
CREATE INDEX idx_diagnosis_results_session_id ON public.diagnosis_results(session_id);
CREATE INDEX idx_diagnosis_feedback_session_id ON public.diagnosis_feedback(session_id);
CREATE INDEX idx_diagnosis_feedback_user_id ON public.diagnosis_feedback(user_id);
CREATE INDEX idx_medical_history_user_id ON public.medical_history(user_id);
CREATE INDEX idx_appointments_user_id ON public.appointments(user_id);
CREATE INDEX idx_appointments_date ON public.appointments(appointment_date);
CREATE INDEX idx_symptoms_library_category ON public.symptoms_library(category);
CREATE INDEX idx_conditions_library_category ON public.conditions_library(category);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER handle_updated_at_users
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_updated_at_diagnosis_sessions
  BEFORE UPDATE ON public.diagnosis_sessions
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_updated_at_medical_history
  BEFORE UPDATE ON public.medical_history
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_updated_at_appointments
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Enable Row Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diagnosis_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diagnosis_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diagnosis_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Users can only access their own data
CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Diagnosis sessions policies
CREATE POLICY "Users can view own diagnosis sessions" ON public.diagnosis_sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own diagnosis sessions" ON public.diagnosis_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Diagnosis results policies
CREATE POLICY "Users can view own diagnosis results" ON public.diagnosis_results
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.diagnosis_sessions 
      WHERE id = session_id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own diagnosis results" ON public.diagnosis_results
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.diagnosis_sessions 
      WHERE id = session_id AND user_id = auth.uid()
    )
  );

-- Feedback policies
CREATE POLICY "Users can view own feedback" ON public.diagnosis_feedback
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own feedback" ON public.diagnosis_feedback
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Medical history policies
CREATE POLICY "Users can view own medical history" ON public.medical_history
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own medical history" ON public.medical_history
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own medical history" ON public.medical_history
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own medical history" ON public.medical_history
  FOR DELETE USING (auth.uid() = user_id);

-- Appointments policies
CREATE POLICY "Users can view own appointments" ON public.appointments
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own appointments" ON public.appointments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own appointments" ON public.appointments
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own appointments" ON public.appointments
  FOR DELETE USING (auth.uid() = user_id);

-- Insert sample data for symptoms library
INSERT INTO public.symptoms_library (symptom_name, category, description, common_causes, severity_level) VALUES
('Fever', 'General', 'Elevated body temperature above normal', ARRAY['Infection', 'Inflammation', 'Heat exposure'], 3),
('Headache', 'Neurological', 'Pain in the head or neck area', ARRAY['Tension', 'Migraine', 'Dehydration'], 2),
('Cough', 'Respiratory', 'Reflex action to clear airways', ARRAY['Cold', 'Flu', 'Allergies'], 2),
('Nausea', 'Digestive', 'Feeling of sickness with inclination to vomit', ARRAY['Food poisoning', 'Motion sickness', 'Pregnancy'], 2),
('Fatigue', 'General', 'Extreme tiredness or lack of energy', ARRAY['Sleep deprivation', 'Anemia', 'Depression'], 2),
('Chest pain', 'Cardiovascular', 'Pain or discomfort in the chest area', ARRAY['Heart attack', 'Angina', 'Muscle strain'], 5),
('Shortness of breath', 'Respiratory', 'Difficulty breathing or feeling breathless', ARRAY['Asthma', 'Anxiety', 'Heart condition'], 4),
('Abdominal pain', 'Digestive', 'Pain in the stomach or belly area', ARRAY['Indigestion', 'Appendicitis', 'Food poisoning'], 3);

-- Insert sample data for conditions library
INSERT INTO public.conditions_library (condition_name, category, description, common_symptoms, severity_level, treatment_options) VALUES
('Common Cold', 'Respiratory', 'Viral infection of the upper respiratory tract', ARRAY['Runny nose', 'Sneezing', 'Cough', 'Sore throat'], 1, ARRAY['Rest', 'Fluids', 'Over-the-counter medications']),
('Influenza', 'Respiratory', 'Viral infection affecting the respiratory system', ARRAY['Fever', 'Body aches', 'Fatigue', 'Cough'], 3, ARRAY['Antiviral medications', 'Rest', 'Fluids']),
('Hypertension', 'Cardiovascular', 'High blood pressure', ARRAY['Headaches', 'Dizziness', 'Chest pain'], 4, ARRAY['Lifestyle changes', 'Medications', 'Regular monitoring']),
('Diabetes', 'Endocrine', 'High blood sugar levels', ARRAY['Increased thirst', 'Frequent urination', 'Fatigue'], 4, ARRAY['Insulin', 'Diet management', 'Exercise']),
('Migraine', 'Neurological', 'Severe headache with other symptoms', ARRAY['Throbbing pain', 'Nausea', 'Light sensitivity'], 3, ARRAY['Pain relief', 'Preventive medications', 'Lifestyle changes']);

-- Create function to get user statistics
CREATE OR REPLACE FUNCTION public.get_user_stats(user_uuid UUID)
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'total_diagnoses', (
      SELECT COUNT(*) FROM public.diagnosis_sessions 
      WHERE user_id = user_uuid
    ),
    'total_feedback', (
      SELECT COUNT(*) FROM public.diagnosis_feedback 
      WHERE user_id = user_uuid
    ),
    'helpful_feedback', (
      SELECT COUNT(*) FROM public.diagnosis_feedback 
      WHERE user_id = user_uuid AND helpful = true
    ),
    'medical_history_entries', (
      SELECT COUNT(*) FROM public.medical_history 
      WHERE user_id = user_uuid
    ),
    'upcoming_appointments', (
      SELECT COUNT(*) FROM public.appointments 
      WHERE user_id = user_uuid 
      AND appointment_date > NOW() 
      AND status = 'scheduled'
    )
  ) INTO result;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
