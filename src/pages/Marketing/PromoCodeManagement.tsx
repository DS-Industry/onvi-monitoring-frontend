import React from 'react';
import { useTranslation } from 'react-i18next';
import { Tabs } from 'antd';
import { useUser } from '@/hooks/useUserStore';
import PromoCodesTab from './PromoCodeManagement/PromoCodesTab';

const { TabPane } = Tabs;

const PromoCodeManagement: React.FC = () => {
  const { t } = useTranslation();
  const user = useUser();


  return (
    <div>
      <Tabs
        defaultActiveKey="promocodes"
        className="[&>.ant-tabs-nav]:ml-12 md:[&>.ant-tabs-nav]:ml-0"
      >
        <TabPane
          tab={
            <span>
              <span className="mr-2">{t('marketing.promoCode')}</span>
            </span>
          }
          key="promocodes"
        >
          <PromoCodesTab organizationId={user.organizationId!} />
        </TabPane>
      </Tabs>
    </div>
  );
};

export default PromoCodeManagement;
