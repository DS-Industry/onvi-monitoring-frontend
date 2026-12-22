/**
 * @vitest-environment node
 */
import { describe, expect, it } from 'vitest';
import { resolveFintabloLastError } from './fintabloLastError';

describe('resolveFintabloLastError', () => {
  it('should map missing moneybag code to a translation key', () => {
    expect(resolveFintabloLastError('missing_moneybag_id')).toEqual({
      kind: 'key',
      key: 'fintablo.errorMissingMoneybag',
    });
  });

  it('should map fintablo_http_400 to the rejected paper message', () => {
    expect(resolveFintabloLastError('fintablo_http_400')).toEqual({
      kind: 'key',
      key: 'fintablo.errorHttp400',
    });
  });

  it('should map 5xx http codes to the FinTablo side error', () => {
    expect(resolveFintabloLastError('fintablo_http_503')).toEqual({
      kind: 'key',
      key: 'fintablo.errorHttp5xx',
    });
  });

  it('should keep status for an unknown http code', () => {
    expect(resolveFintabloLastError('fintablo_http_418')).toEqual({
      kind: 'key',
      key: 'fintablo.errorHttpOther',
      status: '418',
    });
  });

  it('should keep an already readable backend message', () => {
    expect(
      resolveFintabloLastError('Статья «Выручка мойки инкассация» не найдена')
    ).toEqual({
      kind: 'text',
      text: 'Статья «Выручка мойки инкассация» не найдена',
    });
  });

  it('should hide an unknown machine code behind a generic message', () => {
    expect(resolveFintabloLastError('some_new_code')).toEqual({
      kind: 'key',
      key: 'fintablo.errorUnknown',
    });
  });
});
