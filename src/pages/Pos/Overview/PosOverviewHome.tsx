import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Alert, Button, Result, Spin } from 'antd';
import useSubscriptionStore from '@/config/store/subscriptionSlice';
import useUserStore from '@/config/store/userSlice';
import { usePermissions } from '@/hooks/useAuthStore';
import SubscriptionPlaceholder from '@/components/subscription/SubscriptionPlaceholder';
import OrganizationSwitcher from './components/OrganizationSwitcher';
import PosOverviewNetwork from './PosOverviewNetwork';
import { BASIC_AND_UP } from '@/subscription/tariffAccess';
import { getOverviewAccess } from './utils/overviewAccess';

const PosOverviewHome: React.FC = () => {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const user = useUserStore(state => state.user);
  const subscription = useSubscriptionStore(state => state.activeSubscription);
  const subscriptionStatus = useSubscriptionStore(state => state.status);
  const requestReload = useSubscriptionStore(state => state.requestReload);

  const access = getOverviewAccess({
    organizationId: user?.organizationId,
    hasOrganizations: Boolean(user?.organizations?.length),
    subscription,
    subscriptionStatus,
    permissions,
  });

  const renderContent = () => {
    switch (access.state) {
      case 'allowed':
        return <PosOverviewNetwork />;
      case 'loading':
        return (
          <div className="w-full p-10 flex justify-center">
            <Spin size="large" />
          </div>
        );
      case 'selectOrganization':
        return (
          <Alert
            type="info"
            showIcon
            message={t('posOverview.selectOrganization')}
          />
        );
      case 'subscriptionError':
        return (
          <Alert
            type="error"
            showIcon
            message={t('posOverview.subscriptionError')}
            action={
              <Button size="small" onClick={requestReload}>
                {t('createOrganization.retry')}
              </Button>
            }
          />
        );
      case 'noPermission':
        return (
          <Result
            status="403"
            title={t('posOverview.noAccessTitle')}
            subTitle={t('posOverview.noAccessDescription')}
          />
        );
      case 'noOrganization':
      case 'noTariff':
        return (
          <SubscriptionPlaceholder
            routeName="dashboard"
            requirements={{ requiredPlanCodes: BASIC_AND_UP }}
            reason={
              access.state === 'noTariff'
                ? access.reason
                : 'missing_organization'
            }
            showHomeButton={false}
          />
        );
    }
  };

  return (
    <div className="px-2 md:px-0">
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <h1 className="ml-12 md:ml-0 text-xl sm:text-3xl font-semibold text-text01 m-0">
          {t('posOverview.networkTitle')}
        </h1>
        <div className="flex flex-wrap items-center gap-4">
          <Link to="/news" className="text-primary02">
            {t('news.pageTitle')}
          </Link>
          <OrganizationSwitcher />
        </div>
      </div>
      {renderContent()}
    </div>
  );
};

export default PosOverviewHome;
