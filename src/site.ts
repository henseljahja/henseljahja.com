// Kit (kit.com) signup form ID. Leave empty to hide the signup box everywhere.
export const KIT_FORM_ID = '10294885';

// Comments backend (Cloudflare Worker in /worker). Both can be overridden for local testing.
export const COMMENTS_API = import.meta.env.PUBLIC_COMMENTS_API ?? 'https://api.henseljahja.com';
export const TURNSTILE_SITEKEY = import.meta.env.PUBLIC_TURNSTILE_SITEKEY ?? '0x4AAAAAAGjv6RlTJTpiX59N';
