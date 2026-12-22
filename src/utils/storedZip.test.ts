/**
 * @vitest-environment node
 */
import { describe, expect, it } from 'vitest';
import { createStoredZip } from './storedZip';

describe('createStoredZip', () => {
  it('should store both files when archive contains two reports', () => {
    const zip = createStoredZip([
      { name: 'one.xlsx', data: new Uint8Array([0x50, 0x4b, 0x03, 0x04]) },
      { name: 'two.xlsx', data: new Uint8Array([0x50, 0x4b, 0x05, 0x06]) },
    ]);

    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
    const text = new TextDecoder().decode(zip);
    expect(text.includes('one.xlsx')).toBe(true);
    expect(text.includes('two.xlsx')).toBe(true);
  });
});
