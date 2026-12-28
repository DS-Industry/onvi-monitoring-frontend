import React, { useState, useMemo, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { Button, Empty, Popconfirm, Popover, Table, Tag, Select } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import useSWR from 'swr';
import {
  getCardOperationsById,
  CardOperationOrderResponseDto,
  CardOperationEquaringResponseDto,
  updateOrderStatus,
  refundCardTopUp,
  OrderStatus,
  GetCardByIdResponse,
} from '@/services/api/marketing';
import { useToast } from '@/hooks/useToast';
import { ContractType } from '@/utils/constants';
import {
  ALL_PAGE_SIZES,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
} from '@/utils/constants';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import { getCurrencyRender, getDateRender } from '@/utils/tableUnits';

type CardOrdersTabProps = {
  card: GetCardByIdResponse;
  clientCards?: GetCardByIdResponse[];
  clientId?: number;
  loyaltyProgramId?: number;
};

type UnifiedRow = {
  key: string;
  kind: 'order' | 'equaring';
  orderId?: number;
  transactionId?: string | null;
  orderData?: Date;
  cardNumber?: string;
  posName?: string;
  deviceName?: string;
  deviceTypeName?: string;
  platform?: string;
  contractType?: ContractType;
  sumFull?: number;
  sumReal?: number;
  sumBonus?: number;
  sumDiscount?: number;
  sumCashback?: number;
  orderStatus?: OrderStatus;
  equaringId?: number;
  occurredAt?: Date;
  equaringType?: string;
  source?: string;
  amount?: number;
  balanceSnapshot?: number | null;
  currency?: string;
  paymentProvider?: string;
  providerPaymentId?: string | null;
  paymentStatus?: string | null;
  reason?: string | null;
  initiatedByUserName?: string | null;
  paidAmount?: number | null;
  canRefund?: boolean;
};

const REFUNDABLE_STATUSES = [
  OrderStatus.COMPLETED,
  OrderStatus.PAYED,
  OrderStatus.POS_PROCESSED,
];

const canRefundOrder = (status: OrderStatus) =>
  REFUNDABLE_STATUSES.includes(status as any);

const canRefundTopUp = (
  type?: string,
  source?: string,
  paymentStatus?: string | null
) =>
  type === 'TOP_UP' &&
  source === 'USER_PAYMENT' &&
  (paymentStatus === 'COMPLETED' || paymentStatus === 'PAYED');

const EMPTY_CELL = '—';
const COMMENT_COLUMN_WIDTH = 100;

const CommentCell: React.FC<{ comment: string }> = ({ comment }) => {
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
      onOpenChange={(nextOpen) => setOpen(nextOpen && isTruncated())}
      content={<div className="max-w-xs text-sm text-text01">{comment}</div>}
    >
      <span
        ref={textRef}
        className="block w-full min-w-0 truncate"
        style={{ maxWidth: COMMENT_COLUMN_WIDTH }}
      >
        {comment}
      </span>
    </Popover>
  );
};

const isBalanceDebit = (type?: string) => type === 'DECREASE';

const balanceOperationLabel = (
  type: string | undefined,
  t: (key: string) => string
) => {
  if (type === 'DECREASE') return t('marketing.decrease');
  if (type === 'REFUND') return t('marketing.refund');
  if (type === 'TOP_UP') return t('marketing.topUp');
  return t('marketing.equiringType');
};

const balanceOperationTagColor = (type?: string) => {
  if (type === 'DECREASE') return 'red';
  if (type === 'REFUND') return 'orange';
  return 'green';
};

