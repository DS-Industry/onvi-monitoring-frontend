import type { OrganizationSubscriptionResponseDto } from '@/services/api/subscription';
import type { SubscriptionLoadStatus } from '@/config/store/subscriptionSlice';
import hasPermission from '@/permissions/hasPermission';
import {
  BASIC_AND_UP,
  canAccessTariff,
  type TariffAccessResult,
  type TariffRequirements,
} from '@/subscription/tariffAccess';

const OVERVIEW_TARIFF_REQUIREMENTS: TariffRequirements = {
  requiredPlanCodes: BASIC_AND_UP,
  requiredTariffFeatures: ['Pos'],
};

type OverviewAccessInput = {
  organizationId?: number;
  hasOrganizations: boolean;
  subscription: OrganizationSubscriptionResponseDto | null;
  subscriptionStatus: SubscriptionLoadStatus;
  permissions: { subject: string; action: string }[];
};

export type OverviewAccess =
  | { state: 'allowed' }
  | { state: 'loading' }
  | { state: 'noOrganization' }
  | { state: 'selectOrganization' }
  | { state: 'subscriptionError' }
  | { state: 'noTariff'; reason: TariffAccessResult['reason'] }
  | { state: 'noPermission' };

/**
 * Organization and plan are checked before permissions: a new user has neither
 * and should be offered a plan rather than told that access is denied.
 */
export const getOverviewAccess = ({
  organizationId,
  hasOrganizations,
  subscription,
  subscriptionStatus,
  permissions,
}: OverviewAccessInput): OverviewAccess => {
  // Without an organization the subscription is never requested and stays "idle".
  if (!organizationId || organizationId < 1) {
    return {
      state: hasOrganizations ? 'selectOrganization' : 'noOrganization',
    };
  }

  if (subscriptionStatus === 'error') {
    return { state: 'subscriptionError' };
  }

  const tariff = canAccessTariff(
    subscription,
    subscriptionStatus,
    OVERVIEW_TARIFF_REQUIREMENTS
  );
  if (tariff.pending) return { state: 'loading' };
  if (!tariff.allowed) return { state: 'noTariff', reason: tariff.reason };

  return hasPermission([{ action: 'read', subject: 'Pos' }], permissions)
    ? { state: 'allowed' }
    : { state: 'noPermission' };
};
