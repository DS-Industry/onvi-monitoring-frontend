import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Table,
  Button,
  Form,
  InputNumber,
  Dropdown,
  Space,
  Select,
} from 'antd';
import {
  PlusOutlined,
  DownloadOutlined,
  UploadOutlined,
  MoreOutlined,
} from '@ant-design/icons';
import { ColumnsType } from 'antd/es/table';
import { useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import { updateSearchParamsPersisted } from '@/utils/filterStorage';
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE, ALL_PAGE_SIZES } from '@/utils/constants';
import { getCurrencyRender } from '@/utils/tableUnits';
import GeneralFilters from '@/components/ui/Filter/GeneralFilters';
import ColumnSelector from '@/components/ui/Table/ColumnSelector';
import { useColumnSelector } from '@/hooks/useTableColumnSelector';
import { useToast } from '@/components/context/useContext';
import useSWR from 'swr';
import { useUser } from '@/hooks/useUserStore';
import { usePermissions } from '@/hooks/useAuthStore';
import hasPermission from '@/permissions/hasPermission.tsx';
import {
  createPosPartnerReport,
  getPosCalculations,
  getPosPartnerReports,
  getWorkerPartners,
  PosCalculationResponse,
  PosPartnerReportResponse,
  WorkerPartnerResponse,
  updatePosPartnerReport,
} from '@/services/api/finance';
import { getPresignedDownloadUrl, uploadFileWithPresignedUrl } from '@/services/api/s3';
import { getPoses } from '@/services/api/equipment';
import CreateProfitReportDrawer from './components/CreateProfitReportDrawer';

interface PartnerDetail {
  partnerId: number;
  partnerName: string;
  share: number;
  dividendSum: number;
  dividendMonth: Date;
}

interface FileInfo {
  name: string;
  key: string;
}

interface ProfitItem {
  id: number;
  posCalculationId: number;
  billingMonth: Date;
  month: string;
  city: string;
  carWashName: string;
  revenue: number;
  expense: number;
  profit: number;
  profitPercent: number;
  profitabilityPercent: number;
  carCount: number;
  file?: FileInfo;
  partners?: PartnerDetail[];
}

const sumReportTotals = (
  items: ProfitItem[],
): { revenue: number; expense: number; profit: number; carCount: number } =>
  items.reduce(
    (acc, item) => ({
      revenue: acc.revenue + (item.revenue ?? 0),
      expense: acc.expense + (item.expense ?? 0),
      profit: acc.profit + (item.profit ?? 0),
      carCount: acc.carCount + (item.carCount ?? 0),
    }),
    { revenue: 0, expense: 0, profit: 0, carCount: 0 }
  );

