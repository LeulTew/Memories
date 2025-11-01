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

    const { images, albumId, sessionId } = await req.json();

    if (!images || !Array.isArray(images) || images.length < 10) {
      throw new Error('Minimum 10 images required');
    }

    if (!albumId || !sessionId) {
      throw new Error('Album ID and session ID required');
    }

    const uploadResults = [];

    // Process each image
    for (let i = 0; i < images.length; i++) {
      const image = images[i];
      const { base64Data, filename } = image;

      // Remove base64 prefix if present
      const base64String = base64Data.replace(/^data:image\/\w+;base64,/, '');
      
      // Convert base64 to binary
      const binaryString = atob(base64String);
      const bytes = new Uint8Array(binaryString.length);
      for (let j = 0; j < binaryString.length; j++) {
        bytes[j] = binaryString.charCodeAt(j);
      }

      // Generate unique filename
      const timestamp = Date.now();
      const sanitizedFilename = filename.replace(/[^a-zA-Z0-9.-]/g, '_');
      const storagePath = `${sessionId}/${timestamp}-${i}-${sanitizedFilename}`;

      // Upload to Supabase Storage
      const uploadResponse = await fetch(
        `${SUPABASE_URL}/storage/v1/object/photobook-images/${storagePath}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
            'Content-Type': 'image/jpeg',
          },
          body: bytes,
        }
      );

      if (!uploadResponse.ok) {
        const errorText = await uploadResponse.text();
        throw new Error(`Upload failed for ${filename}: ${errorText}`);
      }

      const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/photobook-images/${storagePath}`;

      // Insert image metadata
      const insertResponse = await fetch(
        `${SUPABASE_URL}/rest/v1/images`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
            'Content-Type': 'application/json',
            'apikey': SUPABASE_SERVICE_ROLE_KEY,
            'Prefer': 'return=representation',
          },
          body: JSON.stringify({
            album_id: albumId,
            storage_path: storagePath,
            original_filename: filename,
            page_order: i,
          }),
        }
      );

      if (!insertResponse.ok) {
        const errorText = await insertResponse.text();
        throw new Error(`Database insert failed: ${errorText}`);
      }

      const insertedData = await insertResponse.json();

      uploadResults.push({
        id: insertedData[0].id,
        url: publicUrl,
        storagePath: storagePath,
        pageOrder: i,
        filename: filename,
      });
    }

    return new Response(
      JSON.stringify({
        data: {
          success: true,
          images: uploadResults,
          totalUploaded: uploadResults.length,
        },
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Upload error:', error);
    return new Response(
      JSON.stringify({
        error: {
          code: 'UPLOAD_ERROR',
          message: error.message || 'Image upload failed',
        },
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
