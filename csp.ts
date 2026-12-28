import type { Plugin } from 'vite';

type Env = Record<string, string | undefined>;

function origin(url?: string): string[] {
  try {
    return url ? [new URL(url).origin] : [];
  } catch {
    return [];
  }
}

/** Presigned S3 URLs may put the bucket in the host: `<bucket>.<s3-host>`. */
function withSubdomains(url?: string): string[] {
  return origin(url).flatMap(value => [
    value,
    value.replace('://', '://*.'),
  ]);
}

export function buildCsp(env: Env): string {
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': ["'self'"],
    // antd and tiptap inject <style> tags at runtime.
    'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com'],
    // News and comments may reference images on any https host.
    'img-src': ["'self'", 'data:', 'blob:', 'https:'],
    'connect-src': [
      "'self'",
      ...origin(env.VITE_API_URL),
      ...withSubdomains(env.VITE_S3_CLOUD),
      'https://firebaseinstallations.googleapis.com',
      'https://fcmregistrations.googleapis.com',
    ],
    'worker-src': ["'self'"],
    'frame-src': ["'none'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
  };

  return Object.entries(directives)
    .map(([name, values]) => `${name} ${Array.from(new Set(values)).join(' ')}`)
    .join('; ');
}

const CHARSET_TAG = '<meta charset="UTF-8" />';

/**
 * Puts the CSP into the built index.html, so it ships with the app on every
 * host, including GitHub Pages where response headers cannot be set. Build
 * only: the dev server relies on inline scripts.
 */
export function cspPlugin(env: Env): Plugin {
  return {
    name: 'onvi-csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        if (!html.includes(CHARSET_TAG)) {
          throw new Error('onvi-csp: charset meta not found in index.html');
        }
        return html.replace(
          CHARSET_TAG,
          `${CHARSET_TAG}\n    <meta http-equiv="Content-Security-Policy" content="${buildCsp(env)}" />`
        );
      },
    },
  };
}
