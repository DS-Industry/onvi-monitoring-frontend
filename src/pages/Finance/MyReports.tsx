import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { ColumnsType } from 'antd/es/table';
import { Select, Table } from 'antd';
import { useNavigate, useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import useSWR from 'swr';
import GeneralFilters from '@/components/ui/Filter/GeneralFilters';
import ColumnSelector from '@/components/ui/Table/ColumnSelector';
import { useColumnSelector } from '@/hooks/useTableColumnSelector';
import { useToast } from '@/hooks/useToast';
import { usePermissions } from '@/hooks/useAuthStore';
import { useUser } from '@/hooks/useUserStore';
import hasPermission from '@/permissions/hasPermission.tsx';
import {
  getPosByCalculation,
  getPosPartnerReportsMe,
  PosPartnerReportMeResponse,
} from '@/services/api/finance';
import { getPresignedDownloadUrl } from '@/services/api/s3';
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE, ALL_PAGE_SIZES } from '@/utils/constants';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import { updateSearchParamsPersisted } from '@/utils/filterStorage';
import { getCurrencyRender } from '@/utils/tableUnits';

const wrapHeaderCell = () => ({
  style: { whiteSpace: 'normal' as const, lineHeight: 1.3 },
});

interface MyReportItem {
  id: number;
  posCalculationId: number;
  billingMonth: Date;
  month: string;
  region: string;
  posName: string;
  revenue: number;
  expenditure: number;
  posCalculationCost: number;
  profit: number;
  percentProfitability: number;
  percentReturnAssets: number;
  percentPartner: number;
  sumPartner: number;
  carCount: number;
  reportFileKey: string;
}

