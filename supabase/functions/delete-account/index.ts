import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: Record<string, unknown>, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  const accessToken = request.headers.get('Authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) {
    return jsonResponse({ error: 'Sign in again before deleting your account.' }, 401);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const publicApiKey = Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  const adminApiKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_SECRET_KEY');
  if (!supabaseUrl || !publicApiKey || !adminApiKey) {
    console.error('The delete-account function is missing Supabase server credentials.');
    return jsonResponse({ error: 'Account deletion is not configured. Contact Chill Zone support.' }, 500);
  }

  const authClient = createClient(supabaseUrl, publicApiKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const adminClient = createClient(supabaseUrl, adminApiKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const { data: claimsData, error: claimsError } = await authClient.auth.getClaims(accessToken);
  const userId = claimsData?.claims?.sub;
  const authTime = Number(claimsData?.claims?.auth_time);
  const now = Math.floor(Date.now() / 1000);

  if (claimsError || typeof userId !== 'string') {
    return jsonResponse({ error: 'Your sign-in could not be verified. Sign in again and retry.' }, 401);
  }

  if (!Number.isFinite(authTime) || authTime > now + 30 || now - authTime > 300) {
    return jsonResponse({ error: 'For your security, confirm your password again before deleting your account.' }, 403);
  }

  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle();

  if (profileError) {
    console.error('Unable to check the account role before deletion:', profileError.message);
    return jsonResponse({ error: 'We could not verify this account. Please try again later.' }, 500);
  }

  if (profile?.role !== 'customer') {
    return jsonResponse({ error: 'Only customer accounts can be deleted from customer settings.' }, 403);
  }

  const { error: deletionError } = await adminClient.auth.admin.deleteUser(userId, false);
  if (deletionError) {
    console.error('Supabase Auth rejected customer deletion:', deletionError.message);
    return jsonResponse({ error: 'The account could not be deleted. Please contact Chill Zone support.' }, 500);
  }

  return jsonResponse({ deleted: true }, 200);
});
