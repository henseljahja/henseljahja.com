import { getCollection } from 'astro:content';

export const TAGS = {
  engineering: 'Engineering',
  'ai-agents': 'AI agents',
  life: 'Life',
  money: 'Money',
} as const;

export async function publishedPosts() {
  const posts = await getCollection('posts', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function formatDate(d: Date) {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
