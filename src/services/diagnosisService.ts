import { supabase } from "@/integrations/supabase/client";

export interface DiagnosisData {
  symptoms: string;
  image_url?: string;
  image_analysis?: string;
  diagnoses: any[];
  reasoning: string;
  precautions: string[];
  home_remedies: string[];
  medications: string[];
  triage_timing: string;
  confidence_score: number;
}

export interface FeedbackData {
  session_id: string;
  helpful: boolean;
  feedback_text?: string;
  rating?: number;
}

export interface UserHistory {
  diagnosis_sessions: any[];
  medical_history: any[];
  appointments: any[];
}

class DiagnosisService {
  /**
   * Get AI diagnosis for symptoms
   */
  async getDiagnosis(symptoms: string, imageBase64?: string): Promise<any> {
    try {
      const { data, error } = await supabase.functions.invoke("diagnose-symptoms", {
        body: { 
          symptoms,
          image: imageBase64 
        },
      });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Diagnosis error:", error);
      throw error;
    }
  }

  /**
   * Save diagnosis results to database
   */
  async saveDiagnosis(diagnosisData: DiagnosisData): Promise<{ session_id: string; result_id: string }> {
    try {
      const { data, error } = await supabase.functions.invoke("save-diagnosis", {
        body: diagnosisData,
      });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Save diagnosis error:", error);
      throw error;
    }
  }

  /**
   * Save user feedback for a diagnosis
   */
  async saveFeedback(feedbackData: FeedbackData): Promise<{ feedback_id: string }> {
    try {
      const { data, error } = await supabase.functions.invoke("save-feedback", {
        body: feedbackData,
      });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Save feedback error:", error);
      throw error;
    }
  }

  /**
   * Get user's diagnosis history and medical records
   */
  async getUserHistory(limit: number = 10, offset: number = 0): Promise<UserHistory> {
    try {
      const { data, error } = await supabase.functions.invoke("get-user-history", {
        body: { limit, offset },
      });

      if (error) throw error;
      return data.data;
    } catch (error) {
      console.error("Get user history error:", error);
      throw error;
    }
  }

  /**
   * Get current user profile
   */
  async getCurrentUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      return user;
    } catch (error) {
      console.error("Get current user error:", error);
      throw error;
    }
  }

  /**
   * Update user profile
   */
  async updateUserProfile(updates: Partial<any>) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("No authenticated user");

      const { data, error } = await supabase
        .from('users')
        .update(updates)
        .eq('id', user.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Update user profile error:", error);
      throw error;
    }
  }

  /**
   * Add medical history entry
   */
  async addMedicalHistory(entry: {
    condition_name: string;
    diagnosis_date?: string;
    status?: string;
    notes?: string;
  }) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("No authenticated user");

      const { data, error } = await supabase
        .from('medical_history')
        .insert({
          user_id: user.id,
          ...entry
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Add medical history error:", error);
      throw error;
    }
  }

  /**
   * Create appointment
   */
  async createAppointment(appointment: {
    appointment_date: string;
    doctor_name?: string;
    specialty?: string;
    location?: string;
    notes?: string;
    session_id?: string;
  }) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("No authenticated user");

      const { data, error } = await supabase
        .from('appointments')
        .insert({
          user_id: user.id,
          ...appointment
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Create appointment error:", error);
      throw error;
    }
  }

  /**
   * Sign out user
   */
  async signOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      console.error("Sign out error:", error);
      throw error;
    }
  }
}

export const diagnosisService = new DiagnosisService();
