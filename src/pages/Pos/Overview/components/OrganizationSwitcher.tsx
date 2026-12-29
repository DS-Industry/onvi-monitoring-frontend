import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSWRConfig } from 'swr';
import { Select, type SelectProps } from 'antd';
import useUserStore from '@/config/store/userSlice';
import { useToast } from '@/components/context/useContext';
import { getCurrentUser } from '@/services/api/platform';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import { switchOrganization } from '@/utils/switchOrganization';

const organizationOptionRender: SelectProps['optionRender'] = option => (
  <div className="overflow-x-auto whitespace-nowrap max-w-[min(20rem,90vw)]">
    {option.label}
  </div>
);

type OrganizationSwitcherProps = {
  className?: string;
};

const OrganizationSwitcher: React.FC<OrganizationSwitcherProps> = ({
  className = '',
}) => {
  const { t } = useTranslation();
  const { mutate } = useSWRConfig();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [switching, setSwitching] = useState(false);
  const user = useUserStore(state => state.user);
  const organizations = user?.organizations ?? [];
  const selectedId = organizations.some(org => org.id === user?.organizationId)
    ? user?.organizationId
    : undefined;

  // Drop DELETED orgs from persist: BE no longer returns them in permissionInfo.
  useEffect(() => {
    let cancelled = false;

    const refreshOrganizations = async () => {
      try {
        const me = await getCurrentUser();
        const nextOrganizations = me.permissionInfo?.organizations;
        // Read after the request: the user may have switched meanwhile.
        const currentUser = useUserStore.getState().user;
        if (cancelled || !nextOrganizations || !currentUser) return;

        useUserStore.getState().setUser({
          user: { ...currentUser, organizations: nextOrganizations },
        });

        const stillAvailable = nextOrganizations.some(
          org => org.id === currentUser.organizationId
        );
        if (!stillAvailable && nextOrganizations[0]) {
          await switchOrganization({
            organizationId: nextOrganizations[0].id,
            mutate,
          });
        }
      } catch {
        // Keep persisted list if refresh fails; BE filter still applies on next login.
      }
    };

    void refreshOrganizations();
    return () => {
      cancelled = true;
    };
  }, [mutate]);

  const handleChange = async (organizationId: number) => {
    if (switching) return;
    setSwitching(true);
    // These filters point at the previous organization's car washes.
    updateSearchParams(searchParams, setSearchParams, {
      cityIds: undefined,
      search: undefined,
      page: undefined,
    });
    try {
      await switchOrganization({ organizationId, mutate });
    } catch {
      showToast(t('errors.other.unexpectedErrorOccurred'), 'error');
    } finally {
      setSwitching(false);
    }
  };

  if (organizations.length === 0) return null;

  return (
    <div className={`flex flex-col md:flex-row md:items-center ${className}`}>
      <label
        htmlFor="overview-organization"
        className="mb-1 md:mb-0 block text-sm font-medium text-gray-700 mr-2"
      >
        {t('warehouse.organization')}
      </label>
      <Select
        id="overview-organization"
        className="w-full md:w-72 [&_.ant-select-selection-item]:truncate"
        popupMatchSelectWidth={false}
        popupClassName="[&_.ant-select-item-option-content]:overflow-x-auto [&_.ant-select-item-option-content]:whitespace-nowrap"
        optionRender={organizationOptionRender}
        showSearch
        optionFilterProp="label"
        placeholder={t('filters.device.placeholder')}
        value={selectedId}
        loading={switching}
        disabled={switching}
        onChange={handleChange}
        options={organizations.map(org => ({ label: org.name, value: org.id }))}
      />
    </div>
  );
};

export default OrganizationSwitcher;
