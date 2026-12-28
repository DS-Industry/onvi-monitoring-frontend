import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatPaginationTotal } from '@/utils/paginationTotal';
import useSWR from 'swr';
import { getPoses, getWorkers } from '@/services/api/equipment';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { getCollections } from '@/services/api/finance';
import dayjs from 'dayjs';
import {
  ALL_PAGE_SIZES,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
} from '@/utils/constants';
import GeneralFilters from '@/components/ui/Filter/GeneralFilters';
import { Table, Button } from 'antd';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import { useColumnSelector } from '@/hooks/useTableColumnSelector';
import ColumnSelector from '@/components/ui/Table/ColumnSelector';
import { ColumnsType } from 'antd/es/table';
import { getCurrencyRender, getShortageToneClass, getStatusTagRender } from '@/utils/tableUnits';
import { PlusOutlined } from '@ant-design/icons';
import { useUser } from '@/hooks/useUserStore';

type CashCollectionLevel = {
  id: number;
  posId: number;
  oldCashCollectionDate: Date;
  cashCollectionDate: Date;
  sumFact: number;
  sumCard: number;
  sumVirtual: number;
  profit: number;
  status: string;
  shortage: number;
  createdAt: Date;
  updatedAt: Date;
  createdById: number;
  updatedById: number;
  cashCollectionDeviceType: {
    typeName: string;
    typeShortage: number;
  }[];
  [key: string]: unknown; // Allow dynamic keys for collection columns
};

