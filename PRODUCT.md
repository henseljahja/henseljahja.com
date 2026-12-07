# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Engineers (backend, payments, people curious about AI coding agents) and recruiters or hiring managers who land from LinkedIn or search. They read on a phone or laptop, usually one post at a time, and decide in a few seconds whether the writer is worth following.

## Product Purpose

Hensel Jahja's personal blog at henseljahja.com: long-form posts in English, one every week or two, on payments engineering, working with AI agents, money and ordinary life in Jakarta. Success is readers joining the email list (the list is the asset that will later be monetized) and recruiters remembering the name.

## Positioning

Written by a working engineering manager in Indonesian merchant acquiring: fraud screening at about 8M transactions a day, a PCI-DSS gateway at about 300k a day, a team of 10. First person, casual, in depth, with specifics from real systems. Not a tutorial farm and not a portfolio (the portfolio stays at henseljahja.github.io).

## Operating Context

Static Astro site on GitHub Pages. Posts are markdown in `src/content/posts` with four tags: engineering, ai-agents, life, money. Signup posts to a Kit form, with `/thanks/` and `/welcome/` pages in the double opt-in flow. Full-content RSS at `/rss.xml`.

## Capabilities and Constraints

- Fast static pages. The only client JavaScript is the comments script on posts and the guestbook. Comments need no login; they are stored by a Cloudflare Worker with a D1 database (`/worker`), checked by Turnstile, shown at once, threaded, and each new one is emailed to the owner with a delete link.
- Light and dark colour schemes.
- Pages: home, writing index, post, tag, now, guestbook, about, thanks, welcome, 404.
- Two published posts so far; the design must look complete with two and with fifty.
- No employer internals, no client names, no job-hunt content, no paid payments consulting offer.

## Brand Commitments

- Name: Hensel Jahja. Footer line "Written in Jakarta."
- Voice: first person, casual, in depth.
- Calm and minimal: one sans font, a narrow column, no colour, in the manner of shud.in, emilkowal.ski and paco.me. No bold concept redesigns.

## Evidence on Hand

Two published posts ("Idempotency is a money problem", "Why I'm writing here"), two drafts, About and Now pages. No photo, no testimonials, no subscriber numbers worth showing; none may be invented.

## Product Principles

1. The post is the product; everything else gets out of its way.
2. One clear ask per page: join the list.
3. Specific over impressive: real numbers and real failures.
4. Jakarta is part of the voice, not decoration.

## Accessibility & Inclusion

WCAG 2.2 AA contrast, visible keyboard focus, reduced motion respected.
