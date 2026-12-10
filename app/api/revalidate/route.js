/**
 * POST /api/revalidate — on-demand cache invalidation for feed caches.
 * Secured by CRON_SECRET (Authorization: Bearer <CRON_SECRET>).
 * Optional JSON body: { "tags": ["journal", ...] } subset of FEED_TAGS.
 * The journal tag also expires essay bodies and the homepage, archive, and essay routes.
 * Notion has no webhook here, so a normal publish still appears on the cache interval
 * and on a direct essay lookup. This endpoint is the manual flush.
 */

import { revalidatePath, revalidateTag } from 'next/cache';
import { env } from '@/lib/env';
import { assertCronAuthorized } from '@/lib/ops/cronAuth';

export const dynamic = 'force-dynamic';

const FEED_TAGS = [
  'unified-archive',
  'voices-feed',
  'voices-homepage-feed',
  'homepage-intel-feed',
  'homepage-briefing',
  'intel-live',
  'intel-sources',
  'newswire',
  'voices-more',
  'protest-music',
  'curated-videos',
  'journal',
  'notion-blocks',
  'bookclub',
];

const TAG_SET = new Set(FEED_TAGS);

export async function POST(req) {
  void env;

  const gate = assertCronAuthorized(req);
  if (!gate.ok) return gate.response;

  let body = {};
  try {
    const text = await req.text();
    if (text?.trim()) body = JSON.parse(text);
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const requested = Array.isArray(body.tags) ? body.tags : null;
  const tagsToRun =
    requested && requested.length > 0
      ? requested.filter((t) => typeof t === 'string' && TAG_SET.has(t))
      : FEED_TAGS;

  if (requested && requested.length > 0 && tagsToRun.length === 0) {
    return Response.json({ error: 'No valid tags in body' }, { status: 400 });
  }

  try {
    for (const tag of tagsToRun) {
      revalidateTag(tag);
    }

    const revalidatedPaths = [];
    if (tagsToRun.includes('journal')) {
      revalidateTag('notion-blocks');
      for (const path of ['/', '/journal']) {
        revalidatePath(path);
        revalidatedPaths.push(path);
      }
      revalidatePath('/journal/[slug]', 'page');
      revalidatedPaths.push('/journal/[slug]');
    }

    if (tagsToRun.includes('curated-videos')) {
      for (const tag of ['homepage-intel-feed', 'unified-archive', 'voices-more', 'notion-blocks']) {
        if (!tagsToRun.includes(tag)) revalidateTag(tag);
      }
      for (const path of ['/', '/telescreen', '/api/voices-more']) {
        if (!revalidatedPaths.includes(path)) {
          revalidatePath(path);
          revalidatedPaths.push(path);
        }
      }
      revalidatePath('/curated/[slug]', 'page');
      revalidatedPaths.push('/curated/[slug]');
    }

    return Response.json({ ok: true, revalidated: tagsToRun, revalidatedPaths });
  } catch (err) {
    console.error('[revalidate] Failed:', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}