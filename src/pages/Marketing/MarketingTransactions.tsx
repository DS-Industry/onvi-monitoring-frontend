import React, { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Select, Table, Input, Tag, Button, Popconfirm } from 'antd';
import type { ColumnsType, TableProps } from 'antd/es/table';
import useSWR from 'swr';
import { getLoyaltyPrograms, getLoyaltyProgramOrders, updateOrderStatus, SignOper, OrderItem, OrderStatus } from '@/services/api/marketing';
import { useUser } from '@/hooks/useUserStore';
import { useToast } from '@/hooks/useToast';
import { ContractType } from '@/utils/constants';
import GeneralFilters from '@/components/ui/Filter/GeneralFilters';
import { SearchOutlined } from '@ant-design/icons';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import { ALL_PAGE_SIZES, DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from '@/utils/constants';
import { debounce } from 'lodash';
import { getCurrencyRender, getDateRender } from '@/utils/tableUnits';

interface ExpandedRowData {
  id: number;
  operDate: string;
  loadDate: string;
  typeName: string;
  signOper: SignOper | string;
  sum: number;
  comment: string | null;
}

const REFUNDABLE_STATUSES = [
  OrderStatus.COMPLETED,
  OrderStatus.PAYED,
  OrderStatus.POS_PROCESSED,
] as const;

const canRefundOrder = (status: OrderStatus) =>
  REFUNDABLE_STATUSES.includes(status as typeof REFUNDABLE_STATUSES[number]);

const MarketingTransactions: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useUser();
  const { showToast } = useToast();
  const [selectedLoyaltyProgram, setSelectedLoyaltyProgram] = useState<number | undefined>(undefined);
  const [expandedRowKeys, setExpandedRowKeys] = useState<number[]>([]);
  const [refundingOrderId, setRefundingOrderId] = useState<number | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchValue, setSearchValue] = useState<string>(searchParams.get('search') || '');

  const currentPage = Number(searchParams.get('page') || DEFAULT_PAGE);
  const pageSize = Number(searchParams.get('size') || DEFAULT_PAGE_SIZE);
  const posId = Number(searchParams.get('posId')) || undefined;
  const orderStatusParam = searchParams.get('orderStatus');
  const effectiveOrderStatus = orderStatusParam === 'ALL' ? undefined : orderStatusParam || undefined;
  const sortOrderParam = searchParams.get('sortOrder');
  const sortOrder =
    sortOrderParam === 'asc' || sortOrderParam === 'desc'
      ? sortOrderParam
      : undefined;

  const dateRender = getDateRender();
  const currencyRender = getCurrencyRender();

  const orderStatusOptions = [
    { label: t('constants.all'), value: 'ALL' },
    { label: t('marketingTransactions.statuses.created'), value: OrderStatus.CREATED },
    { label: t('marketingTransactions.statuses.completed'), value: OrderStatus.COMPLETED },
    { label: t('marketingTransactions.statuses.canceled'), value: OrderStatus.CANCELED },
    { label: t('marketingTransactions.statuses.freeProcessing'), value: OrderStatus.FREE_PROCESSING },
    { label: t('marketingTransactions.statuses.payed'), value: OrderStatus.PAYED },
    { label: t('marketingTransactions.statuses.failed'), value: OrderStatus.FAILED },
    { label: t('marketingTransactions.statuses.posProcessed'), value: OrderStatus.POS_PROCESSED },
    { label: t('marketingTransactions.statuses.paymentProcessing'), value: OrderStatus.PAYMENT_PROCESSING },
    { label: t('marketingTransactions.statuses.waitingPayment'), value: OrderStatus.WAITING_PAYMENT },
    { label: t('marketingTransactions.statuses.refunded'), value: OrderStatus.REFUNDED },
  ];

  const debouncedSearch = useCallback(
    debounce((value: string) => {
      updateSearchParams(searchParams, setSearchParams, {
        search: value || undefined,
        page: '1',
      });
    }, 500),
    [searchParams, setSearchParams]
  );

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);
    debouncedSearch(value);
  };

  const handleOrderStatusChange = (value: string) => {
    updateSearchParams(searchParams, setSearchParams, {
      orderStatus: value === 'ALL' ? 'ALL' : value || undefined,
      page: '1',
    });
  };

  const { data: loyaltyProgramsData, isLoading: programsLoading } = useSWR(
    user.organizationId ? ['get-loyalty-programs', user.organizationId] : null,
    () => getLoyaltyPrograms(user.organizationId!),
    { revalidateOnFocus: false, revalidateOnReconnect: false }
  );

  const { data: ordersData, isLoading: ordersLoading, mutate: mutateOrders } = useSWR(
    selectedLoyaltyProgram ? [
      'get-loyalty-program-orders',
      selectedLoyaltyProgram,
      currentPage,
      pageSize,
      searchParams.get('search'),
      posId,
      effectiveOrderStatus,
      sortOrder,
    ] : null,
    () => getLoyaltyProgramOrders(
      selectedLoyaltyProgram!,
      {
        page: currentPage,
        size: pageSize,
        search: searchParams.get('search') || undefined,
        posId,
        orderStatus: effectiveOrderStatus,
        ...(sortOrder ? { sortOrder } : {}),
      }
    ),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const handleLoyaltyProgramChange = (value: number | undefined) => {
    setSelectedLoyaltyProgram(value);
    setExpandedRowKeys([]);
    setSearchValue('');
    updateSearchParams(searchParams, setSearchParams, {
      page: String(DEFAULT_PAGE),
      search: undefined,
      orderStatus: undefined,
      sortOrder: undefined,
    });
  };

  const handlePageChange = (page: number, size: number) => {
    updateSearchParams(searchParams, setSearchParams, {
      page: String(page),
      size: String(size),
    });
    setExpandedRowKeys([]);
  };

  const handleTableChange: TableProps<OrderItem>['onChange'] = (
    _pagination,
    _filters,
    sorter,
    extra
  ) => {
    if (extra.action !== 'sort') {
      return;
    }

    const currentSorter = Array.isArray(sorter) ? sorter[0] : sorter;
    const nextSortOrder =
      currentSorter?.order === 'ascend'
        ? 'asc'
        : currentSorter?.order === 'descend'
          ? 'desc'
          : undefined;

    if (nextSortOrder === sortOrder) {
      return;
    }

    updateSearchParams(searchParams, setSearchParams, {
      sortOrder: nextSortOrder,
      page: String(DEFAULT_PAGE),
    });
    setExpandedRowKeys([]);
  };

  const handleRowClick = (record: OrderItem) => {
    const orderId = record.id;
    if (expandedRowKeys.includes(orderId)) {
      setExpandedRowKeys(expandedRowKeys.filter(id => id !== orderId));
    } else {
      setExpandedRowKeys([...expandedRowKeys, orderId]);
    }
  };

  const handleRefund = async (orderId: number) => {
    if (!selectedLoyaltyProgram) return;
    setRefundingOrderId(orderId);
    try {
      await updateOrderStatus(selectedLoyaltyProgram, orderId, OrderStatus.REFUNDED);
      await mutateOrders();
      showToast(t('marketingTransactions.refundSuccess'), 'success');
    } finally {
      setRefundingOrderId(null);
    }
  };

  const translateContractType = (contractType: ContractType): string => {
    switch (contractType) {
      case ContractType.INDIVIDUAL:
        return t('marketingTransactions.contractType.individual');
      case ContractType.CORPORATE:
        return t('marketingTransactions.contractType.corporate');
      default:
        return contractType;
    }
  };

  const translateSignOper = (signOper: SignOper): string => {
    switch (signOper) {
      case SignOper.REPLENISHMENT:
        return t('marketingTransactions.signOper.replenishment');
      case SignOper.DEDUCTION:
        return t('marketingTransactions.signOper.deduction');
      default:
        return signOper;
    }
  };

  const getExpandedData = (order: OrderItem): ExpandedRowData[] => {
    if (!order.bonusOpers || order.bonusOpers.length === 0) {
      return [];
    }

    return order.bonusOpers.map(oper => ({
      id: oper.id,
      operDate: dateRender(oper.operDate.toString()),
      loadDate: dateRender(oper.loadDate.toString()),
      typeName: oper.type?.name || '—',
      signOper: oper.type?.signOper || '—',
      sum: oper.sum,
      comment: oper.comment,
    }));
  };

  const getOrderStatusBadgeColor = (status: string): 'error' | 'success' | 'warning' => {
    const s = (status || '').toUpperCase();
    if (['FAILED', 'CANCELED', 'ERROR'].includes(s)) return 'error';
    if (s === 'COMPLETED') return 'success';
    return 'warning';
  };

  const translateOrderStatus = (status: OrderStatus | string): string => {
    switch (status) {
      case OrderStatus.COMPLETED:
        return t('marketingTransactions.statuses.completed');
      case OrderStatus.CREATED:
        return t('marketingTransactions.statuses.created');
      case OrderStatus.CANCELED:
        return t('marketingTransactions.statuses.canceled');
      case OrderStatus.FREE_PROCESSING:
        return t('marketingTransactions.statuses.freeProcessing');
      case OrderStatus.PAYED:
        return t('marketingTransactions.statuses.payed');
      case OrderStatus.FAILED:
        return t('marketingTransactions.statuses.failed');
      case OrderStatus.POS_PROCESSED:
        return t('marketingTransactions.statuses.posProcessed');
      case OrderStatus.PAYMENT_PROCESSING:
        return t('marketingTransactions.statuses.paymentProcessing');
      case OrderStatus.WAITING_PAYMENT:
        return t('marketingTransactions.statuses.waitingPayment');
      case OrderStatus.REFUNDED:
        return t('marketingTransactions.statuses.refunded');
      default:
        return status;
    }
  };

  const mainColumns: ColumnsType<OrderItem> = [
    {
      title: t('marketingTransactions.columns.orderId'),
      dataIndex: 'id',
      key: 'id',
      width: 80,
      fixed: 'left',
      render: (id: number) => `#${id}`,
    },
    {
      title: t('marketingTransactions.columns.transactionId'),
      dataIndex: 'transactionId',
      key: 'transactionId',
      width: 200,
      fixed: 'left',
      render: (transactionId: string | null) => transactionId || '—',
    },
    {
      title: t('marketingTransactions.columns.card'),
      key: 'card',
      width: 120,
      fixed: 'left',
      render: (_, record) => {
        if (!record.card) return '—';
        return (
          <span
            role="button"
            tabIndex={0}
            className="cursor-pointer text-primary02 hover:underline"
            onClick={e => {
              e.stopPropagation();
              navigate(`/marketing/cards/card/${record.card!.id}?from=orders`);
            }}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.stopPropagation();
                navigate(`/marketing/cards/card/${record.card!.id}?from=orders`);
              }
            }}
          >
            {record.card.number || '—'}
          </span>
        );
      },
    },
    {
      title: t('marketingTransactions.columns.orderDate'),
      dataIndex: 'orderData',
      key: 'orderData',
      width: 140,
      sorter: true,
      sortOrder:
        sortOrder === 'asc' ? 'ascend' : sortOrder === 'desc' ? 'descend' : null,
      sortDirections: ['descend', 'ascend'],
      render: getDateRender(),
    },
    {
      title: t('marketingTransactions.columns.client'),
      key: 'client',
      width: 180,
      render: (_, record) => {
        if (!record.client) return '—';
        return (
          <div
            role="button"
            tabIndex={0}
            className="cursor-pointer text-primary02 hover:underline"
            onClick={e => {
              e.stopPropagation();
              navigate(`/marketing/clients/profile?userId=${record.client!.id}&from=orders`);
            }}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.stopPropagation();
                navigate(`/marketing/clients/profile?userId=${record.client!.id}&from=orders`);
              }
            }}
          >
            <div>{record.client.name || '—'}</div>
            <div className="text-text02 text-sm">{record.client.phone || '—'}</div>
          </div>
        );
      },
    },
    {
      title: t('marketingTransactions.columns.pos'),
      key: 'pos',
      width: 120,
      render: (_, record) => {
        if (!record.pos) return '—';
        return record.pos.name || '—';
      },
    },
    {
      title: t('marketingTransactions.columns.device'),
      key: 'device',
      width: 180,
      render: (_, record) => {
        if (!record.device) return '—';
        return (
          <div>
            <div>{record.device.name || '—'}</div>
            <div className="text-text02 text-sm">
              {record.device.carWashDeviceType?.name || '—'}
            </div>
          </div>
        );
      },
    },
    {
      title: t('marketingTransactions.columns.platform'),
      dataIndex: 'platform',
      key: 'platform',
      width: 100,
      render: (value: string) => value || '—',
    },
    {
      title: t('marketingTransactions.columns.contractType'),
      dataIndex: 'contractType',
      key: 'contractType',
      width: 120,
      render: (contractType: ContractType) =>
        contractType ? translateContractType(contractType) : '—',
    },
    {
      title: t('marketingTransactions.full'),
      dataIndex: 'sumFull',
      key: 'sumFull',
      width: 120,
      render: (sum: number) => currencyRender(sum),
    },
    {
      title: t('marketingTransactions.real'),
      dataIndex: 'sumReal',
      key: 'sumReal',
      width: 120,
      render: (sum: number) => currencyRender(sum),
    },
    {
      title: t('marketingTransactions.columns.bonuses'),
      key: 'bonuses',
      width: 150,
      render: (_, record) => (
        <div>
          <div>{t('marketingTransactions.bonuses')}: {record.sumBonus}</div>
          <div>{t('marketingTransactions.discount')}: {currencyRender(record.sumDiscount)}</div>
          <div>{t('marketingTransactions.cashback')}: {currencyRender(record.sumCashback)}</div>
        </div>
      ),
    },
    {
      title: t('marketingTransactions.columns.statuses'),
      key: 'statuses',
      width: 150,
      render: (_, record) => (
        <Tag color={getOrderStatusBadgeColor(record.orderStatus)}>
          {translateOrderStatus(record.orderStatus)}
        </Tag>
      ),
    },
    {
      title: t('constants.actions'),
      key: 'actions',
      width: 120,
      render: (_, record) =>
        canRefundOrder(record.orderStatus) ? (
          <Popconfirm
            title={t('marketingTransactions.confirmRefund')}
            onConfirm={() => handleRefund(record.id)}
            okText={t('marketingTransactions.refund')}
            okType="danger"
            cancelText={t('common.cancel')}
            onCancel={e => e?.stopPropagation()}
          >
            <Button
              danger
              size="small"
              loading={refundingOrderId === record.id}
              onClick={e => e.stopPropagation()}
            >
              {t('marketingTransactions.refund')}
            </Button>
          </Popconfirm>
        ) : (
          '—'
        ),
    },
  ];

  const expandedColumns: ColumnsType<ExpandedRowData> = [
    {
      title: t('marketingTransactions.expandedColumns.operationId'),
      dataIndex: 'id',
      key: 'id',
      width: 80,
    },
    {
      title: t('marketingTransactions.expandedColumns.operationDate'),
      dataIndex: 'operDate',
      key: 'operDate',
      width: 140,
    },
    {
      title: t('marketingTransactions.expandedColumns.loadDate'),
      dataIndex: 'loadDate',
      key: 'loadDate',
      width: 140,
    },
    {
      title: t('marketingTransactions.expandedColumns.operationType'),
      dataIndex: 'typeName',
      key: 'typeName',
      width: 120,
    },
    {
      title: t('marketingTransactions.expandedColumns.operationSign'),
      dataIndex: 'signOper',
      key: 'signOper',
      width: 120,
      render: (signOper: SignOper | string) =>
        !signOper || signOper === '—'
          ? '—'
          : translateSignOper(signOper as SignOper),
    },
    {
      title: t('marketingTransactions.expandedColumns.amount'),
      dataIndex: 'sum',
      key: 'sum',
      width: 100,
      render: getCurrencyRender(),
    },
    {
      title: t('marketingTransactions.expandedColumns.comment'),
      dataIndex: 'comment',
      key: 'comment',
      width: 200,
      render: (comment: string | null) => comment || '—',
    },
  ];

  const expandedRowRender = (record: OrderItem) => {
    const expandedData = getExpandedData(record);

    if (expandedData.length === 0) {
      return (
        <div style={{ margin: 0, padding: '16px 40px' }}>
          <div className="text-text02 text-center">{t('marketingTransactions.noBonusOperations')}</div>
        </div>
      );
    }

    return (
      <div style={{ margin: 0, padding: '16px 40px' }}>
        <div className="font-semibold text-text01 mb-2">{t('marketingTransactions.bonusOperations')}:</div>
        <Table
          columns={expandedColumns}
          dataSource={expandedData}
          rowKey="id"
          pagination={false}
          size="small"
          bordered
        />
      </div>
    );
  };

  return (
    <>
      <div className="ml-12 md:ml-0 mb-5 xs:flex xs:items-start xs:justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-xl sm:text-3xl font-normal text-text01">
            {t('routes.marketingTransactions')}
          </span>
        </div>

        {user.organizationId && (
          <div className="mt-4 flex min-w-0 max-w-full flex-col gap-1 xs:mt-0 md:flex-row md:items-center md:gap-0">
            <label className="block shrink-0 text-sm font-medium text-gray-700 mr-2">
              {t('marketing.loyaltyProgram')}
            </label>
            <Select
              className="w-full min-w-64 max-w-full md:!w-max md:max-w-none [&_.ant-select-selection-item]:!flex-none [&_.ant-select-selection-item]:overflow-visible [&_.ant-select-selection-item]:whitespace-nowrap [&_.ant-select-selection-placeholder]:overflow-visible [&_.ant-select-selection-placeholder]:whitespace-nowrap"
              popupMatchSelectWidth={false}
              placeholder={t('marketing.selectLoyaltyProgram')}
              value={selectedLoyaltyProgram}
              onChange={handleLoyaltyProgramChange}
              loading={programsLoading}
              options={loyaltyProgramsData?.map(program => ({
                label: program.props.name,
                value: program.props.id,
              }))}
              allowClear
            />
          </div>
        )}
      </div>

      {selectedLoyaltyProgram && (
        <GeneralFilters count={ordersData?.orders?.length || 0} display={['pos']}>
          <div>
            <div className="text-sm text-text02 mb-1">
              {t('constants.status')}
            </div>
            <Select
              allowClear={false}
              placeholder={t('marketingTransactions.allStatuses')}
              className="w-full sm:w-80"
              value={orderStatusParam || 'ALL'}
              onChange={handleOrderStatusChange}
              options={orderStatusOptions}
            />
          </div>

          <div>
            <div className="text-sm text-text02 mb-1">
              {t('marketingTransactions.searchLabel')}
            </div>
            <Input
              placeholder={t('filters.search.placeholder')}
              prefix={<SearchOutlined />}
              value={searchValue}
              onChange={handleSearchChange}
              allowClear
              className="w-full sm:w-80"
            />
          </div>
        </GeneralFilters>
      )}

      <div className="mt-4 flex flex-col min-h-screen">
        {selectedLoyaltyProgram ? (
          <div className="bg-background05 rounded-lg p-4">
            <Table
              dataSource={ordersData?.orders?.map(order => ({ ...order, key: order.id })) || []}
              columns={mainColumns}
              rowKey="id"
              loading={ordersLoading}
              expandable={{
                fixed: true,
                expandedRowRender: (record) => expandedRowRender(record),
                expandedRowKeys,
                onExpand: (expanded, record) => {
                  if (expanded) {
                    setExpandedRowKeys([...expandedRowKeys, record.id]);
                  } else {
                    setExpandedRowKeys(expandedRowKeys.filter(id => id !== record.id));
                  }
                },
                rowExpandable: () => true,
              }}
              onRow={(record) => ({
                onClick: () => handleRowClick(record),
                style: { cursor: 'pointer' },
              })}
              scroll={{ x: 'max-content' }}
              onChange={handleTableChange}
              pagination={{
                current: currentPage,
                pageSize: pageSize,
                total: ordersData?.total || 0,
                showSizeChanger: true,
                pageSizeOptions: ALL_PAGE_SIZES,
                showTotal: (total, range) =>
                  `${range[0]}-${range[1]} ${t('marketingTransactions.of')} ${total} ${t('marketingTransactions.transactions')}`,
                onChange: handlePageChange,
                onShowSizeChange: handlePageChange,
              }}
            />
          </div>
        ) : (
          <div className="p-4 bg-background05 rounded-lg">
            <p className="text-text02">
              {t('marketing.selectProgramToViewTransactions')}
            </p>
          </div>
        )}
      </div>
    </>
  );
};

export default MarketingTransactions;