const Collection: React.FC = () => {
  const { t } = useTranslation();
  const allCategoriesText = t('warehouse.all');
  const navigate = useNavigate();

  const today = dayjs().toDate();
  const formattedDate = today.toISOString().slice(0, 10);

  const [searchParams, setSearchParams] = useSearchParams();

  const currentPage = Number(searchParams.get('page') || DEFAULT_PAGE);
  const pageSize = Number(searchParams.get('size') || DEFAULT_PAGE_SIZE);
  const posId = Number(searchParams.get('posId')) || undefined;
  const dateStart =
    searchParams.get('dateStart') ?? dayjs(`${formattedDate} 00:00`).toDate();

  const dateEnd =
    searchParams.get('dateEnd') ?? dayjs(`${formattedDate} 23:59`).toDate();

  const cityParam = Number(searchParams.get('city')) || undefined;
  const user = useUser();

  const renderCurrency = getCurrencyRender();
  const renderStatus = getStatusTagRender(t);

  const filterParams = useMemo(
    () => ({
      dateStart: dayjs(dateStart || `${formattedDate} 00:00`).toDate(),
      dateEnd: dayjs(dateEnd?.toString() || `${formattedDate} 23:59`).toDate(),
      posId: posId,
      page: currentPage,
      size: pageSize,
      placementId: cityParam,
      organizationId: user.organizationId,
    }),
    [dateStart, dateEnd, posId, currentPage, pageSize, formattedDate, cityParam, user.organizationId]
  );

  const swrKey = `get-collections-${filterParams.posId}-${filterParams.dateStart}-${filterParams.dateEnd}-${filterParams.page}-${filterParams.size}-${filterParams.placementId}-${filterParams.organizationId}`;

  const [totalCollectionsCount, setTotalCollectionsCount] = useState(0);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  const { data: collectionsData, isLoading: collectionsLoading } = useSWR(
    swrKey,
    () =>
      getCollections(filterParams)
        .then(data => {
          setTotalCollectionsCount(data.totalCount || 0);
          const sorted = [...(data.cashCollectionsData ?? [])].sort(
            (a, b) => a.id - b.id
          );

          return sorted;
        })
        .finally(() => {
          setIsInitialLoading(false);
        }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const { data: posData } = useSWR(
    [`get-pos`, cityParam],
    () => getPoses({ placementId: cityParam }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const { data: workerData } = useSWR(
    user.organizationId ? [`get-worker`, user.organizationId] : null,
    () => getWorkers(user.organizationId!),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const poses: { name: string; value: number | string }[] = useMemo(() => {
    const mappedPoses =
      posData?.map(item => ({ name: item.name, value: item.id })) || [];
    const posesAllObj = {
      name: allCategoriesText,
      value: '*',
    };
    return [posesAllObj, ...mappedPoses];
  }, [posData, allCategoriesText]);

  const baseColumns = useMemo(
    () => [
      {
        title: t('finance.no'),
        dataIndex: 'id',
        key: 'id',
      },
      {
        title: t('marketing.carWashBranch'),
        dataIndex: 'posName',
        key: 'posName',
        render: (text: string, record: { id: number; status: string; posId: number }) => {
          return (
            <Link
              to={{
                pathname: '/finance/collection/creation',
                search: `?id=${record.id}&status=${record.status}&posId=${record.posId}`,
              }}
              state={{ referrer: searchParams.toString() }}
              className="text-blue-500 hover:text-blue-700 font-semibold"
            >
              {text}
            </Link>
          );
        },
      },
      {
        title: t('marketing.period'),
        dataIndex: 'period',
        key: 'period',
        render: (_, record: CashCollectionLevel) => {
          return (
            <div>
              {dayjs(record.oldCashCollectionDate).format('DD-MM-YYYY HH:mm:ss')} -{' '}
              {dayjs(record.cashCollectionDate).format('DD-MM-YYYY HH:mm:ss')}
            </div>
          );
        },
      },
      {
        title: t('table.headers.status'),
        dataIndex: 'status',
        key: 'status',
        render: renderStatus,
      },
      {
        title: t('routes.collection'),
        dataIndex: 'sumFact',
        key: 'sumFact',
        render: renderCurrency,
      },
      {
        title: t('finance.amt'),
        dataIndex: 'sumCard',
        key: 'sumCard',
        render: renderCurrency,
      },
      {
        title: t('finance.cash'),
        dataIndex: 'sumVirtual',
        key: 'sumVirtual',
        render: renderCurrency,
      },
      {
        title: t('indicators.profit'),
        dataIndex: 'profit',
        key: 'profit',
        render: renderCurrency,
      },
      {
        title: t('finance.short'),
        dataIndex: 'shortage',
        key: 'shortage',
        render: (value: number) => (
          <span className={getShortageToneClass(value)}>{renderCurrency(value)}</span>
        ),
      },
      {
        title: t('table.headers.created'),
        dataIndex: 'createdByName',
        key: 'createdByName',
      },
    ],
    [t, renderCurrency, renderStatus, searchParams]
  );

  const { columns, transformedData } = useMemo(() => {
    if (!collectionsData?.length)
      return { columns: baseColumns, transformedData: collectionsData };

    const dynamicColumns: {
      title: string;
      dataIndex: string;
      key: string;
      render: (value: number | undefined) => React.ReactNode;
    }[] = [];

    const workerMap = new Map<number, { id: number; name: string; surname: string }>();
    workerData?.forEach(work => workerMap.set(work.id, work));

    const typeNames: string[] = [];
    collectionsData.forEach(item => {
      item.cashCollectionDeviceType?.forEach((deviceType, index) => {
        const typeName = deviceType.typeName || `Склад ${index + 1}`;
        if (!typeNames.includes(typeName)) {
          typeNames.push(typeName);
        }
      });
    });

    typeNames.forEach((typeName, index) => {
      const columnKey = `collection_${index}`;
      dynamicColumns.push({
        title: typeName,
        dataIndex: columnKey,
        key: columnKey,
        render: (value: number | undefined) =>
          value == null ? '—' : (
            <span className={getShortageToneClass(value)}>{value}</span>
          ),
      });
    });

    const transformedData = collectionsData.map(item => {
      const creator = workerMap.get(item.createdById);
      const transformed: CashCollectionLevel & { parsedPeriod: Date } = {
        ...item,
        posName: poses.find(pos => pos.value === item.posId)?.name || '',
        status: t(`tables.${item.status}`),
        parsedPeriod: dayjs(item.oldCashCollectionDate).toDate(),
        createdByName: creator ? `${creator.name} ${creator.surname}` : '—',
      };

      const shortageByType = new Map<string, number>();
      item.cashCollectionDeviceType?.forEach((deviceType, index) => {
        const typeName = deviceType.typeName || `Склад ${index + 1}`;
        shortageByType.set(typeName, deviceType.typeShortage ?? 0);
      });

      typeNames.forEach((typeName, index) => {
        if (shortageByType.has(typeName)) {
          transformed[`collection_${index}`] = shortageByType.get(typeName);
        }
      });

      return transformed;
    });
    const sortedData = transformedData.sort(
      (a, b) => (b.parsedPeriod as Date).getTime() - (a.parsedPeriod as Date).getTime()
    );

    return {
      columns: [...baseColumns, ...dynamicColumns] as ColumnsType<CashCollectionLevel>,
      transformedData: sortedData,
    };
  }, [collectionsData, baseColumns, poses, t, workerData]);

  const { checkedList, setCheckedList, options, visibleColumns } = useColumnSelector(
    columns,
    'collections-table-columns'
  );

  const handleCreateClick = () => {
    const currentPosId = searchParams.get('posId');
    const createParams = new URLSearchParams();
    if (currentPosId && currentPosId !== '*') {
      createParams.set('posId', currentPosId);
    }
    
    navigate(`/finance/collection/creation?${createParams.toString()}`);
  };

  const getTotalRow = (data: CashCollectionLevel[]) => {
    const totals: Record<string, number> = {
      sumFact: 0,
      sumCard: 0,
      sumVirtual: 0,
      profit: 0,
      shortage: 0,
    };

    data.forEach(item => {
      totals.sumFact += item.sumFact || 0;
      totals.sumCard += item.sumCard || 0;
      totals.sumVirtual += item.sumVirtual || 0;
      totals.profit += item.profit || 0;
      totals.shortage += item.shortage || 0;

      Object.keys(item).forEach(key => {
        if (key.startsWith('collection_') && typeof item[key] === 'number') {
          totals[key] = (totals[key] || 0) + (item[key] as number);
        }
      });
    });

    return totals;
  };

  return (
    <div>
      <div className="ml-12 md:ml-0 mb-5 flex items-start justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-xl sm:text-3xl font-normal text-text01">
            {t('routes.collection')}
          </span>
        </div>
        <Button
          icon={<PlusOutlined />}
          className="btn-primary"
          onClick={handleCreateClick}
        >
          <span className="hidden sm:flex">{t('routes.create')}</span>
        </Button>
      </div>

      <div className="mt-8">
        <GeneralFilters
          count={transformedData?.length || 0}
          display={['pos', 'city', 'dateTime']}
        />

        <ColumnSelector
          checkedList={checkedList}
          options={options}
          onChange={setCheckedList}
        />

        <Table
          dataSource={transformedData}
          columns={visibleColumns}
          loading={collectionsLoading || isInitialLoading}
          pagination={{
            current: currentPage,
            pageSize: pageSize,
            total: totalCollectionsCount,
            showSizeChanger: true,
            pageSizeOptions: ALL_PAGE_SIZES,
            showTotal: (total, range) =>
              formatPaginationTotal(t, total, range, 'collections'),
            onChange: (page, size) => {
              updateSearchParams(searchParams, setSearchParams, {
                page: String(page),
                size: String(size),
              });
            },
          }}
          scroll={{ x: 'max-content' }}
          summary={(pageData) => {
            if (!pageData.length) return null;
            const totals = getTotalRow(pageData as CashCollectionLevel[]);
          
            return (
              <Table.Summary fixed>
                <Table.Summary.Row>
                  {visibleColumns.map((col, idx) => {
                    const dataIndex = 'dataIndex' in col ? col.dataIndex : undefined;
                    let value: React.ReactNode = null;
          
                    if (idx === 0) {
                      value = <strong>{t('finance.total')}</strong>;
                    } else if (dataIndex === 'sumFact') {
                      value = <strong>{renderCurrency(totals.sumFact)}</strong>;
                    } else if (dataIndex === 'sumCard') {
                      value = <strong>{renderCurrency(totals.sumCard)}</strong>;
                    } else if (dataIndex === 'sumVirtual') {
                      value = <strong>{renderCurrency(totals.sumVirtual)}</strong>;
                    } else if (dataIndex === 'profit') {
                      value = <strong>{renderCurrency(totals.profit)}</strong>;
                    } else if (dataIndex === 'shortage') {
                      value = (
                        <strong className={getShortageToneClass(totals.shortage)}>
                          {renderCurrency(totals.shortage)}
                        </strong>
                      );
                    } else if (typeof dataIndex === 'string' && dataIndex.startsWith('collection_')) {
                      const dynamicTotal = totals[dataIndex] ?? 0;
                      value = (
                        <strong className={getShortageToneClass(dynamicTotal)}>
                          {renderCurrency(dynamicTotal)}
                        </strong>
                      );
                    }
          
                    return (
                      <Table.Summary.Cell key={col.key || idx} index={idx}>
                        {value}
                      </Table.Summary.Cell>
                    );
                  })}
                </Table.Summary.Row>
              </Table.Summary>
            );
          }}
        />
      </div>
    </div>
  );
};

export default Collection;
