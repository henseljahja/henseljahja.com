import rss from '@astrojs/rss';
import { publishedPosts } from '../posts';

export async function GET(context) {
  const posts = await publishedPosts();
  return rss({
    title: 'Hensel Jahja',
    description: 'Notes from a payments engineer in Jakarta on building money systems, working with AI agents and running a life.',
    site: context.site,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: `/writing/${post.id}/`,
    })),
  });
}
