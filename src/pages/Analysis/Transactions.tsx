import {
  deleteTransaction,
  getAllReports,
  getTransactions,
} from '@/services/api/reports';
import { getPoses } from '@/services/api/equipment';
import { getPlacement } from '@/services/api/device';
import { useToast } from '@/components/context/useContext';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { mutate } from 'swr';
import { Button, Input, Popconfirm, Space, Table, Typography } from 'antd';
import { UndoOutlined } from '@ant-design/icons';
import { DownloadOutlined } from '@ant-design/icons';
import { DeleteOutlined } from '@ant-design/icons';
import { getDateRender, getStatusTagRender } from '@/utils/tableUnits';
import { useSearchParams } from 'react-router-dom';
import {
  ALL_PAGE_SIZES,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
} from '@/utils/constants';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import { createStoredZip } from '@/utils/storedZip';
import { debounce } from 'lodash';

const POS_PARAM_KEYS = ['posId', 'carWashPosId'] as const;

const toPositiveId = (value: unknown): number | undefined => {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
    return value;
  }
  if (typeof value === 'string' && /^\d+$/.test(value)) {
    const id = Number(value);
    return id > 0 ? id : undefined;
  }
  return undefined;
};

const readApplyParams = (
  value: unknown
): Record<string, unknown> | undefined => {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }
  return value as Record<string, unknown>;
};

const reportFileName = (reportKey: string) =>
  reportKey.endsWith('.xlsx') ? reportKey : `${reportKey}.xlsx`;

const fetchReportBytes = async (reportKey: string, userId: number) => {
  const downloadUrl = `${import.meta.env.VITE_S3_CLOUD}/report/${userId}/${reportKey}`;
  const response = await fetch(downloadUrl);
  if (!response.ok) {
    throw new Error('download failed');
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
    throw new Error('download failed');
  }
  return bytes;
};

const saveBytes = (bytes: Uint8Array, filename: string, mime: string) => {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const objectUrl = URL.createObjectURL(new Blob([copy.buffer], { type: mime }));
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
};

