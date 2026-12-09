/**
 * @vitest-environment node
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { switchOrganization } from './switchOrganization';

const setUser = vi.fn();
const setPermissions = vi.fn();
const setActiveSubscription = vi.fn();
const setStatus = vi.fn();
const getUser = vi.fn();
const getAuth = vi.fn();
const getSubscription = vi.fn();

vi.mock('@/config/store/userSlice', () => ({
  default: {
    getState: () => getUser(),
  },
}));

vi.mock('@/config/store/authSlice', () => ({
  default: {
    getState: () => getAuth(),
  },
}));

vi.mock('@/config/store/subscriptionSlice', () => ({
  default: {
    getState: () => getSubscription(),
  },
}));

vi.mock('@/services/api/platform', () => ({
  getCurrentUser: vi.fn(),
}));

import { getCurrentUser } from '@/services/api/platform';

describe('switchOrganization', () => {
  const mutate = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    getUser.mockReturnValue({
      user: {
        id: 1,
        organizationId: 10,
        organizations: [
          { id: 10, name: 'A' },
          { id: 20, name: 'B' },
        ],
      },
      setUser,
    });
    getAuth.mockReturnValue({ setPermissions });
    getSubscription.mockReturnValue({ setActiveSubscription, setStatus });
    vi.mocked(getCurrentUser).mockResolvedValue({
      permissionInfo: {
        permissions: [{ subject: 'Pos', action: 'read' }],
        organizations: [
          { id: 10, name: 'A' },
          { id: 20, name: 'B' },
        ],
        role: 'admin',
      },
    });
  });

  it('should no-op when the organization is already selected', async () => {
    await switchOrganization({ organizationId: 10, mutate });
    expect(setUser).not.toHaveBeenCalled();
    expect(mutate).not.toHaveBeenCalled();
  });

  it('should reject an organization outside the user list', async () => {
    await expect(
      switchOrganization({ organizationId: 99, mutate })
    ).rejects.toThrow('Organization is not available for this user');
  });

  it('should update org, refresh permissions, reset subscription and clear SWR', async () => {
    await switchOrganization({ organizationId: 20, mutate });

    expect(setActiveSubscription).toHaveBeenCalledWith(null);
    expect(setStatus).toHaveBeenCalledWith('loading');
    expect(getCurrentUser).toHaveBeenCalledTimes(1);
    expect(setPermissions).toHaveBeenCalledWith([
      { subject: 'Pos', action: 'read' },
    ]);
    expect(setUser).toHaveBeenCalledWith({
      user: expect.objectContaining({ organizationId: 20 }),
    });
    expect(mutate).toHaveBeenCalledWith(
      expect.any(Function),
      undefined,
      { revalidate: true }
    );
  });

  it('should still switch org when permissions refresh fails', async () => {
    vi.mocked(getCurrentUser).mockRejectedValue(new Error('network'));

    await switchOrganization({ organizationId: 20, mutate });

    expect(setUser).toHaveBeenCalledWith({
      user: expect.objectContaining({ organizationId: 20 }),
    });
    expect(mutate).toHaveBeenCalled();
  });
});
