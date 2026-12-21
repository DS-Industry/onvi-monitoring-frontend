import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Notification from '@ui/Notification.tsx';
import { mutate } from 'swr';
import { Organization } from '@/services/api/organization';
import { useSearchParams } from 'react-router-dom';
import { Drawer } from 'antd';
import { useUser } from '@/hooks/useUserStore';
import PosBasicForm from '../PosBasicForm';

type PosEditDrawerProps = {
  organizations: Organization[];
  isOpen: boolean;
  id: number | null;
  onClose: () => void;
};

const PosEditDrawer: React.FC<PosEditDrawerProps> = ({
  organizations,
  isOpen,
  id,
  onClose,
}) => {
  const { t } = useTranslation();
  const [notificationVisible, setNotificationVisible] = useState(true);
  const [searchParams] = useSearchParams();
  const city = Number(searchParams.get('city')) || undefined;
  const posIdFilter = Number(searchParams.get('posId')) || undefined;
  const user = useUser();

  const refreshList = () => {
    mutate([`get-pos`, city, posIdFilter, user.organizationId]);
  };

  const handleSaved = () => {
    refreshList();
    onClose();
  };

  const handleDeleted = () => {
    refreshList();
    onClose();
  };

  return (
    <Drawer
      open={isOpen}
      width={620}
      title={id ? t('routes.edit') : t('pos.creating')}
      onClose={onClose}
      destroyOnClose
    >
      {notificationVisible && organizations.length === 0 && (
        <Notification
          title={t('organizations.legalEntity')}
          message={t('pos.createObject')}
          link={t('pos.goto')}
          linkUrl="/administration/legalRights"
          onClose={() => setNotificationVisible(false)}
        />
      )}

      {isOpen ? (
        <PosBasicForm
          posId={id}
          organizations={organizations}
          compact
          showHeader={false}
          onCancel={onClose}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      ) : null}
    </Drawer>
  );
};

export default PosEditDrawer;
