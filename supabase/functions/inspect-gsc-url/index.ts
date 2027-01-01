import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { requireAdmin, HttpError } from '../_shared/corpus-auth.ts';
import { gscHeaders, resolveGscProperty } from '../_shared/gsc-connection.ts';

const GATEWAY = 'https://connector-gateway.lovable.dev/google_search_console';
const GSC_API_URL = `${GATEWAY}/v1/urlInspection/index:inspect`;
const DEFAULT_SITE = 'https://www.thebulletinbriefs.in/';

// Auth now goes through the Lovable connector gateway (the old gsc_config OAuth
// tokens were never populated, which made this function a silent no-op).
async function gatewayHeaders() {
  return await gscHeaders();
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    await requireAdmin(req);
    const { url, triggerBatch } = await req.json();
    
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const headers = await gatewayHeaders();
    if (!headers) {
      console.log('GSC connector not linked. Skipping external verification.');
      return new Response(JSON.stringify({
        success: true,
        message: 'GSC connector not configured',
        inspected: 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: gscConfig } = await supabaseClient
      .from('gsc_config')
      .select('site_url')
      .eq('is_active', true)
      .maybeSingle();
    const siteUrl = await resolveGscProperty(DEFAULT_SITE, gscConfig?.site_url);

    let urlsToInspect: any[] = [];

    if (triggerBatch) {
      // Fetch URLs that passed internal verification but haven't been GSC verified
      const { data: verifications, error: fetchError } = await supabaseClient
        .from('seo_autofix_verification')
        .select('url, id, issue_type')
        .eq('internal_status', 'passed')
        .in('gsc_status', ['pending', 'not_indexed'])
        .lt('retry_count', 3)
        .order('fix_applied_at', { ascending: true })
        .limit(20);

      if (fetchError) throw fetchError;
      urlsToInspect = verifications || [];
    } else if (url) {
      urlsToInspect = [{ url, id: null, issue_type: 'manual' }];
    }

    if (urlsToInspect.length === 0) {
      return new Response(JSON.stringify({ 
        success: true,
        message: 'No URLs to inspect',
        inspected: 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`Inspecting ${urlsToInspect.length} URLs with GSC API...`);
    let indexedCount = 0;
    let notIndexedCount = 0;

    for (const item of urlsToInspect) {
      try {
        // Call GSC URL Inspection API
        const inspectionResponse = await fetch(GSC_API_URL, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            inspectionUrl: item.url,
            siteUrl,
          })
        });

        if (!inspectionResponse.ok) {
          const errorText = await inspectionResponse.text();
          console.error(`GSC API error for ${item.url}:`, errorText);
          if ([401, 403, 429].includes(inspectionResponse.status)) {
            return new Response(JSON.stringify({ error: `GSC ${inspectionResponse.status}: ${errorText}` }), {
              status: inspectionResponse.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
          }
          
          // Update retry count
          if (item.id) {
            await supabaseClient
              .from('seo_autofix_verification')
              .update({ 
                retry_count: supabaseClient.rpc('increment', { x: 1 }),
                last_error: `GSC API error: ${inspectionResponse.status}`
              })
              .eq('id', item.id);
          }
          continue;
        }

        const result = await inspectionResponse.json();
        const indexStatus = result.inspectionResult?.indexStatusResult;

        let gscStatus = 'not_indexed';
        let recheckNotes = 'GSC inspection completed';

        if (indexStatus) {
          const verdict = indexStatus.verdict;
          const coverageState = indexStatus.coverageState;

          if (verdict === 'PASS' || coverageState === 'Submitted and indexed') {
            gscStatus = 'indexed';
            indexedCount++;
            recheckNotes = `GSC Verdict: ${verdict}. Coverage: ${coverageState}`;
          } else {
            notIndexedCount++;
            recheckNotes = `GSC Verdict: ${verdict || 'N/A'}. Coverage: ${coverageState || 'N/A'}`;
          }
        }

        // Update verification record
        if (item.id) {
          await supabaseClient
            .from('seo_autofix_verification')
            .update({
              gsc_status: gscStatus,
              recheck_notes: recheckNotes,
              rechecked_at: new Date().toISOString(),
              retry_count: supabaseClient.rpc('increment', { x: 1 })
            })
            .eq('id', item.id);
        }

      } catch (error) {
        console.error(`Failed to inspect ${item.url}:`, error);
        
        if (item.id) {
          await supabaseClient
            .from('seo_autofix_verification')
            .update({ 
              last_error: error instanceof Error ? error.message : 'Unknown error',
              retry_count: supabaseClient.rpc('increment', { x: 1 })
            })
            .eq('id', item.id);
        }
      }

      // Rate limiting: wait 1 second between requests
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log(`GSC inspection complete. Indexed: ${indexedCount}, Not indexed: ${notIndexedCount}`);

    return new Response(JSON.stringify({
      success: true,
      inspected: urlsToInspect.length,
      indexed: indexedCount,
      not_indexed: notIndexedCount
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('GSC inspection error:', error);
    return new Response(JSON.stringify({ 
      error: 'Failed to inspect URLs with GSC',
      details: error instanceof Error ? error.message : 'Unknown error'
    }), {
      status: error instanceof HttpError ? error.status : 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

