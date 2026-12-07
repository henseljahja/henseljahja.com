import rss from '@astrojs/rss';
import MarkdownIt from 'markdown-it';
import sanitizeHtml from 'sanitize-html';
import { publishedPosts } from '../posts';

const parser = new MarkdownIt();

export async function GET(context) {
  const posts = await publishedPosts();
  return rss({
    title: 'Hensel Jahja',
    description: 'Notes from a payments engineer in Jakarta on building money systems, working with AI agents and running a life.',
    site: context.site,
    customData: '<language>en</language>',
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: `/writing/${post.id}/`,
      categories: post.data.tags,
      author: 'Hensel Jahja',
      // Full post in the feed, so readers and RSS-to-email tools get the whole text.
      content: sanitizeHtml(parser.render(post.body ?? '')),
    })),
  });
}
