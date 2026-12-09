/**
 * @vitest-environment node
 */
import { describe, expect, it } from 'vitest';
import {
  getOrganizationNameIssue,
  isValidOrganizationName,
} from './organizationName';

describe('organizationName', () => {
  it('should accept valid ООО names with guillemets', () => {
    expect(isValidOrganizationName('ООО «Чистюля»')).toBe(true);
    expect(isValidOrganizationName('ООО «ONVI»')).toBe(true);
    expect(isValidOrganizationName('ООО «-что угодно -- »')).toBe(true);
    expect(isValidOrganizationName('ООО «Мой-ка ДС Франчайзи»')).toBe(true);
  });

  it('should reject ООО with ASCII quotes or wrong shape', () => {
    expect(getOrganizationNameIssue('ООО "ONVI"')).toBe('ooo_quotes');
    expect(getOrganizationNameIssue('ООО ONVI')).toBe('ooo_quotes');
    expect(getOrganizationNameIssue('ООО «ONVI» DELETE')).toBe('ooo_quotes');
  });

  it('should accept valid ИП FIO in Title Case', () => {
    expect(isValidOrganizationName('ИП Шомин Евгений Александрович')).toBe(
      true
    );
  });

  it('should reject invalid ИП names', () => {
    expect(getOrganizationNameIssue('ИП РАДЧЕНКО ЕЛЕНА ИВАНОВНА')).toBe(
      'ip_fio'
    );
    expect(getOrganizationNameIssue('ИП Савченко')).toBe('ip_fio');
    expect(getOrganizationNameIssue('ИП Савченко Елена')).toBe('ip_fio');
    expect(getOrganizationNameIssue('ИП Зиновьев В. Э.')).toBe('ip_fio');
    expect(
      getOrganizationNameIssue('ИП Шомин Евгений Александрович DELETE')
    ).toBe('ip_fio');
  });

  it('should require ООО or ИП prefix', () => {
    expect(getOrganizationNameIssue('Чистюля')).toBe('prefix');
    expect(getOrganizationNameIssue('')).toBe('empty');
  });
});