const ProfitCalculation: React.FC = () => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const user = useUser();
  const userPermissions = usePermissions();
  const [searchParams, setSearchParams] = useSearchParams();
  const canViewReportsTable = hasPermission(
    [{ action: 'create', subject: 'PartnerReport' }],
    userPermissions
  );
  const canCreateReports = hasPermission(
    [{ action: 'create', subject: 'PartnerReport' }],
    userPermissions
  );
  const canEditReports = hasPermission(
    [{ action: 'create', subject: 'PartnerReport' }],
    userPermissions
  );

  const currentPage = Number(searchParams.get('page') || DEFAULT_PAGE);
  const pageSize = Number(searchParams.get('size') || DEFAULT_PAGE_SIZE);
  const placementId = Number(searchParams.get('city')) || undefined;
  const posId = Number(searchParams.get('posId')) || undefined;
  const dateStart = searchParams.get('dateStart');
  const dateEnd = searchParams.get('dateEnd');
  const partnerId = Number(searchParams.get('partnerId')) || undefined;
  const parsedDateStart = dateStart ? dayjs(dateStart) : null;
  const parsedDateEnd = dateEnd ? dayjs(dateEnd) : null;
  const requestDateStart =
    parsedDateStart && parsedDateStart.isValid()
      ? parsedDateStart.format('YYYY-MM-DD')
      : undefined;
  const requestDateEnd =
    parsedDateEnd && parsedDateEnd.isValid()
      ? parsedDateEnd.format('YYYY-MM-DD')
      : undefined;

  const [expandedRowKeys, setExpandedRowKeys] = useState<React.Key[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRowId, setEditingRowId] = useState<number | null>(null);
  const [editingRevenue, setEditingRevenue] = useState<number>(0);
  const [editingExpense, setEditingExpense] = useState<number>(0);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [uploadingRowId, setUploadingRowId] = useState<number | null>(null);
  const [isCreatingReport, setIsCreatingReport] = useState(false);
  const [workerPartners, setWorkerPartners] = useState<WorkerPartnerResponse[]>([]);

  const [form] = Form.useForm();

  useEffect(() => {
    const loadWorkerPartners = async () => {
      if (!user.organizationId) return;
      try {
        const workers = await getWorkerPartners(user.organizationId);
        setWorkerPartners(workers);
      } catch (error) {
        console.error('Error loading worker partners:', error);
      }
    };

    void loadWorkerPartners();
  }, [user.organizationId]);

  const { data: posData, isLoading: isLoadingPoses } = useSWR(
    user.organizationId ? ['get-poses', placementId, user.organizationId] : null,
    () => getPoses({
      placementId,
      organizationId: user.organizationId,
    }),
    {
      revalidateOnFocus: false,
      keepPreviousData: true,
    }
  );

  const posFilterOptions = useMemo(() =>
    posData?.map(pos => ({
      value: String(pos.id),
      label: pos.name,
    })) || [],
    [posData]
  );

  const reportFilters = useMemo(
    () => ({
      dateStart,
      dateEnd,
      placementId,
      posId,
      partnerId,
    }),
    [dateStart, dateEnd, placementId, posId, partnerId]
  );

  const { data: posCalculations = [] } = useSWR(
    ['get-pos-calculations-all'],
    () => getPosCalculations(),
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    }
  );

  const { data: allProfitReports = [], isLoading, mutate: mutateReports } = useSWR(
    ['get-pos-partner-reports', reportFilters],
    async () =>
      getPosPartnerReports({
        dateStart: requestDateStart,
        dateEnd: requestDateEnd,
        placementId,
        posCalculationId: posId,
        partnerId,
      }),
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
      keepPreviousData: true,
    }
  );

  const posOptions = posCalculations.map((item: PosCalculationResponse) => ({
    label: `${item.region} - ${item.pos.name}`,
    value: item.posCalculationId,
  }));

  const partnerSelectOptions = useMemo(
    () =>
      workerPartners.map(w => ({
        value: w.id,
        label: [w.surname, w.name, w.middlename].filter(Boolean).join(' '),
      })),
    [workerPartners]
  );

  const normalizedData = useMemo<ProfitItem[]>(() => {
    return allProfitReports.map((report: PosPartnerReportResponse) => ({
      id: report.id,
      posCalculationId: report.posCalculationId,
      billingMonth: report.billingMonth,
      month: dayjs(report.billingMonth).format('MMMM YYYY'),
      city: report.region,
      carWashName: report.pos.name,
      revenue: report.revenue,
      expense: report.expenditure,
      profit: report.profit,
      profitPercent: report.percentProfitability,
      profitabilityPercent: report.percentReturnAssets,
      carCount: report.carCount,
      file: report.reportFileKey
        ? {
            key: report.reportFileKey,
            name: report.reportFileKey.split('/').pop() || report.reportFileKey,
          }
        : undefined,
      partners: (report.meta || []).map(partner => ({
        partnerId: partner.partnerId,
        partnerName: partner.fioPartner,
        share: partner.percentPartner,
        dividendSum: partner.sumPartner,
        dividendMonth: new Date(report.billingMonth),
      })),
    }));
  }, [allProfitReports]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return normalizedData.slice(start, start + pageSize);
  }, [normalizedData, currentPage, pageSize]);

  const totalCount = normalizedData.length;
  const tableTotals = useMemo(() => sumReportTotals(paginatedData), [paginatedData]);
  const filterTotals = useMemo(() => sumReportTotals(normalizedData), [normalizedData]);
  const totalDividends = useMemo(
    () =>
      normalizedData.reduce((sum, item) => {
        const itemDividends =
          item.partners?.reduce((partnerSum, partner) => {
            if (partnerId && partner.partnerId !== partnerId) return partnerSum;
            return partnerSum + partner.dividendSum;
          }, 0) ?? 0;
        return sum + itemDividends;
      }, 0),
    [normalizedData, partnerId]
  );
  const currencyRender = getCurrencyRender();
  const formatPercent = (val: number | null | undefined) => (val != null ? `${val.toFixed(2)}%` : '—');
  const parseNumber = (value: string | undefined) => {
    if (!value) return 0;
    const normalized = value.replace(/,/g, '.');
    const num = parseFloat(normalized);
    return isNaN(num) ? 0 : num;
  };
  const fileInputRefs = useRef<Map<number, HTMLInputElement>>(new Map());

  const handleFileUpload = async (record: ProfitItem, file: File) => {
    setUploadingRowId(record.id);
    try {
      const key = `partner-report/${record.posCalculationId}/${Date.now()}-${file.name}`;
      const uploadedKey = await uploadFileWithPresignedUrl(file, key);

      await updatePosPartnerReport({
        id: record.id,
        reportFileKey: uploadedKey,
      });

      await mutateReports();
      showToast(t('success.fileUploaded'), 'success');
    } catch (error) {
      console.error('Error uploading report file:', error);
      showToast(t('errors.other.errorDuringFormSubmission'), 'error');
    } finally {
      setUploadingRowId(null);
    }
  };

  const handleFileDownload = async (file: FileInfo) => {
    try {
      const { url } = await getPresignedDownloadUrl(file.key);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading report file:', error);
      showToast(t('analysis.ERROR'), 'error');
    }
  };

  const handleStartEdit = (record: ProfitItem) => {
    setEditingRowId(record.id);
    setEditingRevenue(record.revenue);
    setEditingExpense(record.expense);
  };

  const handleCancelEdit = () => {
    setEditingRowId(null);
    setEditingRevenue(0);
    setEditingExpense(0);
  };

  const handleSaveEdit = async (recordId: number) => {
    try {
      setIsSavingEdit(true);
      await updatePosPartnerReport({
        id: recordId,
        revenue: editingRevenue,
        expenditure: editingExpense,
      });
      await mutateReports();
      showToast(t('success.recordUpdated'), 'success');
      handleCancelEdit();
    } catch (error) {
      console.error('Error updating partner report:', error);
      showToast(t('errors.other.errorDuringFormSubmission'), 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const columns: ColumnsType<ProfitItem> = [
    { title: t('finance.id'), dataIndex: 'id', key: 'id', sorter: (a, b) => a.id - b.id },
    { title: t('finance.month'), dataIndex: 'month', key: 'month', render: (value: string) => value || '—' },
    { title: t('finance.city'), dataIndex: 'city', key: 'city', render: (value: string) => value || '—' },
    { title: t('finance.carWash'), dataIndex: 'carWashName', key: 'carWashName', render: (value: string) => value || '—' },
    {
      title: t('finance.revenue'),
      dataIndex: 'revenue',
      key: 'revenue',
      render: (value: number, record: ProfitItem) =>
        editingRowId === record.id ? (
          <div onClick={e => e.stopPropagation()}>
            <InputNumber
              value={editingRevenue}
              onChange={val => setEditingRevenue(Number(val ?? 0))}
              min={0}
              step={0.01}
              precision={2}
              parser={parseNumber}
              style={{ width: '100%' }}
              />
          </div>
        ) : (
          currencyRender(value)
        ),
    },
    {
      title: t('finance.expense'),
      dataIndex: 'expense',
      key: 'expense',
      render: (value: number, record: ProfitItem) =>
        editingRowId === record.id ? (
          <div onClick={e => e.stopPropagation()}>
            <InputNumber
              value={editingExpense}
              onChange={val => setEditingExpense(Number(val ?? 0))}
              min={0}
              step={0.01}
              precision={2}
              parser={parseNumber}
              style={{ width: '100%' }}
            />
          </div>
        ) : (
          currencyRender(value)
        ),
    },
    { title: t('finance.profit'), dataIndex: 'profit', key: 'profit', render: currencyRender },
    {
      title: t('finance.profitabilityPercent'),
      dataIndex: 'profitabilityPercent',
      key: 'profitabilityPercent',
      render: formatPercent,
    },
    {
      title: t('finance.profitPercent'),
      dataIndex: 'profitPercent',
      key: 'profitPercent',
      render: formatPercent,
    },
    {
      title: t('finance.carCount'),
      dataIndex: 'carCount',
      key: 'carCount',
      render: (value: number) => value ?? 0,
      sorter: (a, b) => (a.carCount ?? 0) - (b.carCount ?? 0),
    },
    {
      title: t('finance.file'),
      dataIndex: 'file',
      key: 'file',
      render: (file: FileInfo | undefined) =>
        file ? (
          <button
            type="button"
            className="text-primary02 underline"
            onClick={e => {
              e.stopPropagation();
              void handleFileDownload(file);
            }}
          >
            {file.name}
          </button>
        ) : (
          '—'
        ),
    },
    ...(canEditReports
      ? [{
        title: t('finance.action'),
        key: 'action',
        render: (_: unknown, record: ProfitItem) => {
          const hasFile = !!record.file;
          const menuItems = [];

          if (hasFile) {
            menuItems.push({
              key: 'download',
              label: (
                <Space>
                  <DownloadOutlined />
                  {t('finance.download')}
                </Space>
              ),
              onClick: () => handleFileDownload(record.file!),
            });
          }

          menuItems.push({
            key: 'upload',
            label: (
              <Space>
                <UploadOutlined />
                {hasFile ? t('finance.replaceFile') : t('finance.addFile')}
              </Space>
            ),
            onClick: () => {
              const inputEl = fileInputRefs.current.get(record.id);
              if (inputEl) inputEl.click();
            },
          });

          if (editingRowId === record.id) {
            menuItems.push({
              key: 'save',
              label: t('common.save'),
              onClick: () => {
                if (!isSavingEdit) {
                  void handleSaveEdit(record.id);
                }
              },
            });
            menuItems.push({
              key: 'cancel',
              label: t('common.cancel'),
              onClick: handleCancelEdit,
            });
          } else {
            menuItems.push({
              key: 'edit',
              label: t('common.edit'),
              onClick: () => handleStartEdit(record),
            });
          }

          return (
            <div onClick={e => e.stopPropagation()}>
              <input
                type="file"
                accept=".csv,.png,text/csv,image/png,.xlsx,.xls"
                style={{ display: 'none' }}
                ref={ref => {
                  if (ref) fileInputRefs.current.set(record.id, ref);
                  else fileInputRefs.current.delete(record.id);
                }}
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void handleFileUpload(record, file);
                  }
                  e.target.value = '';
                }}
              />
              {editingRowId === record.id ? (
                <div className="flex items-center gap-2">
                  <Button
                    size="small"
                    type="primary"
                    loading={isSavingEdit}
                    onClick={() => void handleSaveEdit(record.id)}
                  >
                    {t('common.save')}
                  </Button>
                  <Button size="small" onClick={handleCancelEdit}>
                    {t('common.cancel')}
                  </Button>
                </div>
              ) : uploadingRowId === record.id ? (
                <Button size="small" loading>
                  {record.file ? t('finance.replaceFile') : t('finance.addFile')}
                </Button>
              ) : (
                <Dropdown menu={{ items: menuItems }} trigger={['click']}>
                  <MoreOutlined className="cursor-pointer text-primary02 text-lg" />
                </Dropdown>
              )}
            </div>
          );
        },
      }] : []),
  ];

  const { checkedList, setCheckedList, options, visibleColumns } =
    useColumnSelector(columns, 'profit-calculation-table-columns');

  const expandedRowRender = (record: ProfitItem) => {
    if (!record.partners?.length) return null;

    const partnerColumns: ColumnsType<PartnerDetail> = [
      { title: t('finance.partnerName'), dataIndex: 'partnerName', key: 'partnerName' },
      {
        title: t('finance.partnerShare'),
        dataIndex: 'share',
        key: 'share',
        render: (val: number, rec) => (rec.partnerId === -1 ? '' : `${val}%`),
      },
      {
        title: t('finance.dividendSum'),
        dataIndex: 'dividendSum',
        key: 'dividendSum',
        render: currencyRender,
      },
      {
        title: t('finance.dividendMonth'),
        dataIndex: 'dividendMonth',
        key: 'dividendMonth',
        render: (date: Date, rec) =>
          rec.partnerId === -1 ? '' : dayjs(date).format('DD.MM.YYYY'),
      },
    ];

    const totalDividend = record.partners.reduce((sum, p) => sum + p.dividendSum, 0);
    const partnersWithTotal = [
      ...record.partners,
      {
        partnerId: -1,
        partnerName: t('finance.total'),
        share: 0,
        dividendSum: totalDividend,
        dividendMonth: new Date(),
      },
    ];

    return (
      <Table
        dataSource={partnersWithTotal}
        columns={partnerColumns}
        pagination={false}
        size="small"
        rowKey="partnerId"
        rowClassName={row => (row.partnerId === -1 ? 'font-bold' : '')}
      />
    );
  };

  const handleRowClick = (record: ProfitItem) => {
    const key = record.id;
    setExpandedRowKeys(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const onFinish = async (values: any) => {
    setIsCreatingReport(true);
    try {
      await createPosPartnerReport({
        posCalculationId: values.posCalculationId,
        revenue: values.revenue || 0,
        expenditure: values.expense || 0,
        billingMonth: dayjs(values.billingMonth).toDate(),
      });

      await mutateReports();
      setDrawerOpen(false);
      form.resetFields();
      showToast(t('success.recordCreated'), 'success');
    } catch (error) {
      console.error('Error creating partner report:', error);
      showToast(t('errors.other.errorDuringFormSubmission'), 'error');
    } finally {
      setIsCreatingReport(false);
    }
  };

  return (
    <>
      <div className="ml-12 md:ml-0 mb-5 flex items-start justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-xl sm:text-3xl font-normal text-text01">
            {t('routes.profitCalculation')}
          </span>
        </div>
        {canCreateReports && (
          <Button
            icon={<PlusOutlined />}
            className="btn-primary"
            onClick={() => setDrawerOpen(true)}
          >
            {t('routes.add')}
          </Button>
        )}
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
            loading={isLoadingPoses}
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
        <div className="w-full">
          <label className="block mb-1 text-sm font-medium text-gray-700">
            {t('finance.partnerName')}
          </label>
          <Select
            showSearch
            allowClear
            placeholder={t('finance.selectPartner')}
            className="w-full sm:w-auto"
            value={searchParams.get('partnerId') ?? undefined}
            options={partnerSelectOptions.map(option => ({
              value: String(option.value),
              label: option.label,
            }))}
            style={{ minWidth: '200px' }}
            optionFilterProp="label"
            filterOption={(input, option) =>
              (option?.label ?? '')
                .toString()
                .toLowerCase()
                .includes(input.toLowerCase())
            }
            onChange={value =>
              updateSearchParams(searchParams, setSearchParams, {
                partnerId: value,
                page: DEFAULT_PAGE,
              })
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
        {canViewReportsTable && (
          <Table
            rowKey="id"
            loading={isLoading}
            dataSource={paginatedData}
            columns={visibleColumns}
            summary={() => {
              let labelPlaced = false;
              return (
                <Table.Summary fixed>
                  <Table.Summary.Row className="font-semibold">
                    <Table.Summary.Cell index={0} />
                    {visibleColumns.map((col, i) => {
                      const key = String(col.key ?? '');
                      const index = i + 1;
                      if (key === 'revenue') {
                        return (
                          <Table.Summary.Cell index={index} key={key}>
                            {currencyRender(tableTotals.revenue)}
                          </Table.Summary.Cell>
                        );
                      }
                      if (key === 'expense') {
                        return (
                          <Table.Summary.Cell index={index} key={key}>
                            {currencyRender(tableTotals.expense)}
                          </Table.Summary.Cell>
                        );
                      }
                      if (key === 'profit') {
                        return (
                          <Table.Summary.Cell index={index} key={key}>
                            {currencyRender(tableTotals.profit)}
                          </Table.Summary.Cell>
                        );
                      }
                      if (key === 'carCount') {
                        return (
                          <Table.Summary.Cell index={index} key={key}>
                            {tableTotals.carCount}
                          </Table.Summary.Cell>
                        );
                      }
                      if (
                        !labelPlaced &&
                        !['profitPercent', 'profitabilityPercent', 'file', 'action'].includes(
                          key
                        )
                      ) {
                        labelPlaced = true;
                        return (
                          <Table.Summary.Cell index={index} key={key}>
                            {t('finance.total')}
                          </Table.Summary.Cell>
                        );
                      }
                      return <Table.Summary.Cell index={index} key={key || index} />;
                    })}
                  </Table.Summary.Row>
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0} colSpan={visibleColumns.length + 1}>
                      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 font-semibold">
                        {partnerId ? (
                          <span>
                            {t('finance.totalDividends')}: {currencyRender(totalDividends)}
                          </span>
                        ) : null}
                        <span>
                          {t('finance.revenue')}: {currencyRender(filterTotals.revenue)}
                        </span>
                        <span>
                          {t('finance.expense')}: {currencyRender(filterTotals.expense)}
                        </span>
                        <span>
                          {t('finance.profit')}: {currencyRender(filterTotals.profit)}
                        </span>
                      </div>
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                </Table.Summary>
              );
            }}
            expandable={{
              expandedRowRender,
              expandedRowKeys,
              rowExpandable: record => !!record.partners?.length,
              onExpand: (expanded, record) => {
                if (expanded) setExpandedRowKeys([...expandedRowKeys, record.id]);
                else setExpandedRowKeys(expandedRowKeys.filter(k => k !== record.id));
              },
            }}
            onRow={record => ({
              onClick: () => handleRowClick(record),
              style: { cursor: 'pointer' },
            })}
            pagination={{
              current: currentPage,
              pageSize,
              total: totalCount,
              pageSizeOptions: ALL_PAGE_SIZES,
              showSizeChanger: true,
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
        )}
      </div>

      <CreateProfitReportDrawer
        open={drawerOpen}
        isCreating={isCreatingReport}
        form={form}
        posOptions={posOptions}
        onClose={() => setDrawerOpen(false)}
        onFinish={onFinish}
      />
    </>
  );
};

export default ProfitCalculation;
