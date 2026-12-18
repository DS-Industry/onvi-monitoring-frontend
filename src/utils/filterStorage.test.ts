/**
 * @vitest-environment jsdom
 */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearSavedFilters,
  normalizeFilterValue,
  planFilterRestore,
  readSavedFilter,
  updateSearchParamsPersisted,
  writeSavedFilter,
} from './filterStorage';

describe('normalizeFilterValue', () => {
  it('should return undefined when single value is the legacy "*" marker', () => {
    expect(normalizeFilterValue('city', '*')).toBeUndefined();
  });

  it('should return undefined when value is empty or not a positive id', () => {
    expect(normalizeFilterValue('posId', '')).toBeUndefined();
    expect(normalizeFilterValue('posId', '0')).toBeUndefined();
    expect(normalizeFilterValue('posId', 'abc')).toBeUndefined();
    expect(normalizeFilterValue('posId', '1,2')).toBeUndefined();
  });

  it('should keep a single numeric id', () => {
    expect(normalizeFilterValue('city', '12')).toBe('12');
    expect(normalizeFilterValue('countryId', 3)).toBe('3');
  });

  it('should sort and dedupe multi ids', () => {
    expect(normalizeFilterValue('cityIds', '5,2,5')).toBe('2,5');
    expect(normalizeFilterValue('posIds', [9, 1])).toBe('1,9');
  });

  it('should reject multi value when any part is invalid', () => {
    expect(normalizeFilterValue('cityIds', '1,*')).toBeUndefined();
  });
});

describe('saved filters storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('should write and read a filter', () => {
    writeSavedFilter('city', '7');
    expect(readSavedFilter('city')).toBe('7');
  });

  it('should remove the entry when value becomes empty', () => {
    writeSavedFilter('city', '7');
    writeSavedFilter('city', undefined);
    expect(localStorage.getItem('onvi:filter:city')).toBeNull();
  });

  it('should drop and delete a corrupted stored value', () => {
    localStorage.setItem('onvi:filter:posId', 'oops');
    expect(readSavedFilter('posId')).toBeUndefined();
    expect(localStorage.getItem('onvi:filter:posId')).toBeNull();
  });

  it('should clear only requested keys', () => {
    writeSavedFilter('city', '1');
    writeSavedFilter('cityIds', '1,2');
    clearSavedFilters(['city']);
    expect(readSavedFilter('city')).toBeUndefined();
    expect(readSavedFilter('cityIds')).toBe('1,2');
  });

  it('should keep single and multi city under separate keys', () => {
    writeSavedFilter('city', '4');
    writeSavedFilter('cityIds', '1,2');
    expect(readSavedFilter('city')).toBe('4');
    expect(readSavedFilter('cityIds')).toBe('1,2');
  });
});

describe('updateSearchParamsPersisted', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('should update url and remember only persisted keys', () => {
    let result = new URLSearchParams();
    updateSearchParamsPersisted(new URLSearchParams(), p => (result = p), {
      city: '3',
      page: 1,
    });
    expect(result.get('city')).toBe('3');
    expect(readSavedFilter('city')).toBe('3');
    expect(localStorage.getItem('onvi:filter:page')).toBeNull();
  });

  it('should forget a filter when it is cleared', () => {
    writeSavedFilter('city', '3');
    updateSearchParamsPersisted(
      new URLSearchParams('city=3'),
      () => undefined,
      { city: undefined }
    );
    expect(readSavedFilter('city')).toBeUndefined();
  });
});

describe('planFilterRestore', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('should restore saved values missing from url', () => {
    writeSavedFilter('city', '3');
    writeSavedFilter('posId', '30');
    const plan = planFilterRestore(['city', 'posId'], new URLSearchParams());
    expect(plan).toEqual({ city: '3', posId: '30' });
  });

  it('should keep url value over saved one', () => {
    writeSavedFilter('city', '3');
    const plan = planFilterRestore(['city'], new URLSearchParams('city=8'));
    expect(plan).toEqual({});
  });

  it('should skip saved pos when url city differs from saved city', () => {
    writeSavedFilter('city', '3');
    writeSavedFilter('posId', '30');
    const plan = planFilterRestore(
      ['city', 'posId'],
      new URLSearchParams('city=8')
    );
    expect(plan).toEqual({});
  });

  it('should restore saved pos when url city equals saved city', () => {
    writeSavedFilter('city', '3');
    writeSavedFilter('posId', '30');
    const plan = planFilterRestore(
      ['city', 'posId'],
      new URLSearchParams('city=3')
    );
    expect(plan).toEqual({ posId: '30' });
  });

  it('should ignore keys the page does not use', () => {
    writeSavedFilter('cityIds', '1,2');
    const plan = planFilterRestore(['city'], new URLSearchParams());
    expect(plan).toEqual({});
  });
});
