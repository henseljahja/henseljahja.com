import { getCollection } from 'astro:content';

export const TAGS = {
  engineering: 'Engineering',
  'ai-agents': 'AI agents',
  life: 'Life',
  money: 'Money',
} as const;

export async function publishedPosts() {
  // A post with a future date stays hidden until the daily rebuild on or after that date.
  const now = Date.now();
  const posts = await getCollection('posts', ({ data }) => !data.draft && data.date.valueOf() <= now);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function formatDate(d: Date) {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