const MyReports: React.FC = () => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const user = useUser();
  const userPermissions = usePermissions();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const canViewPartnerReportTable = hasPermission(
    [{ action: 'read', subject: 'PartnerReport' }],
    userPermissions
  );

  const currentPage = Number(searchParams.get('page') || DEFAULT_PAGE);
  const pageSize = Number(searchParams.get('size') || DEFAULT_PAGE_SIZE);
  const placementId = Number(searchParams.get('city')) || undefined;
  const posId = Number(searchParams.get('posId')) || undefined;
  const dateStart = searchParams.get('dateStart');
  const dateEnd = searchParams.get('dateEnd');
  const [isPosFilterLoading, setIsPosFilterLoading] = useState(false);
  const [posFilterOptions, setPosFilterOptions] = useState<
    Array<{ value: string; label: string }>
  >([]);

  const parsedDateStart = dateStart ? dayjs(dateStart) : null;
  const parsedDateEnd = dateEnd ? dayjs(dateEnd) : null;

  const requestDateStart =
    parsedDateStart && parsedDateStart.isValid()
      ? parsedDateStart.format('YYYY-MM-DD')
      : undefined;
  const requestDateEnd =
    parsedDateEnd && parsedDateEnd.isValid() ? parsedDateEnd.format('YYYY-MM-DD') : undefined;

  useEffect(() => {
    const loadPosOptions = async () => {
      if (!user.organizationId) return;
      setIsPosFilterLoading(true);
      try {
        const calculatedPoses = await getPosByCalculation({
          organizationId: user.organizationId,
          isPosCalculation: true,
        });
        setPosFilterOptions(
          calculatedPoses.map(pos => ({
            value: String(pos.id),
            label: pos.name,
          }))
        );
      } catch (error) {
        console.error('Error loading pos filter options:', error);
      } finally {
        setIsPosFilterLoading(false);
      }
    };

    void loadPosOptions();
  }, [user.organizationId]);

  // This page lists only POSes that have a partner calculation. A POS from
  // another page's filter (or the saved one) may not be among them and would
  // be shown as a bare id: drop it from the URL (saved value stays for others).
  useEffect(() => {
    if (isPosFilterLoading || posFilterOptions.length === 0) return;
    const current = searchParams.get('posId');
    if (!current || posFilterOptions.some(o => o.value === current)) return;
    updateSearchParams(searchParams, setSearchParams, {
      posId: undefined,
      page: DEFAULT_PAGE,
    });
  }, [isPosFilterLoading, posFilterOptions, searchParams, setSearchParams]);

  const reportFilters = useMemo(
    () => ({
      dateStart,
      dateEnd,
      placementId,
      posId,
    }),
    [dateStart, dateEnd, placementId, posId]
  );

  const { data: allReports = [], isLoading } = useSWR(
    ['get-pos-partner-reports-me', reportFilters],
    async () =>
      getPosPartnerReportsMe({
        dateStart: requestDateStart,
        dateEnd: requestDateEnd,
        placementId,
        posCalculationId: posId,
      }),
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
      keepPreviousData: true,
    }
  );

  const normalizedData = useMemo<MyReportItem[]>(() => {
    return allReports.map((report: PosPartnerReportMeResponse) => ({
      id: report.id,
      posCalculationId: report.posCalculationId,
      billingMonth: report.billingMonth,
      month: dayjs(report.billingMonth).format('MMMM YYYY'),
      region: report.region,
      posName: report.posName,
      revenue: report.revenue,
      expenditure: report.expenditure,
      posCalculationCost: report.posCalculationCost,
      profit: report.profit,
      percentProfitability: report.percentReturnAssets,
      percentReturnAssets: report.percentProfitability,
      percentPartner: report.percentPartner,
      sumPartner: report.sumPartner,
      carCount: report.carCount,
      reportFileKey: report.reportFileKey,
    }));
  }, [allReports]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return normalizedData.slice(start, start + pageSize);
  }, [normalizedData, currentPage, pageSize]);

  const totalCount = normalizedData.length;
  const totalDividends = useMemo(
    () => normalizedData.reduce((sum, item) => sum + item.sumPartner, 0),
    [normalizedData]
  );
  const currencyRender = getCurrencyRender();

  const handleFileDownload = async (fileKey: string) => {
    if (!fileKey) return;

    try {
      const { url } = await getPresignedDownloadUrl(fileKey);
      const fileName = fileKey.split('/').pop() || fileKey;
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } catch (error) {
      console.error('Error downloading report file:', error);
      showToast(t('analysis.ERROR'), 'error');
    }
  };

  const columns: ColumnsType<MyReportItem> = [
    { title: t('finance.id'), dataIndex: 'id', key: 'id', width: 80, sorter: (a, b) => a.id - b.id },
    { title: t('finance.month'), dataIndex: 'month', key: 'month', width: 110, render: (value: string) => value || '—' },
    { title: t('finance.city'), dataIndex: 'region', key: 'region', width: 120, render: (value: string) => value || '—' },
    { title: t('finance.carWash'), dataIndex: 'posName', key: 'posName', width: 160, render: (value: string) => value || '—' },
    { title: t('finance.revenue'), dataIndex: 'revenue', key: 'revenue', width: 120, render: currencyRender },
    { title: t('finance.expense'), dataIndex: 'expenditure', key: 'expenditure', width: 120, render: currencyRender },
    {
      title: t('finance.cost'),
      dataIndex: 'posCalculationCost',
      key: 'posCalculationCost',
      width: 120,
      render: currencyRender,
    },
    { title: t('finance.profit'), dataIndex: 'profit', key: 'profit', width: 120, render: currencyRender },
    {
      title: t('finance.profitabilityPercent'),
      dataIndex: 'percentProfitability',
      key: 'percentProfitability',
      width: 130,
      render: (val: number) => (val == null ? '—' : `${val.toFixed(2)}%`),
    },
    {
      title: t('finance.profitPercent'),
      dataIndex: 'percentReturnAssets',
      key: 'percentReturnAssets',
      width: 120,
      render: (val: number) => (val == null ? '—' : `${val.toFixed(2)}%`),
    },
    {
      title: t('finance.partnerShare'),
      dataIndex: 'percentPartner',
      key: 'percentPartner',
      width: 120,
      render: (val: number) => (val == null ? '—' : `${val.toFixed(2)}%`),
    },
    { title: t('finance.dividendSum'), dataIndex: 'sumPartner', key: 'sumPartner', width: 130, render: currencyRender },
    {
      title: t('finance.carCount'),
      dataIndex: 'carCount',
      key: 'carCount',
      width: 110,
      render: (value: number) => value ?? 0,
      sorter: (a, b) => (a.carCount ?? 0) - (b.carCount ?? 0),
    },
    {
      title: t('finance.file'),
      dataIndex: 'reportFileKey',
      key: 'reportFileKey',
      width: 160,
      render: (value: string) =>
        value ? (
          <button
            type="button"
            className="text-primary02 underline"
            onClick={() => {
              void handleFileDownload(value);
            }}
          >
            {value.split('/').pop() || value}
          </button>
        ) : (
          '—'
        ),
    },
  ];

  const { checkedList, setCheckedList, options, visibleColumns } =
    useColumnSelector(
      columns.map(column => ({
        ...column,
        onHeaderCell: wrapHeaderCell,
      })),
      'my-reports-table-columns'
    );
  const sumPartnerColumnIndex = useMemo(
    () => visibleColumns.findIndex(column => column.key === 'sumPartner'),
    [visibleColumns]
  );

  return (
    <>
      <div
        className="flex text-primary02 mb-5 cursor-pointer ml-12 md:ml-0"
        onClick={() => navigate(-1)}
      >
        <ArrowLeftOutlined />
        <p className="ms-2">{t('login.back')}</p>
      </div>

      <div className="ml-12 md:ml-0 mb-5 flex items-start justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-xl sm:text-3xl font-normal text-text01">
            {t('routes.myReports')}
          </span>
        </div>
      </div>

      <GeneralFilters
        count={totalCount}
        display={['dateTime', 'city']}
        persistKeys={['posId']}
        autoSetDefaultDateRange={false}
      >
        <div className="w-full sm:w-80">
          <label className="block mb-1 text-sm font-medium text-gray-700">
            {t('analysis.posId')}
          </label>
          <Select
            showSearch
            allowClear
            placeholder={t('filters.pos.placeholder')}
            className="w-full"
            value={searchParams.get('posId') ?? undefined}
            loading={isPosFilterLoading}
            options={posFilterOptions}
            optionFilterProp="label"
            filterOption={(input, option) =>
              (option?.label ?? '')
                .toString()
                .toLowerCase()
                .includes(input.toLowerCase())
            }
            onChange={value =>
              updateSearchParamsPersisted(searchParams, setSearchParams, {
                posId: value,
                page: DEFAULT_PAGE,
              })
            }
          />
        </div>
      </GeneralFilters>

      {canViewPartnerReportTable && (
        <div className="mt-8">
          <ColumnSelector
            checkedList={checkedList}
            options={options}
            onChange={setCheckedList}
          />
          <Table
            rowKey="id"
            loading={isLoading}
            dataSource={paginatedData}
            columns={visibleColumns}
            summary={() => {
              if (sumPartnerColumnIndex === -1) {
                return (
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0} colSpan={visibleColumns.length}>
                      <span className="font-semibold">
                        {t('finance.total')}: {currencyRender(totalDividends)}
                      </span>
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                );
              }

              const cells: React.ReactNode[] = [];

              if (sumPartnerColumnIndex > 0) {
                cells.push(
                  <Table.Summary.Cell key="label" index={0} colSpan={sumPartnerColumnIndex}>
                    <span className="font-semibold">{t('finance.total')}</span>
                  </Table.Summary.Cell>
                );
              }

              cells.push(
                <Table.Summary.Cell key="sum" index={sumPartnerColumnIndex}>
                  <span className="font-semibold">{currencyRender(totalDividends)}</span>
                </Table.Summary.Cell>
              );

              const tailColumnsCount = visibleColumns.length - sumPartnerColumnIndex - 1;
              if (tailColumnsCount > 0) {
                cells.push(
                  <Table.Summary.Cell
                    key="tail"
                    index={sumPartnerColumnIndex + 1}
                    colSpan={tailColumnsCount}
                  />
                );
              }

              return <Table.Summary.Row>{cells}</Table.Summary.Row>;
            }}
            pagination={{
              current: currentPage,
              pageSize,
              total: totalCount,
              pageSizeOptions: ALL_PAGE_SIZES,
              showTotal: (total, range) =>
                `${range[0]}-${range[1]} из ${total} ${t('finance.records')}`,
              onChange: (page, size) =>
                updateSearchParams(searchParams, setSearchParams, {
                  page: String(page),
                  size: String(size),
                }),
            }}
            scroll={{ x: 'max-content' }}
          />
        </div>
      )}
    </>
  );
};

export default MyReports;
