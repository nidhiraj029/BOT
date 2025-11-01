import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { symptoms, image } = await req.json();
    
    if (!symptoms && !image) {
      throw new Error('Either symptoms or image must be provided');
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Build the messages array
    const messages: any[] = [
      {
        role: 'system',
        content: `You are Symptom Sensei AI, an advanced medical AI assistant. Analyze symptoms and/or images to provide:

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
- Use clear, patient-friendly language`
      }
    ];

    // Add user message with text and/or image
    const userContent: any[] = [];
    
    if (symptoms) {
      userContent.push({
        type: 'text',
        text: `Patient symptoms: ${symptoms}`
      });
    }

    if (image) {
      userContent.push({
        type: 'image_url',
        image_url: {
          url: image
        }
      });
    }

    messages.push({
      role: 'user',
      content: userContent
    });

    console.log('Sending request to Lovable AI...');

    // Call Lovable AI with multimodal support
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash', // Supports multimodal
        messages: messages,
        response_format: { type: 'json_object' }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI API error:', response.status, errorText);
      throw new Error(`AI API returned ${response.status}: ${errorText}`);
    }

    const aiResponse = await response.json();
    console.log('AI response received');

    const diagnosis = JSON.parse(aiResponse.choices[0].message.content);

    return new Response(
      JSON.stringify(diagnosis),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );

  } catch (error) {
    console.error('Diagnosis error:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        details: 'Failed to process diagnosis request'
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
