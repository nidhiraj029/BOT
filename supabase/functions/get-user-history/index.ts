import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    // Get the authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    // Verify the JWT token
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(token);
    
    if (authError || !user) {
      throw new Error('Invalid token');
    }

    const url = new URL(req.url);
    const limit = parseInt(url.searchParams.get('limit') || '10');
    const offset = parseInt(url.searchParams.get('offset') || '0');

    // Get user's diagnosis history with results
    const { data: sessions, error: sessionsError } = await supabaseClient
      .from('diagnosis_sessions')
      .select(`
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
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (sessionsError) {
      throw new Error(`Failed to fetch diagnosis history: ${sessionsError.message}`);
    }

    // Get user's medical history
    const { data: medicalHistory, error: medicalError } = await supabaseClient
      .from('medical_history')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (medicalError) {
      throw new Error(`Failed to fetch medical history: ${medicalError.message}`);
    }

    // Get upcoming appointments
    const { data: appointments, error: appointmentsError } = await supabaseClient
      .from('appointments')
      .select('*')
      .eq('user_id', user.id)
      .gte('appointment_date', new Date().toISOString())
      .order('appointment_date', { ascending: true });

    if (appointmentsError) {
      throw new Error(`Failed to fetch appointments: ${appointmentsError.message}`);
    }

    return new Response(
      JSON.stringify({ 
        success: true,
        data: {
          diagnosis_sessions: sessions,
          medical_history: medicalHistory,
          appointments: appointments
        }
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );

  } catch (error) {
    console.error('Get user history error:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        details: 'Failed to fetch user history'
      }),
      {
        status: 500,
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        },
      }
    );
  }
});