const CardOrdersTab: React.FC<CardOrdersTabProps> = ({
  card,
  clientCards = [],
  loyaltyProgramId,
}) => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Number(searchParams.get('ordersPage') || DEFAULT_PAGE);
  const size = Number(searchParams.get('ordersSize') || DEFAULT_PAGE_SIZE);

  const filteredCards = useMemo(() => {
    if (!clientCards || clientCards.length === 0) {
      return [card];
    }
    if (!loyaltyProgramId) {
      return clientCards;
    }
    return clientCards.filter(
      (c) => c.cardTier?.ltyProgramId === loyaltyProgramId
    );
  }, [clientCards, loyaltyProgramId, card]);

  const defaultCardId = useMemo(() => {
    if (filteredCards.length === 0) return card.id;
    const found = filteredCards.find((c) => c.id === card.id);
    return found ? card.id : filteredCards[0].id;
  }, [filteredCards, card]);

  const [selectedCardId, setSelectedCardId] = useState<number>(defaultCardId);
  const [refundingKey, setRefundingKey] = useState<string | null>(null);

  const dateRender = getDateRender();
  const currencyRender = getCurrencyRender();

  const { data, isLoading, mutate } = useSWR(
    selectedCardId ? ['card-operations', selectedCardId, page, size] : null,
    () =>
      getCardOperationsById(selectedCardId, {
        page,
        size,
      }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const unifiedData: UnifiedRow[] = (data?.items || []).map((item) => {
    if (item.kind === 'order') {
      const order = item as CardOperationOrderResponseDto;
      return {
        key: `order-${order.id}`,
        kind: 'order',
        orderId: order.id,
        transactionId: order.transactionId,
        orderData: order.occurredAt,
        cardNumber: card.number,
        posName: order.carWashPosName || EMPTY_CELL,
        deviceName: order.carWashDeviceName || EMPTY_CELL,
        platform: order.platform,
        contractType: order.contractType as ContractType,
        sumFull: order.sumFull,
        sumReal: order.sumReal,
        sumBonus: order.sumBonus,
        sumDiscount: order.sumDiscount,
        sumCashback: order.sumCashback,
        orderStatus: order.orderStatus as OrderStatus,
        canRefund: canRefundOrder(order.orderStatus as OrderStatus),
      };
    } else {
      const equaring = item as CardOperationEquaringResponseDto;
      return {
        key: `equaring-${equaring.id}`,
        kind: 'equaring',
        equaringId: equaring.id,
        occurredAt: equaring.occurredAt,
        equaringType: equaring.type,
        source: equaring.source,
        amount: equaring.amount,
        balanceSnapshot: equaring.balanceSnapshot,
        currency: equaring.currency,
        paymentProvider: equaring.paymentProvider,
        providerPaymentId: equaring.providerPaymentId,
        paymentStatus: equaring.paymentStatus,
        reason: equaring.reason,
        initiatedByUserName: equaring.initiatedByUserName,
        paidAmount: equaring.paidAmount,
        cardNumber: card.number,
        canRefund: canRefundTopUp(
          equaring.type,
          equaring.source,
          equaring.paymentStatus
        ),
      };
    }
  });

  const refundErrorMessage = (error: unknown, fallback: string) => {
    const message = (error as { response?: { data?: { message?: unknown } } })
      ?.response?.data?.message;
    return typeof message === 'string' && message.trim() ? message : fallback;
  };

  const handleRefund = useCallback(
    async (orderId: number) => {
      const programId = card.cardTier?.ltyProgramId;
      if (!programId) {
        showToast(t('marketing.noLoyaltyProgram'), 'error');
        return;
      }
      setRefundingKey(`order-${orderId}`);
      try {
        await updateOrderStatus(programId, orderId, OrderStatus.REFUNDED);
        await mutate();
        showToast(t('marketingTransactions.refundSuccess'), 'success');
      } catch (e) {
        showToast(
          refundErrorMessage(e, t('marketingTransactions.refundError')),
          'error'
        );
      } finally {
        setRefundingKey(null);
      }
    },
    [card.cardTier?.ltyProgramId, mutate, showToast, t]
  );

  const handleRefundTopUp = useCallback(
    async (equaringId: number) => {
      setRefundingKey(`equaring-${equaringId}`);
      try {
        await refundCardTopUp(equaringId);
        await mutate();
        showToast(t('marketingTransactions.topUpRefundSuccess'), 'success');
      } catch (e) {
        await mutate();
        showToast(
          refundErrorMessage(e, t('marketingTransactions.cashierRefundError')),
          'error'
        );
      } finally {
        setRefundingKey(null);
      }
    },
    [mutate, showToast, t]
  );

  const handleCardChange = useCallback(
    (value: number) => {
      setSelectedCardId(value);
      updateSearchParams(searchParams, setSearchParams, {
        ordersPage: String(DEFAULT_PAGE),
        ordersSize: String(size),
      });
    },
    [searchParams, setSearchParams, size]
  );

  const handlePageChange = useCallback(
    (page: number, size: number) => {
      updateSearchParams(searchParams, setSearchParams, {
        ordersPage: String(page),
        ordersSize: String(size),
      });
    },
    [searchParams, setSearchParams]
  );

  const cardOptions = useMemo(() => {
    if (filteredCards.length === 0) {
      return [{ label: card.number, value: card.id }];
    }
    return filteredCards.map((c) => ({
      label: `${c.number}${c.cardTier ? ` (${c.cardTier.name})` : ''}`,
      value: c.id,
    }));
  }, [filteredCards, card]);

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

  const translatePaymentStatus = (status: string | null | undefined): string => {
    if (!status) return EMPTY_CELL;
    return t(`tables.${status}`, status);
  };

  const getOrderStatusBadgeColor = (status: string): 'error' | 'success' | 'warning' => {
    const s = (status || '').toUpperCase();
    if (['FAILED', 'CANCELED', 'ERROR'].includes(s)) return 'error';
    if (s === 'COMPLETED') return 'success';
    return 'warning';
  };

  const columns: ColumnsType<UnifiedRow> = [
    {
      title: t('marketingTransactions.columns.type'),
      key: 'kind',
      width: 120,
      render: (_, record) => {
        if (record.kind === 'order') {
          return <Tag color="blue">{t('marketing.orderType')}</Tag>;
        }
        return (
          <Tag color={balanceOperationTagColor(record.equaringType)}>
            {balanceOperationLabel(record.equaringType, t)}
          </Tag>
        );
      },
    },
    {
      title: t('marketingTransactions.columns.orderId'),
      key: 'id',
      width: 100,
      render: (_, record) => {
        if (record.kind === 'order') return `#${record.orderId}`;
        return `#${record.equaringId}`;
      },
    },
    {
      title: t('marketingTransactions.columns.transactionId'),
      key: 'transactionId',
      width: 200,
      render: (_, record) =>
        record.kind === 'order' ? record.transactionId || EMPTY_CELL : EMPTY_CELL,
    },
    {
      title: t('marketingTransactions.columns.orderDate'),
      key: 'occurredAt',
      width: 160,
      render: (_, record) => {
        const date = record.kind === 'order' ? record.orderData : record.occurredAt;
        return date ? dateRender(date.toString()) : EMPTY_CELL;
      },
    },
    {
      title: t('marketingTransactions.columns.client'),
      key: 'client',
      width: 180,
      render: (_, record) => {
        if (record.kind === 'order') {
          return card.client?.name || EMPTY_CELL;
        }
        return record.initiatedByUserName || EMPTY_CELL;
      },
    },
    {
      title: t('marketingTransactions.columns.card'),
      key: 'card',
      width: 120,
      render: () => card.number || EMPTY_CELL,
    },
    {
      title: t('marketingTransactions.columns.pos'),
      key: 'pos',
      width: 120,
      render: (_, record) => (record.kind === 'order' ? record.posName || EMPTY_CELL : EMPTY_CELL),
    },
    {
      title: t('marketingTransactions.columns.device'),
      key: 'device',
      width: 180,
      render: (_, record) => {
        if (record.kind === 'order') {
          return (
            <div>
              <div>{record.deviceName}</div>
              <div className="text-text02 text-sm">
                {record.deviceTypeName || EMPTY_CELL}
              </div>
            </div>
          );
        }
        return EMPTY_CELL;
      },
    },
    {
      title: t('marketingTransactions.columns.platform'),
      key: 'platform',
      width: 100,
      render: (_, record) => (record.kind === 'order' ? record.platform || EMPTY_CELL : EMPTY_CELL),
    },
    {
      title: t('marketingTransactions.columns.contractType'),
      key: 'contractType',
      width: 120,
      render: (_, record) =>
        record.kind === 'order' && record.contractType
          ? translateContractType(record.contractType)
          : EMPTY_CELL,
    },
    {
      title: t('marketingTransactions.columns.comment'),
      key: 'comment',
      width: COMMENT_COLUMN_WIDTH,
      ellipsis: true,
      
      render: (_, record) => {
        const comment = record.kind === 'equaring' ? record.reason?.trim() : '';
        if (!comment) return EMPTY_CELL;
        return <CommentCell comment={comment} />;
      },
    },
    {
      title: t('marketingTransactions.full'),
      key: 'sumFull',
      width: 120,
      align: 'right',
      render: (_, record) => {
        if (record.kind === 'order') return currencyRender(record.sumFull || 0);
        const amount = record.amount || 0;
        return currencyRender(isBalanceDebit(record.equaringType) ? -amount : amount);
      },
    },
    {
      title: t('marketingTransactions.real'),
      key: 'sumReal',
      width: 120,
      align: 'right',
      render: (_, record) => {
        if (record.kind === 'order') return currencyRender(record.sumReal || 0);
        if (record.paidAmount != null) return currencyRender(record.paidAmount);
        return EMPTY_CELL;
      },
    },
    {
      title: t('marketingTransactions.columns.bonuses'),
      key: 'bonuses',
      width: 150,
      render: (_, record) => {
        if (record.kind === 'order') {
          return (
            <div>
              <div>{t('marketingTransactions.bonuses')}: {record.sumBonus ?? 0}</div>
              <div>{t('marketingTransactions.discount')}: {currencyRender(record.sumDiscount || 0)}</div>
              <div>{t('marketingTransactions.cashback')}: {currencyRender(record.sumCashback || 0)}</div>
            </div>
          );
        }
        return EMPTY_CELL;
      },
    },
    {
      title: t('marketingTransactions.columns.statuses'),
      key: 'status',
      width: 160,
      render: (_, record) => {
        if (record.kind === 'order') {
          return (
            <Tag color={getOrderStatusBadgeColor(record.orderStatus || '')}>
              {translateOrderStatus(record.orderStatus || '')}
            </Tag>
          );
        }
        return (
          <Tag
            color={
              record.paymentStatus === 'COMPLETED'
                ? 'success'
                : record.paymentStatus === 'REFUNDED'
                  ? 'orange'
                  : record.paymentStatus === 'PAYMENT_PROCESSING'
                    ? 'processing'
                    : 'warning'
            }
          >
            {translatePaymentStatus(record.paymentStatus)}
          </Tag>
        );
      },
    },
    {
      title: t('constants.actions'),
      key: 'actions',
      width: 120,
      render: (_, record) => {
        if (record.kind === 'order' && record.canRefund && record.orderId) {
          return (
            <Popconfirm
              title={t('marketingTransactions.confirmRefund')}
              onConfirm={() => handleRefund(record.orderId!)}
              okText={t('marketingTransactions.refund')}
              okType="danger"
              cancelText={t('common.cancel')}
            >
              <Button
                danger
                size="small"
                loading={refundingKey === `order-${record.orderId}`}
                onClick={(e) => e.stopPropagation()}
              >
                {t('marketingTransactions.refund')}
              </Button>
            </Popconfirm>
          );
        }
        if (record.kind === 'equaring' && record.canRefund && record.equaringId) {
          return (
            <Popconfirm
              title={t('marketingTransactions.confirmTopUpRefund')}
              onConfirm={() => handleRefundTopUp(record.equaringId!)}
              okText={t('marketingTransactions.refund')}
              okType="danger"
              cancelText={t('common.cancel')}
            >
              <Button
                danger
                size="small"
                loading={refundingKey === `equaring-${record.equaringId}`}
                onClick={(e) => e.stopPropagation()}
              >
                {t('marketingTransactions.refund')}
              </Button>
            </Popconfirm>
          );
        }
        return EMPTY_CELL;
      },
    },
  ];

  if (!card.client) {
    return (
      <div className="py-10">
        <Empty description={t('marketing.noClientAttached')} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-sm text-text02">{t('marketing.selectCard')}</span>
          <Select
            className="w-64"
            value={selectedCardId}
            onChange={handleCardChange}
            options={cardOptions}
            loading={false}
          />
        </div>
      </div>

      <Table<UnifiedRow>
        dataSource={unifiedData}
        columns={columns}
        rowKey="key"
        loading={isLoading}
        locale={{ emptyText: t('table.noData') }}
        scroll={{ x: 'max-content' }}
        pagination={{
          current: page,
          pageSize: size,
          total: data?.total || 0,
          showSizeChanger: true,
          pageSizeOptions: ALL_PAGE_SIZES,
          showTotal: (total, range) =>
            `${range[0]}-${range[1]} ${t('marketingTransactions.of')} ${total} ${t('marketingTransactions.transactions')}`,
          onChange: handlePageChange,
          onShowSizeChange: handlePageChange,
        }}
      />
    </div>
  );
};

export default CardOrdersTab;
