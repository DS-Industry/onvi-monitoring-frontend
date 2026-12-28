import React, { useMemo, useCallback, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useUser } from '@/hooks/useUserStore';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import useSWR from 'swr';

import { Button, Popover, Table } from 'antd';
import CorporateClientFilters from '@/components/ui/Filter/CorporateClientFilters';
import { PlusOutlined } from '@ant-design/icons';

import {
  CorporateClientResponse,
  CorporateClientsParams,
  CorporateClientsPaginatedResponse,
  getCorporateClients,
} from '@/services/api/marketing';

import {
  ALL_PAGE_SIZES,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
} from '@/utils/constants';
import CorporateClientDrawer from './CorporateClientDrawer';
import { getStatusTagRender } from '@/utils/tableUnits';
import { Can } from '@/permissions/Can';
import useAuthStore from '@/config/store/authSlice';

const ADDRESS_COLUMN_WIDTH = 240;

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
      <span
        ref={textRef}
        className="block w-full min-w-0 truncate"
        style={{ maxWidth: ADDRESS_COLUMN_WIDTH }}
      >
        {address}
      </span>
    </Popover>
  );
};

const CorporateClients: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useUser();

  const currentPage = Number(searchParams.get('page') || DEFAULT_PAGE);
  const pageSize = Number(searchParams.get('size') || DEFAULT_PAGE_SIZE);
  const registrationFrom = searchParams.get('registrationFrom') || undefined;
  const registrationTo = searchParams.get('registrationTo') || undefined;
  const inn = searchParams.get('inn') || undefined;
  const ownerPhone = searchParams.get('ownerPhone') || undefined;
  const name = searchParams.get('name') || undefined;
  const cardNumber = searchParams.get('cardNumber') || undefined;

  const userPermissions = useAuthStore(state => state.permissions);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedClient, setSelectedClient] =
    useState<CorporateClientResponse | null>(null);

  const params: CorporateClientsParams = {
    inn,
    ownerPhone,
    name,
    cardNumber,
    page: currentPage,
    size: pageSize,
    registrationFrom,
    registrationTo,
    organizationId: user?.organizationId,
  };

  const {
    data: response,
    isLoading,
    mutate,
  } = useSWR<CorporateClientsPaginatedResponse>(
    ['corporate-clients', params],
    () => getCorporateClients(params),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      dedupingInterval: 5000,
    }
  );

  const corporateClients =
    response?.data.map(item => ({
      ...item,
      statusDisplay: t(`tables.${item.status}`),
    })) || [];
    
  const pagination = response
    ? {
        total: response.total,
        currentPage: response.page,
        pageSize: response.size,
        totalPages: response.totalPages,
        hasNext: response.hasNext,
        hasPrevious: response.hasPrevious,
      }
    : {
        total: 0,
        currentPage: DEFAULT_PAGE,
        pageSize: DEFAULT_PAGE_SIZE,
        totalPages: 0,
        hasNext: false,
        hasPrevious: false,
      };

  const handlePaginationChange = useCallback(
    (page: number, size: number) => {
      updateSearchParams(searchParams, setSearchParams, {
        page: String(page),
        size: String(size),
      });
    },
    [searchParams, setSearchParams]
  );

  const statusRender = getStatusTagRender(t);

  const columns = useMemo(
    () => [
      {
        title: t('corporateClients.name'),
        dataIndex: 'name',
        key: 'name',
        render: (text: string, record: CorporateClientResponse) =>
          text ? (
            <Link
              to={{
                pathname: '/marketing/corporate-clients/profile',
                search: `?clientId=${record.id}`,
              }}
              className="text-blue-500 hover:text-blue-700 font-semibold"
            >
              {text}
            </Link>
          ) : (
            '—'
          ),
      },
      {
        title: t('corporateClients.inn'),
        dataIndex: 'inn',
        key: 'inn',
        render: (value: string) => value || '—',
      },
      {
        title: t('corporateClients.address'),
        dataIndex: 'address',
        key: 'address',
        width: ADDRESS_COLUMN_WIDTH,
        onCell: () => ({
          style: { maxWidth: ADDRESS_COLUMN_WIDTH, overflow: 'hidden' },
        }),
        onHeaderCell: () => ({
          style: { maxWidth: ADDRESS_COLUMN_WIDTH },
        }),
        render: (value: string) => <AddressCell address={value || '—'} />,
      },
      {
        title: t('corporateClients.ownerPhone'),
        dataIndex: 'ownerPhone',
        key: 'ownerPhone',
        render: (value: string) => value || '—',
      },
      {
        title: t('corporateClients.dateRegistered'),
        dataIndex: 'dateRegistered',
        key: 'dateRegistered',
        render: (date: string) => {
          if (!date) return '—';
          return new Date(date).toLocaleDateString();
        },
      },
      {
        title: t('constants.status'),
        dataIndex: 'statusDisplay',
        key: 'status',
        render: statusRender,
      },
      {
        title: t('actions.actions'),
        key: 'actions',
        render: (_: any, record: CorporateClientResponse) => (
          <Can requiredPermissions={[{ action: 'delete', subject: 'LTYProgram' }]} userPermissions={userPermissions}>
            {allowed =>
              allowed ? (
                <Button
                  type="link"
                  onClick={() => {
                    setSelectedClient(record);
                    setDrawerOpen(true);
                  }}
                >
                  {t('actions.edit')}
                </Button>
              ) : (
                '—'
              )
            }
          </Can>
        ),
      }
    ],
    [t]
  );

  return (
    <>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between ms-12 md:ms-0">
        <div className="flex items-center space-x-2">
          <span className="text-xl sm:text-3xl font-normal text-text01">
            {t('routes.corporateClients')}
          </span>
        </div>
        <Can requiredPermissions={[{ action: 'delete', subject: 'LTYProgram' }]} userPermissions={userPermissions}>
          {allowed => allowed && (
            <Button
              onClick={() => {
                setSelectedClient(null);
                setDrawerOpen(true);
              }}
              className="btn-primary"
              icon={<PlusOutlined />}
            >
              {t('routes.create')}
            </Button>
          )}
        </Can>
      </div>

      <div className="mt-4">
        <CorporateClientFilters />
      </div>

      <div className="mt-4 flex flex-col min-h-screen">
        <Table
          columns={columns}
          dataSource={corporateClients}
          loading={isLoading}
          rowKey="id"
          scroll={{ x: 'max-content' }}
          locale={{ emptyText: t('table.noData') }}
          pagination={{
            current: pagination?.currentPage || currentPage,
            pageSize: pagination?.pageSize || pageSize,
            total: pagination?.total || 0,
            pageSizeOptions: ALL_PAGE_SIZES,
            showTotal: (total, range) => `${range[0]}–${range[1]} / ${total}`,
            onChange: handlePaginationChange,
          }}
        />
      </div>
      <CorporateClientDrawer
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setSelectedClient(null);
        }}
        client={selectedClient}
        onSuccess={() => {
          mutate();
        }}
      />
    </>
  );
};

export default CorporateClients;
