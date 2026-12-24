/**
 * @vitest-environment node
 */
import { describe, expect, it } from 'vitest';
import type { OrganizationSubscriptionResponseDto } from '@/services/api/subscription';
import { getOverviewAccess } from './overviewAccess';

const subscription = {
  status: 'ACTIVE',
  planCode: 'BASIC',
  planName: 'BASIC',
  planFeatures: ['POS'],
} as OrganizationSubscriptionResponseDto;

const base = {
  organizationId: 1,
  hasOrganizations: true,
  subscription,
  subscriptionStatus: 'ready' as const,
  permissions: [{ action: 'read', subject: 'Pos' }],
};

describe('getOverviewAccess', () => {
  it('allows read and manage permissions on an active plan', () => {
    expect(getOverviewAccess(base)).toEqual({ state: 'allowed' });
    expect(
      getOverviewAccess({
        ...base,
        permissions: [{ action: 'manage', subject: 'Pos' }],
      })
    ).toEqual({ state: 'allowed' });
  });

  it('does not load forever without an organization', () => {
    const noOrganization = {
      ...base,
      organizationId: undefined,
      subscription: null,
      subscriptionStatus: 'idle' as const,
    };
    expect(
      getOverviewAccess({ ...noOrganization, hasOrganizations: false })
    ).toEqual({ state: 'noOrganization' });
    expect(getOverviewAccess(noOrganization)).toEqual({
      state: 'selectOrganization',
    });
  });

  it('waits for the subscription and separates a failed check', () => {
    expect(
      getOverviewAccess({
        ...base,
        subscription: null,
        subscriptionStatus: 'loading',
      })
    ).toEqual({ state: 'loading' });
    expect(
      getOverviewAccess({
        ...base,
        subscription: null,
        subscriptionStatus: 'error',
      })
    ).toEqual({ state: 'subscriptionError' });
  });

  it('reports why the plan does not fit', () => {
    const reasonFor = (
      value: Partial<OrganizationSubscriptionResponseDto> | null
    ) =>
      getOverviewAccess({
        ...base,
        subscription: value && { ...subscription, ...value },
      });

    expect(reasonFor(null)).toEqual({
      state: 'noTariff',
      reason: 'missing_subscription',
    });
    expect(reasonFor({ status: 'EXPIRED' })).toEqual({
      state: 'noTariff',
      reason: 'inactive_subscription',
    });
    expect(reasonFor({ planFeatures: [] })).toEqual({
      state: 'noTariff',
      reason: 'feature',
    });
  });

  it('checks the plan before permissions', () => {
    expect(getOverviewAccess({ ...base, permissions: [] })).toEqual({
      state: 'noPermission',
    });
    expect(
      getOverviewAccess({ ...base, permissions: [], subscription: null }).state
    ).toBe('noTariff');
  });
});
