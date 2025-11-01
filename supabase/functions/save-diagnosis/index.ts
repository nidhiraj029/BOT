import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SaveDiagnosisRequest {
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

    const body: SaveDiagnosisRequest = await req.json();
    
    if (!body.symptoms || !body.diagnoses) {
      throw new Error('Missing required fields: symptoms and diagnoses');
    }

    // Create diagnosis session
    const { data: session, error: sessionError } = await supabaseClient
      .from('diagnosis_sessions')
      .insert({
        user_id: user.id,
        symptoms: body.symptoms,
        image_url: body.image_url,
        image_analysis: body.image_analysis
      })
      .select()
      .single();

    if (sessionError) {
      throw new Error(`Failed to create session: ${sessionError.message}`);
    }

    // Create diagnosis results
    const { data: result, error: resultError } = await supabaseClient
      .from('diagnosis_results')
      .insert({
        session_id: session.id,
        diagnoses: body.diagnoses,
        reasoning: body.reasoning,
        precautions: body.precautions,
        home_remedies: body.home_remedies,
        medications: body.medications,
        triage_timing: body.triage_timing,
        confidence_score: body.confidence_score
      })
      .select()
      .single();

    if (resultError) {
      throw new Error(`Failed to save diagnosis results: ${resultError.message}`);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        session_id: session.id,
        result_id: result.id 
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );

  } catch (error) {
    console.error('Save diagnosis error:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        details: 'Failed to save diagnosis'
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
