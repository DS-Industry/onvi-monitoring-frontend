import React, { useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { useTranslation } from 'react-i18next';
import { getOrganization } from '@/services/api/organization';
import { getPoses, getWorkers, PosResponse } from '@/services/api/equipment';
import { getPlacement } from '@/services/api/device';
import { Button, Popover, Table, Tooltip } from 'antd';
import PosEditDrawer from './PosEditDrawer';
import { Link, useSearchParams } from 'react-router-dom';
import { getDateRender, getStatusTagRender } from '@/utils/tableUnits';
import { ColumnsType } from 'antd/es/table';
import GeneralFilters from '@/components/ui/Filter/GeneralFilters';
import { EditOutlined, PlusOutlined } from '@ant-design/icons';
import { usePermissions } from '@/hooks/useAuthStore';
import hasPermission from '@/permissions/hasPermission';
import { useUser } from '@/hooks/useUserStore';

type PosTableRow = PosResponse & {
  organizationName: string;
  status: string;
  createdByName: string;
  updatedByName: string;
  city: string;
  country: string;
};

const ADDRESS_COLUMN_WIDTH = 240;

const formatCountryCity = (country?: string, city?: string) =>
  [country, city]
    .map(value => value?.trim())
    .filter((value): value is string => !!value && value !== '-')
    .join(', ');

const AddressCell: React.FC<{ address: string }> = ({ address }) => {
  const textRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);

  const isTruncated = () => {
    const element = textRef.current;
    return !!element && element.scrollWidth > element.clientWidth;
  };

  return (
    <Popover
      trigger="hover"
      placement="bottomLeft"
      mouseEnterDelay={0.15}
      open={open}
      onOpenChange={nextOpen => setOpen(nextOpen && isTruncated())}
      content={<div className="max-w-xs text-sm text-text01">{address}</div>}
    >
      <span ref={textRef} className="block w-full min-w-0 truncate">
        {address}
      </span>
    </Popover>
  );
};

