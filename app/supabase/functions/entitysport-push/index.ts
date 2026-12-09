// Supabase Edge Function: EntitySport PUSH Webhook Receiver
// Configure your EntitySport Push API URL to:
//   https://<project-ref>.supabase.co/functions/v1/entitysport-push
// Accepts incoming HTTP POST payloads (ball events, scorecard, live odds) and broadcasts
// them in real time to connected clients on Supabase Realtime channel `entitysport_push_<match_id>`.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-entitysport-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ ok: false, error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const pushSecret = Deno.env.get('ENTITYSPORT_PUSH_SECRET');
    if (pushSecret) {
      const provided =
        req.headers.get('x-entitysport-secret') ||
        new URL(req.url).searchParams.get('secret') ||
        '';
      if (provided !== pushSecret) {
        return new Response(JSON.stringify({ ok: false, error: 'Unauthorized push secret' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    const body = await req.json();
    const payload = body?.response || body?.data || body;
    const matchId = payload?.match_id || payload?.mid || payload?.match_info?.match_id;

    if (!matchId) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing match_id in push payload' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const channel = supabase.channel(`entitysport_push_${matchId}`);
    await channel.send({
      type: 'broadcast',
      event: 'match_update',
      payload,
    });
    await supabase.removeChannel(channel);

    return new Response(JSON.stringify({ ok: true, match_id: matchId }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'Push handler error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
