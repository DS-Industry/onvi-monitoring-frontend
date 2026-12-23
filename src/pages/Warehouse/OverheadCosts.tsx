import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { formatPaginationTotal } from '@/utils/paginationTotal';
import useSWR from 'swr';
import {
  getAllStockLevels,
  getAllStockLevelsCount,
  getCategory,
  STOCK_RESPONSE,
} from '@/services/api/warehouse';
import { Select, Table } from 'antd';
import { useSearchParams } from 'react-router-dom';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import GeneralFilters from '@/components/ui/Filter/GeneralFilters';
import { useColumnSelector } from '@/hooks/useTableColumnSelector';
import ColumnSelector from '@/components/ui/Table/ColumnSelector';
import { ColumnsType } from 'antd/es/table';
import {
  ALL_PAGE_SIZES,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
} from '@/utils/constants';
import { useUser } from '@/hooks/useUserStore';

const OverheadCosts: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useUser();
  const orgId = user.organizationId;
  const warehouseId = Number(searchParams.get('warehouseId')) || undefined;
  const categoryId = Number(searchParams.get('categoryId')) || undefined;
  const currentPage = Number(searchParams.get('page')) || DEFAULT_PAGE;
  const pageSize = Number(searchParams.get('size')) || DEFAULT_PAGE_SIZE;

  const baseColumns = useMemo(
    () => [
      {
        title: t('routes.nomenclature'),
        dataIndex: 'nomenclatureName',
        key: 'nomenclatureName',
        render: (value: string) => value || '—',
      },
      {
        title: t('warehouse.category'),
        dataIndex: 'categoryName',
        key: 'categoryName',
        render: (value: string) => value || '—',
      },
      {
        title: t('warehouse.unitMeasurement'),
        dataIndex: 'measurement',
        key: 'measurement',
        render: (value: string) => value || '—',
      },
      {
        title: t('warehouse.total'),
        dataIndex: 'sum',
        key: 'sum',
        render: (value: number | null | undefined) =>
          value == null ? '—' : value,
      },
    ],
    []
  );

  const city = Number(searchParams.get('city')) || undefined;

  const { data: categoryData } = useSWR([`get-category`], () => getCategory(), {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    keepPreviousData: true,
    shouldRetryOnError: false,
  });

  const categories: { name: string; value: number | string }[] =
    categoryData?.map(item => ({
      name: item.props.name,
      value: item.props.id,
    })) || [];

  const filterParams = useMemo(
    () => ({
      warehouseId: warehouseId,
      categoryId: categoryId,
      placementId: city,
      page: currentPage,
      size: pageSize,
    }),
    [warehouseId, categoryId, city, currentPage, pageSize]
  );

  const swrKey = useMemo(
    () =>
      `get-all-stock-levels-${filterParams.warehouseId}-${filterParams.placementId}-${filterParams.categoryId}-${filterParams.page}-${filterParams.size}-${orgId}`,
    [filterParams, orgId]
  );

  const { data: allStockLevels, isLoading: stocksLoading } = useSWR(
    orgId ? swrKey : null,
    () =>
      getAllStockLevels(Number(orgId)!, {
        warehouseId: filterParams.warehouseId,
        categoryId: filterParams.categoryId,
        placementId: filterParams.placementId,
        page: filterParams.page,
        size: filterParams.size,
      }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const { data: allStockLevelsCount } = useSWR(
    orgId
      ? [
        'filter-params-count',
        filterParams.categoryId,
        filterParams.placementId,
        filterParams.warehouseId,
      ]
      : null,
    () =>
      getAllStockLevelsCount(Number(orgId)!, {
        warehouseId: filterParams.warehouseId,
        categoryId: filterParams.categoryId,
        placementId: filterParams.placementId,
      }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const stockLevels = useMemo(() => allStockLevels || [], [allStockLevels]);

  const { columns, transformedData } = useMemo(() => {
    if (!stockLevels.length)
      return { columns: baseColumns, transformedData: stockLevels };

    const warehouseColumns: {
      title: string;
      dataIndex: string;
      key: string;
      render: (value: number | string | null | undefined) => number | string;
    }[] = [];
    const transformedStockLevels = stockLevels.map(level => {
      const transformedLevel: STOCK_RESPONSE & { [key: string]: unknown } = {
        ...level,
      };
      level.inventoryItems.forEach((item, index) => {
        const columnKey = `warehouse_${index}`;
        const columnLabel = item.warehouseName || `Склад ${index + 1}`;

        if (!warehouseColumns.some(col => col.key === columnKey)) {
          warehouseColumns.push({
            title: columnLabel,
            dataIndex: columnKey,
            key: columnKey,
            render: (value: number | string | null | undefined) =>
              value == null || value === '' ? '—' : value,
          });
        }

        transformedLevel[columnKey] = item.quantity ?? '—';
      });
      return transformedLevel;
    });

    return {
      columns: [
        ...baseColumns,
        ...warehouseColumns,
      ] as ColumnsType<STOCK_RESPONSE>,
      transformedData: transformedStockLevels.map(item => ({
        ...item,
        measurement:
          item.measurement !== null ? t(`tables.${item.measurement}`) : '—',
      })),
    };
  }, [stockLevels, baseColumns, t]);

  const { checkedList, setCheckedList, options, visibleColumns } =
    useColumnSelector(columns, 'table-warehouse-leftovers-columns');

  return (
    <>
      <div className="ml-12 md:ml-0 mb-5">
        <div className="flex items-center space-x-2">
          <span className="text-xl sm:text-3xl font-normal text-text01">
            {t('routes.left')}
          </span>
        </div>
      </div>
      <GeneralFilters count={transformedData.length} display={['city', 'warehouse']}>
        <div>
          <label className="block mb-1 text-sm font-medium text-gray-700">
            {t('warehouse.category')}
          </label>
          <Select
            showSearch
            allowClear
            placeholder={t('warehouse.notSel')}
            className="w-full sm:w-80"
            options={categories.map(item => ({
              label: item.name,
              value: String(item.value),
            }))}
            value={searchParams.get('categoryId')}
            onChange={value => {
              updateSearchParams(searchParams, setSearchParams, {
                categoryId: value,
                page: DEFAULT_PAGE,
              });
            }}
            optionFilterProp="label"
            filterOption={(input, option) =>
              (option?.label ?? '')
                .toString()
                .toLowerCase()
                .includes(input.toLowerCase())
            }
          />
        </div>
      </GeneralFilters>
      <div className="mt-8">
        <ColumnSelector
          checkedList={checkedList}
          options={options}
          onChange={setCheckedList}
        />
        <Table
          dataSource={transformedData.map((tra, index) => ({
            ...tra,
            id: index,
          }))}
          columns={visibleColumns}
          loading={stocksLoading}
          pagination={{
            current: currentPage,
            pageSize: pageSize,
            total: allStockLevelsCount?.count || 0,
            pageSizeOptions: ALL_PAGE_SIZES,
            showSizeChanger: true,
            showTotal: (total, range) =>
              formatPaginationTotal(t, total, range, 'leftovers'),
            onChange: (page, size) => {
              updateSearchParams(searchParams, setSearchParams, {
                page: String(page),
                size: String(size),
              });
            },
          }}
        />
      </div>
    </>
  );
};

export default OverheadCosts;
