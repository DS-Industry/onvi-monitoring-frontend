import DOMPurify from 'dompurify';

// What TipTapEditor produces, plus images and tables used in news articles.
// `class`, `style` and `id` are left out on purpose: they allow drawing a fake
// full-screen form over the app without any script.
const ALLOWED_TAGS = [
  'p', 'br', 'hr', 'div', 'span', 'blockquote', 'pre', 'code',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'strong', 'b', 'em', 'i', 'u', 's', 'del', 'sub', 'sup',
  'ul', 'ol', 'li', 'label', 'input',
  'a', 'img', 'figure', 'figcaption',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
];

const ALLOWED_ATTR = [
  'href', 'src', 'alt', 'title', 'width', 'height',
  'colspan', 'rowspan', 'start',
  'type', 'checked', 'data-type', 'data-checked',
];

const LINK_CLASS = 'text-blue-600 underline hover:text-blue-800';

// Own instance, so the hook does not affect other DOMPurify users.
const purifier = DOMPurify(window);

purifier.addHook('afterSanitizeAttributes', node => {
  if (node.nodeName === 'A') {
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
    node.setAttribute('class', LINK_CLASS);
  }
  // Only task list checkboxes are expected; a text or password field is not.
  if (node.nodeName === 'INPUT' && node.getAttribute('type') !== 'checkbox') {
    node.remove();
  }
});

/** Use for every HTML string passed to `dangerouslySetInnerHTML`. */
export function sanitizeHtml(html?: string | null): string {
  return purifier.sanitize(html ?? '', {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  });
}