const Transactions: React.FC = () => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchValue, setSearchValue] = useState('');
  const [deletingTransactionId, setDeletingTransactionId] = useState<
    number | null
  >(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [deletingSelected, setDeletingSelected] = useState(false);
  const [downloadingSelected, setDownloadingSelected] = useState(false);
  const name = searchParams.get('name') || undefined;
  const hasSearch = Boolean(name);

  const currentPage = Number(searchParams.get('page') || DEFAULT_PAGE);
  const pageSize = Number(searchParams.get('size') || DEFAULT_PAGE_SIZE);

  const { data: filter } = useSWR(['get-all-report'], () => getAllReports({}), {
    shouldRetryOnError: false,
  });

  const debouncedSearch = useCallback(
    debounce((value: string) => {
      setSelectedRowKeys([]);
      updateSearchParams(searchParams, setSearchParams, {
        name: value || undefined,
        page: '1',
      });
    }, 500),
    [searchParams, setSearchParams]
  );

  useEffect(() => {
    setSearchValue(name || '');
  }, [name]);

  const handleSearch = (value: string) => {
    setSearchValue(value);
    debouncedSearch(value);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);
    debouncedSearch(value);
  };

  const allReports = useMemo(() => {
    return (
      filter?.reports?.map(item => ({
        name: item.name,
        value: item.id,
      })) || []
    );
  }, [filter?.reports]);

  const swrKey = useMemo(
    () =>
      hasSearch
        ? ['get-transactions', 'all']
        : ['get-transactions', currentPage, pageSize],
    [hasSearch, currentPage, pageSize]
  );

  const { data: transactionData, isLoading: loadingTransactions } = useSWR(
    swrKey,
    () =>
      getTransactions(
        hasSearch
          ? {}
          : {
              page: currentPage,
              size: pageSize,
            }
      ),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const posIds = useMemo(() => {
    const ids = new Set<number>();
    for (const item of transactionData?.transactions || []) {
      const params = readApplyParams(item.applyParams);
      if (!params) continue;
      for (const key of POS_PARAM_KEYS) {
        const id = toPositiveId(params[key]);
        if (id) ids.add(id);
      }
    }
    return [...ids].sort((a, b) => a - b);
  }, [transactionData?.transactions]);

  const { data: placementData } = useSWR(['get-placement'], () => getPlacement(), {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    shouldRetryOnError: false,
  });

  const { data: posLookup } = useSWR(
    posIds.length ? ['get-pos-by-ids', posIds.join(',')] : null,
    () => getPoses({ posIds }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      shouldRetryOnError: false,
    }
  );

  const placementNameById = useMemo(() => {
    const map = new Map<number, string>();
    for (const item of placementData || []) {
      if (item.region) map.set(item.id, item.region);
    }
    return map;
  }, [placementData]);

  const posNameById = useMemo(() => {
    const map = new Map<number, string>();
    for (const item of posLookup || []) {
      if (item.name) map.set(item.id, item.name);
    }
    return map;
  }, [posLookup]);

  const mappedTransactions = useMemo(() => {
    return (
      transactionData?.transactions.map(item => ({
        ...item,
        status: t(`analysis.${item.status}`),
        reportTemplateId:
          allReports.find(rep => rep.value === item.reportTemplateId)?.name ||
          '',
      })) || []
    );
  }, [allReports, t, transactionData?.transactions]);

  const filteredTransactions = useMemo(() => {
    if (!name) return mappedTransactions;
    const query = name.toLowerCase();
    return mappedTransactions.filter(item =>
      item.reportTemplateId.toLowerCase().includes(query)
    );
  }, [mappedTransactions, name]);

  const transactions = useMemo(() => {
    if (!hasSearch) return filteredTransactions;
    const start = (currentPage - 1) * pageSize;
    return filteredTransactions.slice(start, start + pageSize);
  }, [filteredTransactions, hasSearch, currentPage, pageSize]);

  const totalCount = hasSearch
    ? filteredTransactions.length
    : (transactionData?.count ?? 0);

  const handleDownload = (reportKey: string, id: number) => {
    const downloadUrl = `${import.meta.env.VITE_S3_CLOUD}/report/${id}/${reportKey}`;
    window.open(downloadUrl, '_blank');
  };

  const selectedTransactions = useMemo(
    () => transactions.filter(item => selectedRowKeys.includes(item.id)),
    [transactions, selectedRowKeys]
  );

  const downloadableSelected = useMemo(
    () =>
      selectedTransactions.filter(
        item => item.status === t('analysis.DONE') && item.reportKey
      ),
    [selectedTransactions, t]
  );

  const handleDownloadSelected = async () => {
    if (downloadableSelected.length === 0) return;
    setDownloadingSelected(true);
    const downloaded: { name: string; data: Uint8Array }[] = [];
    let failed = 0;
    try {
      for (const item of downloadableSelected) {
        if (!item.reportKey) continue;
        try {
          const data = await fetchReportBytes(item.reportKey, item.userId);
          downloaded.push({ name: reportFileName(item.reportKey), data });
        } catch {
          failed += 1;
        }
      }
      if (downloaded.length === 1) {
        saveBytes(
          downloaded[0].data,
          downloaded[0].name,
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
      } else if (downloaded.length > 1) {
        saveBytes(createStoredZip(downloaded), 'reports.zip', 'application/zip');
      }
      if (failed > 0 || downloaded.length === 0) {
        showToast(t('analysis.ERROR'), 'error');
      }
    } finally {
      setDownloadingSelected(false);
    }
  };

  const handleDeleteTransaction = async (transactionId: number) => {
    setDeletingTransactionId(transactionId);
    try {
      await deleteTransaction(transactionId);
      setSelectedRowKeys(keys => keys.filter(key => key !== transactionId));
      await mutate(swrKey);
    } finally {
      setDeletingTransactionId(null);
    }
  };

  const handleDeleteSelected = async () => {
    const ids = selectedRowKeys.map(key => Number(key));
    if (ids.length === 0) return;
    setDeletingSelected(true);
    try {
      await Promise.all(ids.map(id => deleteTransaction(id)));
      setSelectedRowKeys([]);
      await mutate(swrKey);
    } finally {
      setDeletingSelected(false);
    }
  };

  const rowSelection = {
    selectedRowKeys,
    onChange: (newSelectedRowKeys: React.Key[]) => {
      setSelectedRowKeys(newSelectedRowKeys);
    },
  };

  const statusRender = getStatusTagRender(t);
  const dateRender = getDateRender();

  const formatApplyParams = (
    value: Record<string, unknown> | undefined
  ): string => {
    if (value == null || Object.keys(value).length === 0) {
      return '—';
    }
    const lines = Object.entries(value)
      .filter(
        ([, v]) =>
          v != null && v !== '' && !(typeof v === 'number' && Number.isNaN(v))
      )
      .map(([k, v]) => {
        const label = t(`analysis.applyParams.${k}`, { defaultValue: k });
        const id = toPositiveId(v);
        let shown: string;
        if (k === 'placementId' && id) {
          shown = placementNameById.get(id) || String(v);
        } else if ((k === 'posId' || k === 'carWashPosId') && id) {
          shown = posNameById.get(id) || String(v);
        } else if (v !== null && typeof v === 'object') {
          shown = JSON.stringify(v);
        } else {
          shown = String(v);
        }
        return `${label}: ${shown}`;
      });
    return lines.length === 0 ? '—' : lines.join('\n');
  };

  const columnsTransactions = [
    {
      title: t('table.headers.report'),
      dataIndex: 'reportTemplateId',
      key: 'reportTemplateId',
    },
    {
      title: t('table.headers.applyParams'),
      dataIndex: 'applyParams',
      key: 'applyParams',
      width: 280,
      render: (value: Record<string, unknown> | undefined) => (
        <Typography.Paragraph
          className="!mb-0 whitespace-pre-wrap font-mono text-xs text-text02 max-w-[320px]"
          ellipsis={{ rows: 4, expandable: true, symbol: '…' }}
        >
          {formatApplyParams(value)}
        </Typography.Paragraph>
      ),
    },
    {
      title: t('table.columns.status'),
      dataIndex: 'status',
      key: 'status',
      render: statusRender,
    },
    {
      title: t('table.headers.creationStartDate'),
      dataIndex: 'startTemplateAt',
      key: 'startTemplateAt',
      render: dateRender,
    },
    {
      title: t('table.headers.creationEndDate'),
      dataIndex: 'endTemplateAt',
      key: 'endTemplateAt',
      render: dateRender,
    },
    {
      title: '',
      key: 'Download',
      render: (row: {
        id: number;
        status: string;
        reportKey?: string;
        userId: number;
      }) => (
        <Space>
          {row.status === t('analysis.DONE') && row.reportKey && (
            <button
              onClick={() => handleDownload(row.reportKey!, row.userId)}
              className="flex space-x-2 items-center text-primary02"
            >
              <div>{t('tables.Download')}</div>
              <DownloadOutlined className="w-5 h-5" />
            </button>
          )}
          <Popconfirm
            title={t('techTasks.confirmDelete')}
            onConfirm={() => handleDeleteTransaction(row.id)}
            okText={t('common.delete')}
            okType="danger"
            cancelText={t('common.cancel')}
          >
            <Button
              type="link"
              danger
              icon={<DeleteOutlined />}
              loading={deletingTransactionId === row.id}
            >
              {t('common.delete')}
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="ml-12 md:ml-0 mb-5 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-xl sm:text-3xl font-normal text-text01">
            {t('routes.my')}
          </span>
        </div>
      </div>

      <div className="mt-5">
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 w-full lg:w-auto">
            <Input.Search
              placeholder={t('filters.search.placeholder')}
              value={searchValue}
              onChange={handleSearchChange}
              onSearch={handleSearch}
              allowClear
              className="w-full sm:w-72 md:w-80"
              style={{ height: '32px' }}
            />
            <Button
              icon={<UndoOutlined style={{ color: 'orange' }} />}
              className="flex items-center justify-center"
              onClick={() => mutate(swrKey)}
            >
              {t('constants.refresh')}
            </Button>
            <Button
              icon={<DownloadOutlined />}
              disabled={downloadableSelected.length === 0}
              loading={downloadingSelected}
              onClick={handleDownloadSelected}
            >
              {t('analysis.downloadSelected')} ({downloadableSelected.length})
            </Button>
            <Popconfirm
              title={t('techTasks.confirmDelete')}
              onConfirm={handleDeleteSelected}
              disabled={selectedRowKeys.length === 0}
              okText={t('common.delete')}
              okType="danger"
              cancelText={t('common.cancel')}
            >
              <Button
                danger
                icon={<DeleteOutlined />}
                disabled={selectedRowKeys.length === 0}
                loading={deletingSelected}
              >
                {t('finance.del')} ({selectedRowKeys.length})
              </Button>
            </Popconfirm>
          </div>
          <Table
            className="analysis-reports-table"
            rowKey="id"
            rowSelection={rowSelection}
            dataSource={transactions}
            columns={columnsTransactions}
            loading={loadingTransactions}
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: totalCount,
              pageSizeOptions: ALL_PAGE_SIZES,
              showTotal: (total, range) =>
                `${range[0]}–${range[1]} из ${total} операций`,
              onChange: (page, size) => {
                setSelectedRowKeys([]);
                updateSearchParams(searchParams, setSearchParams, {
                  page: String(page),
                  size: String(size),
                });
              },
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default Transactions;
