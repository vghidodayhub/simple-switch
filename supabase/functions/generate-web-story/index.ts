/**
 * Builds a Web Story from a published article at no cost: no AI call and no image generation.
 * Slides and pictures are taken from the article itself (see _shared/web_story_slides.ts).
 * Callers: admins from the site (signed in) and other backend functions (service key).
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';
import { z } from 'https://esm.sh/zod@3.23.8';
import { corsHeaders } from '../_shared/cors.ts';
import { createStoryFromArticle } from '../_shared/web_story_slides.ts';

const SITE_URL = 'https://www.thebulletinbriefs.in';
const Body = z.object({ articleId: z.string().uuid(), autoPublish: z.boolean().optional() });

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    if (!token) return json({ error: 'Sign in as an admin to create Web Stories.' }, 401);

    const supabase = createClient(supabaseUrl, serviceKey);
    let userId: string | null = null;
    if (token !== serviceKey) {
      const { data: { user } } = await supabase.auth.getUser(token);
      if (!user) return json({ error: 'Sign in as an admin to create Web Stories.' }, 401);
      const asUser = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY') ?? serviceKey, { global: { headers: { Authorization: `Bearer ${token}` } } });
      const { data: isAdmin } = await asUser.rpc('is_admin');
      if (isAdmin !== true) return json({ error: 'Only admins can create Web Stories.' }, 403);
      userId = user.id;
    }

    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: 'Choose a published article to turn into a Web Story.', fields: parsed.error.flatten().fieldErrors }, 400);
    const { articleId, autoPublish = false } = parsed.data;

    const result = await createStoryFromArticle(supabase, articleId, { siteUrl: SITE_URL, publish: autoPublish, userId });
    if (result.skipped) return json({ success: false, error: `No Web Story was made because ${result.skipped}.` });

    if (autoPublish) {
      const { error } = await supabase.functions.invoke('google-index-now', { body: { storyId: result.story.id, pageType: 'webstory', action: 'update' } });
      if (error) console.warn('story index request failed:', error.message);
    }
    return json({ success: true, story: result.story, message: autoPublish ? 'Web story published successfully' : 'Web story created as draft' });
  } catch (error: any) {
    console.error('generate-web-story failed:', error);
    return json({ error: String(error?.message ?? error) }, 500);
  }
});
