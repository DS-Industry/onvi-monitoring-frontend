import React, { useState } from 'react';

// utils
import { useTranslation } from 'react-i18next';
import useUserStore from '@/config/store/userSlice';
import { useSWRConfig } from 'swr';
import { useToast } from '@/components/context/useContext';

// components
const News = React.lazy(() => import('./News'));
import GenericTabs from '@ui/Tabs/GenericTab';
import { Select, type SelectProps } from 'antd';
import { useSearchParams } from 'react-router-dom';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import { switchOrganization } from '@/utils/switchOrganization';
import Indicators from './Indicators';
import RatingOfCarWashes from './RatingOfCarWases';
import { usePermissions } from '@/hooks/useAuthStore';
import hasPermission from '@/permissions/hasPermission';

type TAB = 'news' | 'indicators' | 'rating';

const organizationOptionRender: SelectProps['optionRender'] = option => (
  <div className="overflow-x-auto whitespace-nowrap max-w-[min(20rem,90vw)]">
    {option.label}
  </div>
);

const Dashboard: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const userPermissions = usePermissions();
  const { mutate } = useSWRConfig();
  const { showToast } = useToast();
  const [switchingOrg, setSwitchingOrg] = useState(false);

  const tabFromUrl = (searchParams.get('tab') as TAB) || 'news';

  const handleTabChange = (key: string) => {
    updateSearchParams(searchParams, setSearchParams, {
      tab: key,
    });
  };

  const { user } = useUserStore();
  const allowed = hasPermission(
    [
      { action: 'manage', subject: 'Pos' },
      { action: 'read', subject: 'Pos' }
    ],
    userPermissions
  );

  const handleOrganizationChange = async (val: string | number) => {
    const organizationId = Number(val);
    if (!user || !Number.isFinite(organizationId) || switchingOrg) {
      return;
    }
    setSwitchingOrg(true);
    try {
      await switchOrganization({ organizationId, mutate });
    } catch {
      showToast(t('errors.other.unexpectedErrorOccurred'), 'error');
    } finally {
      setSwitchingOrg(false);
    }
  };

  const tabItems = [
    {
      key: 'news',
      label: t('dashboard.news'),
      content: <News />,
    },
  ];

  if (allowed) {
    tabItems.push(
      {
        key: 'indicators',
        label: t('dashboard.indicators'),
        content: <Indicators />,
      },
      {
        key: 'rating',
        label: t('dashboard.rating'),
        content: <RatingOfCarWashes />,
      }
    );
  }

  return (
    <div>
      <div className="ml-12 md:ml-0 mb-5 flex justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-xl sm:text-3xl font-normal text-text01">
            {t('routes.dashboard')}
          </span>
        </div>

        <div className="flex flex-col md:flex-row md:items-center">
          <label className="block text-sm font-medium text-gray-700 mr-2">
            {t('warehouse.organization')}
          </label>
          <Select
            className="w-48 md:w-72 [&_.ant-select-selection-item]:truncate"
            popupMatchSelectWidth={false}
            popupClassName="[&_.ant-select-item-option-content]:overflow-x-auto [&_.ant-select-item-option-content]:whitespace-nowrap"
            optionRender={organizationOptionRender}
            showSearch
            optionFilterProp="label"
            placeholder={t('filters.device.placeholder')}
            value={user?.organizationId || ''}
            loading={switchingOrg}
            disabled={switchingOrg}
            onChange={handleOrganizationChange}
            options={
              user?.organizations?.map(org => ({
                label: org.name,
                value: org.id,
              })) ?? []
            }
          />
        </div>
      </div>
      <div className="py-5">
        <GenericTabs
          tabs={tabItems}
          activeKey={tabFromUrl}
          onChange={handleTabChange}
          tabBarGutter={24}
          tabBarStyle={{ marginBottom: 24 }}
          type="line"
        />
      </div>
    </div>
  );
};

export default Dashboard;
