import { describe, expect, it } from 'vitest';
import { sanitizeHtml } from './sanitizeHtml';

describe('sanitizeHtml', () => {
  it.each([
    ['script tag', '<script>alert(1)</script>'],
    ['event handler', '<img src="x" onerror="alert(1)">'],
    ['svg', '<svg onload="alert(1)"><a href="javascript:alert(1)"></a></svg>'],
    ['javascript link', '<a href="java\tscript:alert(1)">x</a>'],
    ['iframe', '<iframe srcdoc="<script>alert(1)</script>"></iframe>'],
    ['form', '<form action="https://evil.test"><input type="password"></form>'],
    ['style tag', '<style>body{display:none}</style>'],
    ['overlay', '<div class="fixed inset-0" style="position:fixed" id="root">x</div>'],
  ])('should neutralise %s', (_name, html) => {
    expect(sanitizeHtml(html)).not.toMatch(
      /script|alert|onerror|onload|<svg|<iframe|<form|<input|<style|style=|class="fixed|id=/i
    );
  });

  it('should keep formatting and task lists from the editor', () => {
    const html =
      '<h1>T</h1><p><strong>b</strong> <em>i</em> <u>u</u> <s>s</s></p>' +
      '<ul data-type="taskList"><li data-checked="true" data-type="taskItem">' +
      '<label><input type="checkbox" checked="checked"><span></span></label>' +
      '<div><p>done</p></div></li></ul>';
    const root = document.createElement('div');
    root.innerHTML = sanitizeHtml(html);

    expect(root.querySelector('h1 + p strong')).not.toBeNull();
    expect(root.querySelector('p u')).not.toBeNull();
    expect(
      root.querySelector('ul[data-type="taskList"] > li[data-type="taskItem"]')
    ).not.toBeNull();
    expect(root.querySelector('input[type="checkbox"][checked]')).not.toBeNull();
  });

  it('should open links in a new tab without opener', () => {
    const html = sanitizeHtml('<a href="https://onvione.ru">x</a>');
    expect(html).toContain('href="https://onvione.ru"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('should return an empty string for missing content', () => {
    expect(sanitizeHtml(null)).toBe('');
    expect(sanitizeHtml(undefined)).toBe('');
  });
});
