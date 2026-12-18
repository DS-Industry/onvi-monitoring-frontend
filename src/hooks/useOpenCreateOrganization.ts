import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/config/axiosConfig';
import useUserStore from '@/config/store/userSlice';
import { usePermissions } from '@/hooks/useAuthStore';
import hasPermission from '@/permissions/hasPermission';

/**
 * Whether the user may connect a plan: anyone without an organization yet
 * (they create their own), otherwise only those who can create organizations.
 */
export const useCanConnectPlan = (): boolean => {
  const permissions = usePermissions();
  const organizationId = useUserStore(state => state.user?.organizationId);
  return (
    !organizationId ||
    hasPermission([{ action: 'create', subject: 'Organization' }], permissions)
  );
};

/** Opens the organization/plan wizard with a refreshed session. */
export const useOpenCreateOrganization = () => {
  const navigate = useNavigate();

  return useCallback(async () => {
    try {
      await api.post('/user/auth/refresh');
    } catch {
      // Proceed to page even if refresh fails
    }
    navigate('/create-organization');
  }, [navigate]);
};
