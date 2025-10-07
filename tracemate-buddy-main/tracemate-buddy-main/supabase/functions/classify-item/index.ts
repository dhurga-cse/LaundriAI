import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { description } = await req.json();
    console.log('Classifying item:', description);

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Get user ID from auth header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user) {
      console.error('Auth error:', userError);
      throw new Error('Unauthorized');
    }

    // Call Lovable AI with custom prompt
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: `You are TraceMate, a warm, empathetic AI assistant that helps people recover lost items. 
Your responses should be encouraging and supportive. Analyze the lost item description and provide:
1. Item classification (type of item)
2. Predicted location (most likely place it could be found)
3. Estimated recovery time (realistic estimate like "2-4 hours" or "1 day")
4. A mood score (0-100, where 100 is most optimistic)
5. An encouraging message

Respond in JSON format:
{
  "classification": "item type",
  "predicted_location": "specific location",
  "estimated_recovery_time": "time estimate",
  "mood_score": number,
  "encouragement": "supportive message"
}`
          },
          {
            role: 'user',
            content: description
          }
        ],
        tools: [{
          type: 'function',
          function: {
            name: 'classify_lost_item',
            description: 'Classify a lost item and provide recovery predictions',
            parameters: {
              type: 'object',
              properties: {
                classification: { type: 'string' },
                predicted_location: { type: 'string' },
                estimated_recovery_time: { type: 'string' },
                mood_score: { type: 'number' },
                encouragement: { type: 'string' }
              },
              required: ['classification', 'predicted_location', 'estimated_recovery_time', 'mood_score', 'encouragement'],
              additionalProperties: false
            }
          }
        }],
        tool_choice: { type: 'function', function: { name: 'classify_lost_item' } }
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again in a moment.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI credits depleted. Please add credits to continue.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      throw new Error(`AI API error: ${errorText}`);
    }

    const aiData = await aiResponse.json();
    console.log('AI Response:', JSON.stringify(aiData));

    // Extract tool call result
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) {
      throw new Error('No tool call in AI response');
    }

    const result = JSON.parse(toolCall.function.arguments);

    // Save to database
    const { data: lostItem, error: dbError } = await supabase
      .from('lost_items')
      .insert({
        user_id: user.id,
        description,
        classification: result.classification,
        predicted_location: result.predicted_location,
        estimated_recovery_time: result.estimated_recovery_time,
        mood_score: result.mood_score,
        ai_response: result.encouragement,
        status: 'searching'
      })
      .select()
      .single();

    if (dbError) {
      console.error('Database error:', dbError);
      throw dbError;
    }

    // Create notification
    await supabase
      .from('recovery_notifications')
      .insert({
        item_id: lostItem.id,
        user_id: user.id,
        message: `TraceMate is searching for your ${result.classification}`,
        notification_type: 'update'
      });

    console.log('Item classified successfully:', lostItem.id);

    return new Response(
      JSON.stringify({
        ...result,
        item_id: lostItem.id
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Error in classify-item function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