const Pos: React.FC = () => {
  const { t } = useTranslation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchParams] = useSearchParams();
  const city = Number(searchParams.get('city')) || undefined;
  const posIdFilter = Number(searchParams.get('posId')) || undefined;
  const userPermissions = usePermissions();
  const [posId, setPosId] = useState<number | null>(null);
  const user = useUser();

  const canCreatePos = hasPermission(
    [
      { action: 'create', subject: 'Pos' },
      { action: 'manage', subject: 'Pos' }
    ],
    userPermissions
  );
  
  const canUpdatePos = hasPermission(
    [
      { action: 'update', subject: 'Pos' },
      { action: 'manage', subject: 'Pos' }
    ],
    userPermissions
  );

  const { data, isLoading: posLoading } = useSWR(
    user.organizationId ? [`get-pos`, city, posIdFilter, user.organizationId] : null,
    () =>
      getPoses({
        placementId: city,
        organizationId: user.organizationId,
        posId: posIdFilter, 
      }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false
    }
  );

  const { data: organizationData } = useSWR([`get-org`], () =>
    getOrganization({}), {
      shouldRetryOnError: false
    }
  );

  const { data: workerData } = useSWR(
    user.organizationId ? [`get-worker`, user.organizationId] : null,
    () => getWorkers(user.organizationId!),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false
    }
  );

  const { data: placementData } = useSWR(
    [`get-placement`],
    () => getPlacement(),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false
    }
  );

  const poses = useMemo(() => {
    const orgMap = organizationData
      ? new Map(organizationData.map(org => [org.id, org.name]))
      : new Map();

    const workerMap = workerData
      ? new Map(workerData.map(work => [work.id, `${work.name} ${work.surname}`]))
      : new Map();

    const placeMap = placementData
      ? new Map(placementData.map(place => [place.id, place]))
      : new Map();

    return (data ?? [])
      .map(item => ({
        ...item,
        organizationName: orgMap.get(item.organizationId) ?? '-',
        status: t(`tables.${item.posStatus}`),
        createdByName: workerMap.get(item.createdById) ?? '-',
        updatedByName: workerMap.get(item.updatedById) ?? '-',
        city: placeMap.get(item.placementId)?.region ?? '-',
        country: placeMap.get(item.placementId)?.country ?? '-',
      }))
      .sort((a, b) => a.id - b.id);
  }, [data, organizationData, workerData, placementData, t]);

  const handleUpdate = async (id: number) => {
    setDrawerOpen(true);
    setPosId(id);
  };

  const dateRender = getDateRender();
  const statusRender = getStatusTagRender(t);

  const columnsPos: ColumnsType<PosTableRow> = [
    {
      title: t('table.columns.id'),
      dataIndex: 'id',
      key: 'id',
    },
    {
      title: t('hr.name'),
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => {
        const locationLabel = formatCountryCity(record.country, record.city);
        const nameLink = (
          <Link
            to={{
              pathname: '/administration/objectManagement/pos/tabs',
              search: `?posId=${record.id}`,
            }}
            className="text-blue-500 hover:text-blue-700 font-semibold"
          >
            {text}
          </Link>
        );

        if (!locationLabel) {
          return nameLink;
        }

        return (
          <Popover
            trigger="hover"
            placement="bottomLeft"
            mouseEnterDelay={0.15}
            content={
              <div className="text-sm text-text01">{locationLabel}</div>
            }
          >
            {nameLink}
          </Popover>
        );
      },
    },
    {
      title: t('pos.address'),
      dataIndex: 'address',
      key: 'address',
      width: ADDRESS_COLUMN_WIDTH,
      onCell: () => ({
        style: { maxWidth: ADDRESS_COLUMN_WIDTH, overflow: 'hidden' },
      }),
      render: (address: string) => <AddressCell address={address || '—'} />,
    },
    {
      title: t('warehouse.organization'),
      dataIndex: 'organizationName',
      key: 'organizationName',
    },
    {
      title: t('table.headers.status'),
      dataIndex: 'status',
      key: 'status',
      render: statusRender,
    },
    {
      title: t('table.headers.createdAt'),
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: dateRender,
    },
    {
      title: t('table.columns.updatedAt'),
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      render: dateRender,
    },
    {
      title: t('table.headers.created'),
      dataIndex: 'createdByName',
      key: 'createdByName',
    },
    {
      title: t('table.headers.updated'),
      dataIndex: 'updatedByName',
      key: 'updatedByName',
    },
  ];

  if (canUpdatePos) {
    columnsPos.push({
      title: '',
      dataIndex: 'actions',
      key: 'actions',
      render: (_: unknown, record: PosTableRow) => (
        <Tooltip title={t('actions.edit')}>
          <Button
            type="text"
            icon={
              <EditOutlined className="text-blue-500 hover:text-blue-700" />
            }
            onClick={() => handleUpdate(record.id)}
            style={{ height: '24px' }}
          />
        </Tooltip>
      ),
    });
  }

  const onClose = () => {
    setDrawerOpen(false);
    setPosId(null);
  };

  return (
    <>
      <div className="ml-12 md:ml-0 mb-5 flex items-start justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-xl sm:text-3xl font-normal text-text01">
            {t('routes.objectManagement')}
          </span>
        </div>
        {canCreatePos && (
          <Button
            icon={<PlusOutlined />}
            className="btn-primary"
            onClick={() => setDrawerOpen(!drawerOpen)}
          >
            <div className="hidden sm:flex">{t('routes.add')}</div>
          </Button>
        )}
      </div>
      <GeneralFilters count={poses.length} display={['city', 'count', 'pos']} />
      <div className="mt-8">
        <Table
          dataSource={poses}
          columns={columnsPos}
          pagination={false}
          scroll={{ x: 'max-content' }}
          loading={posLoading}
        />
      </div>
      <PosEditDrawer
        organizations={organizationData || []}
        isOpen={drawerOpen}
        id={posId}
        onClose={onClose}
      />
    </>
  );
};

export default Pos;
