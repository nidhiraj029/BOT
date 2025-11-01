import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SaveFeedbackRequest {
  session_id: string;
  helpful: boolean;
  feedback_text?: string;
  rating?: number;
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

    const body: SaveFeedbackRequest = await req.json();
    
    if (!body.session_id || body.helpful === undefined) {
      throw new Error('Missing required fields: session_id and helpful');
    }

    // Verify the session belongs to the user
    const { data: session, error: sessionError } = await supabaseClient
      .from('diagnosis_sessions')
      .select('id, user_id')
      .eq('id', body.session_id)
      .eq('user_id', user.id)
      .single();

    if (sessionError || !session) {
      throw new Error('Session not found or access denied');
    }

    // Save feedback
    const { data: feedback, error: feedbackError } = await supabaseClient
      .from('diagnosis_feedback')
      .insert({
        session_id: body.session_id,
        user_id: user.id,
        helpful: body.helpful,
        feedback_text: body.feedback_text,
        rating: body.rating
      })
      .select()
      .single();

    if (feedbackError) {
      throw new Error(`Failed to save feedback: ${feedbackError.message}`);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        feedback_id: feedback.id 
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );

  } catch (error) {
    console.error('Save feedback error:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        details: 'Failed to save feedback'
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
