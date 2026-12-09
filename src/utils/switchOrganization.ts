import type { useSWRConfig } from 'swr';
import useAuthStore from '@/config/store/authSlice';
import useSubscriptionStore from '@/config/store/subscriptionSlice';
import useUserStore, { type User } from '@/config/store/userSlice';
import { getCurrentUser } from '@/services/api/platform';

type SwrMutate = ReturnType<typeof useSWRConfig>['mutate'];

type SwitchOrganizationOptions = {
  organizationId: number;
  /** SWR mutate from `useSWRConfig()` — clears stale org-scoped cache. */
  mutate: SwrMutate;
};

/**
 * Switch the active organization in the LK.
 * Updates user context, refreshes permissions, resets tariff subscription state,
 * and drops the SWR cache so lists/reports do not keep the previous org.
 */
export async function switchOrganization({
  organizationId,
  mutate,
}: SwitchOrganizationOptions): Promise<void> {
  const user = useUserStore.getState().user;
  if (!user) {
    return;
  }

  const allowed = user.organizations?.some(org => org.id === organizationId);
  if (!allowed) {
    throw new Error('Organization is not available for this user');
  }

  if (user.organizationId === organizationId) {
    return;
  }

  // Mark loading (not idle) so the sidebar does not flash "buy plan" / "+" mid-switch.
  useSubscriptionStore.getState().setActiveSubscription(null);
  useSubscriptionStore.getState().setStatus('loading');

  let nextUser: User = { ...user, organizationId };

  try {
    const me = await getCurrentUser();
    const permissionInfo = me.permissionInfo;
    if (permissionInfo?.permissions) {
      useAuthStore.getState().setPermissions(permissionInfo.permissions);
    }
    if (permissionInfo?.organizations) {
      nextUser = {
        ...nextUser,
        organizations: permissionInfo.organizations,
      };
    }
  } catch {
    // Keep local org switch even if permissions refresh fails; API still enforces access.
  }

  useUserStore.getState().setUser({ user: nextUser });

  // Drop stale org-scoped cache and refetch active SWR keys for the new org.
  await mutate(() => true, undefined, { revalidate: true });
}
