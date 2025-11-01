Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Missing Supabase credentials');
    }

    // Generate unique session ID
    const sessionId = `session-${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;

    // Create album
    const albumResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/albums`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          'Content-Type': 'application/json',
          'apikey': SUPABASE_SERVICE_ROLE_KEY,
          'Prefer': 'return=representation',
        },
        body: JSON.stringify({
          session_id: sessionId,
        }),
      }
    );

    if (!albumResponse.ok) {
      const errorText = await albumResponse.text();
      throw new Error(`Album creation failed: ${errorText}`);
    }

    const albumData = await albumResponse.json();

    return new Response(
      JSON.stringify({
        data: {
          albumId: albumData[0].id,
          sessionId: sessionId,
          createdAt: albumData[0].created_at,
        },
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Album creation error:', error);
    return new Response(
      JSON.stringify({
        error: {
          code: 'ALBUM_CREATE_ERROR',
          message: error.message || 'Album creation failed',
        },
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
