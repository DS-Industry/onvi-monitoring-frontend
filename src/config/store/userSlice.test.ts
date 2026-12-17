import { beforeEach, describe, expect, it } from 'vitest';
import useUserStore, { type User } from './userSlice';

const STORAGE_KEY = 'user-storage';

const apiUser = {
  id: 1,
  name: 'Ivan',
  email: 'ivan@example.test',
  organizationId: 10,
  password: 'hash-value',
  refreshTokenId: 'token-id',
} as unknown as User;

describe('userSlice', () => {
  beforeEach(() => {
    localStorage.clear();
    useUserStore.setState({ user: null });
  });

  it('should not keep the password hash and refresh token id', () => {
    useUserStore.getState().setUser({ user: apiUser });

    expect(useUserStore.getState().user).toEqual({
      id: 1,
      name: 'Ivan',
      email: 'ivan@example.test',
      organizationId: 10,
    });
    const stored = localStorage.getItem(STORAGE_KEY);
    expect(stored).toContain('ivan@example.test');
    expect(stored).not.toMatch(/password|hash-value|refreshTokenId|token-id/);
  });

  it('should clean data saved by earlier versions and keep the user', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ state: { user: apiUser }, version: 0 })
    );

    await useUserStore.persist.rehydrate();

    expect(useUserStore.getState().user?.organizationId).toBe(10);
    expect(localStorage.getItem(STORAGE_KEY)).not.toMatch(
      /password|hash-value|refreshTokenId|token-id/
    );
  });

  it('should handle an empty saved user', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ state: { user: null }, version: 0 })
    );

    await useUserStore.persist.rehydrate();

    expect(useUserStore.getState().user).toBeNull();
  });
});
