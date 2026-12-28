import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import useSWR, { mutate } from 'swr';
import {
  Table,
  Button,
  Grid,
  Form,
  DatePicker,
  Input,
  Typography,
  Modal,
} from 'antd';
import { TableProps } from 'antd/es/table';
import EmployeeSalaryFilter from '@/components/ui/Filter/EmployeeSalaryFilter';
import {
  deletePayments,
  getPayments,
  getPaymentsCount,
  getPositions,
  getWorkers,
  PaymentsResponse,
  PaymentUpdateRequest,
  updatePayment,
} from '@/services/api/hr';
import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  ALL_PAGE_SIZES,
} from '@/utils/constants';
import { getCurrencyRender, getDateRender, formatNumber } from '@/utils/tableUnits';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import {
  CloseOutlined,
  DeleteOutlined,
  DownloadOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { usePermissions } from '@/hooks/useAuthStore';
import hasPermission from '@/permissions/hasPermission';
import dayjs from 'dayjs';
import { useUser } from '@/hooks/useUserStore';
import useSWRMutation from 'swr/mutation';
import { useToast } from '@/components/context/useContext';
import { Can } from '@/permissions/Can';
import * as XLSX from 'xlsx';

type TOption = {
  id: number;
  name: string;
};

type TablePayment = PaymentsResponse & {
  hrPosition?: string;
};

type DataType = PaymentUpdateRequest &
  TablePayment & {
    key: string;
    id: number;
  };

interface EditableCellProps extends React.HTMLAttributes<HTMLElement> {
  editing: boolean;
  dataIndex: string;
  inputType: 'number' | 'text' | 'date';
  record: DataType;
  index: number;
}

function cellNumber(value: number | null | undefined): number | '' {
  if (value == null || Number.isNaN(value)) return '';
  return value;
}

function downloadXlsx(rows: (string | number)[][], fileName: string) {
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = rows[0]?.map(header => ({
    wch: Math.max(String(header).length + 2, 14),
  }));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'Расчет ЗП');
  XLSX.writeFile(book, fileName);
}

const EditableCell: React.FC<React.PropsWithChildren<EditableCellProps>> = ({
  editing,
  dataIndex,
  inputType,
  children,
  style,
  ...restProps
}) => {
  const form = Form.useFormInstance();

  const inputNode =
    inputType === 'date' ? (
      <DatePicker
        style={{ width: '150px' }}
        value={form.getFieldValue(dataIndex)}
        onChange={date => form.setFieldValue(dataIndex, date)}
        showTime={true}
      />
    ) : inputType === 'number' ? (
      <Input
        type="number"
        className="w-32"
        suffix={<div className="text-text02">₽</div>}
        value={form.getFieldValue(dataIndex)}
        onChange={e =>
          form.setFieldValue(dataIndex, parseFloat(e.target.value))
        }
      />
    ) : (
      <Input
        value={form.getFieldValue(dataIndex)}
        onChange={e => form.setFieldValue(dataIndex, e.target.value)}
      />
    );

  return (
    <td
      {...restProps}
      style={{
        ...style,
        paddingLeft: '9px',
        paddingTop: '10px',
        paddingBottom: '10px',
      }}
    >
      {editing ? (
        <Form.Item name={dataIndex} style={{ margin: 0 }}>
          {inputNode}
        </Form.Item>
      ) : (
        children
      )}
    </td>
  );
};

const SalaryCalculation: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [data, setData] = useState<DataType[]>([]);
  const [editingKey, setEditingKey] = useState('');
  const { showToast } = useToast();
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [downloading, setDownloading] = useState(false);
  const [modal, contextHolder] = Modal.useModal();

  const userPermissions = usePermissions();
  const user = useUser();

  const screens = Grid.useBreakpoint();

  const startPaymentDateParam = searchParams.get('startPaymentDate');
  const endPaymentDateParam = searchParams.get('endPaymentDate');
  const workerId = Number(searchParams.get('hrWorkerId')) || undefined;
  const currentPage = Number(searchParams.get('page') || DEFAULT_PAGE);
  const pageSize = Number(searchParams.get('size') || DEFAULT_PAGE_SIZE);
  const posId = Number(searchParams.get('posId')) || undefined;

  const startPaymentDate = startPaymentDateParam
    ? new Date(startPaymentDateParam)
    : undefined;
  const endPaymentDate = endPaymentDateParam
    ? new Date(endPaymentDateParam)
    : undefined;

  const { data: paymentsData, isLoading } = useSWR(
    [
      'get-payments',
      startPaymentDate,
      endPaymentDate,
      workerId,
      posId,
      currentPage,
      pageSize,
      user.organizationId
    ],
    () =>
      getPayments({
        startPaymentDate: startPaymentDate,
        endPaymentDate: endPaymentDate,
        hrWorkerId: workerId,
        organizationId: user.organizationId,
        posId: posId,
        page: currentPage,
        size: pageSize,
      }).finally(() => setIsInitialLoading(false)),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const { data: countData } = useSWR(
    [
      'get-payments-count',
      startPaymentDate,
      endPaymentDate,
      workerId,
      posId,
      user.organizationId
    ],
    () =>
      getPaymentsCount({
        startPaymentDate: startPaymentDate,
        endPaymentDate: endPaymentDate,
        hrWorkerId: workerId,
        posId: posId,
        organizationId: user.organizationId,
      }),
    {
      revalidateOnFocus: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const totalCount = countData?.count || 0;

  useEffect(() => {
    if (paymentsData) {
      setData(
        (paymentsData || []).map(item => ({
          ...item,
          paymentId: item.id,
          key: `${item.id}`,
          id: item.id,
        }))
      );
    }
  }, [paymentsData]);

  const { trigger: updatePay, isMutating: updatingPayment } = useSWRMutation(
    ['update-payment'],
    async (
      _,
      {
        arg,
      }: {
        arg: PaymentUpdateRequest;
      }
    ) => {
      return updatePayment(arg);
    }
  );

  const { data: workersData } = useSWR(
    user.organizationId ? ['get-workers', user.organizationId] : null,
    () =>
      getWorkers({
        organizationId: user.organizationId,
      }),
    {
      revalidateOnFocus: false,
    }
  );

  const { data: positionData } = useSWR(
    user.organizationId ? [`get-positions`, user.organizationId] : null,
    () =>
      getPositions({
        organizationId: user.organizationId,
      }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const workers =
    workersData?.map(worker => ({
      name: worker.props.name,
      value: worker.props.id,
    })) || [];

  const adaptedPositionData = positionData?.map(item => ({
    id: item.props.id,
    name: item.props.name,
  }));

  const positionsMap = useMemo(() => {
    const map = new Map<number, string>();
    adaptedPositionData?.forEach((pos: TOption) => {
      map.set(pos.id, pos.name);
    });
    return map;
  }, [positionData]);

  const payments = useMemo<DataType[]>(() => {
    return (
      data?.map(pay => ({
        ...pay,
        id: pay.id,
        hrPosition: positionsMap.get(pay.hrPositionId) ?? undefined,
      })) || []
    );
  }, [data, positionsMap]);

  const isEditing = (record: DataType) => record.key === editingKey;

  const edit = (record: Partial<DataType> & { key: React.Key }) => {
    form.setFieldsValue({
      ...record,
      id: record.id,
      paymentId: record.paymentId, // ✅ include it
      payoutTimestamp: record.payoutTimestamp
        ? dayjs(record.payoutTimestamp)
        : null,
    });
    setEditingKey(record.key);
  };

  const save = async (key: React.Key) => {
    try {
      const row = (await form.validateFields()) as DataType;
      const newData = [...data];
      const index = newData.findIndex(item => key === item.key);

      if (index > -1) {
        const item = newData[index];
        const updatedItem = { ...item, ...row };
        const apiPayload = {
          paymentId: item.paymentId || item.id || row.id,
          prize: updatedItem.prize,
          fine: updatedItem.fine,
          virtualSum: updatedItem.virtualSum,
          comment: updatedItem.comment,
          payoutTimestamp: dayjs(updatedItem.payoutTimestamp).toDate(),
        };

        const result = await updatePay(apiPayload);
        if (result) {
          mutate([
            'get-payments',
            startPaymentDate,
            endPaymentDate,
            workerId,
            currentPage,
            pageSize,
          ]);
          mutate([
            'get-payments-count',
            startPaymentDate,
            endPaymentDate,
            workerId,
            posId,
            user.organizationId,
          ]);
          newData.splice(index, 1, updatedItem);
          setData(newData);
          setEditingKey('');
          showToast(t('success.recordUpdated'), 'success');
        }
      }
    } catch (error) {
      console.log('Update Failed:', error);
      showToast(t('errors.other.failedToUpdateRecord'), 'error');
    }
  };

  const cancel = () => {
    setEditingKey('');
  };

  const handleDeleteRow = async () => {
    modal.confirm({
      title: t('common.title'),
      content: t('common.content'),
      okText: t('common.okText'),
      okType: 'danger',
      cancelText: t('common.cancel'),
      async onOk() {
        try {
          const result = await mutate(
            [`delete-manager-data`],
            () =>
              deletePayments({ ids: selectedRowKeys.map(key => Number(key)) }),
            false
          );

          if (result) {
            mutate([
              'get-payments',
              startPaymentDate,
              endPaymentDate,
              workerId,
              currentPage,
              pageSize,
            ]);
            mutate([
              'get-payments-count',
              startPaymentDate,
              endPaymentDate,
              workerId,
              posId,
              user.organizationId,
            ]);
            setSelectedRowKeys([]);
            if (selectedRowKeys.includes(editingKey)) {
              setEditingKey('');
            }
          }
        } catch (error) {
          console.error('Error deleting nomenclature:', error);
        }
      },
      onCancel() {
        showToast(t('info.deleteCancelled'), 'info');
      },
    });
  };

  const currencyRender = getCurrencyRender();
  const dateRender = getDateRender();

  const rowSelection = {
    selectedRowKeys,
    onChange: (newSelectedRowKeys: React.Key[]) => {
      setSelectedRowKeys(newSelectedRowKeys);
    },
    fixed: true,
  };

  const columnsSalaryCalculation = [
    {
      title: t('hr.full'),
      dataIndex: 'name',
      key: 'name',
      width: 220,
      fixed: 'left' as const,
      editable: false,
    },
    {
      title: t('roles.position'),
      dataIndex: 'hrPosition',
      key: 'hrPosition',
      width: 180,
      fixed: 'left' as const,
      render: (value: string) => value || '—',
      editable: false,
    },
    {
      title: t('table.headers.monthCalculation'),
      dataIndex: 'billingMonth',
      key: 'billingMonth',
      width: 140,
      fixed: 'left' as const,
      render: (_: unknown, record: DataType) =>
        record.billingMonth ? dayjs(record.billingMonth).format('MM.YYYY') : '—',
      editable: false,
    },
    {
      title: t('hr.paymentDate'),
      dataIndex: 'paymentDate',
      key: 'paymentDate',
      render: dateRender,
      editable: true,
    },
    {
      title: t('hr.dailySalary'),
      dataIndex: 'dailySalary',
      key: 'dailySalary',
      render: currencyRender,
      editable: false,
    },
    {
      title: t('validation.bonusPayout'),
      dataIndex: 'bonusPayout',
      key: 'bonusPayout',
      render: currencyRender,
      editable: false,
    },
    {
      title: t('hr.numberOfShiftsWorked'),
      dataIndex: 'numberOfShiftsWorked',
      key: 'numberOfShiftsWorked',
      render: (value: number | null | undefined) =>
        value == null ? '—' : value,
      editable: false,
    },
    {
      title: t('hr.prepaymentSum'),
      dataIndex: 'prepaymentSum',
      key: 'prepaymentSum',
      render: currencyRender,
      editable: false,
    },
    {
      title: t('hr.paymentSum'),
      dataIndex: 'paymentSum',
      key: 'paymentSum',
      render: currencyRender,
      editable: false,
    },
    {
      title: t('finance.prize'),
      dataIndex: 'prize',
      key: 'prize',
      render: currencyRender,
      editable: true,
    },
    {
      title: t('finance.fine'),
      dataIndex: 'fine',
      key: 'fine',
      render: currencyRender,
      editable: true,
    },
    {
      title: t('table.headers.cashlessSum'),
      dataIndex: 'virtualSum',
      key: 'virtualSum',
      render: currencyRender,
      editable: true,
    },
    {
      title: t('table.headers.toBePaid'),
      dataIndex: 'totalPayment',
      key: 'totalPayment',
      sorter: (a: DataType, b: DataType) => a.totalPayment - b.totalPayment,
      render: currencyRender,
      editable: false,
    },
    {
      title: t('table.headers.total'),
      dataIndex: 'totalPaymentFinal',
      key: 'totalPaymentFinal',
      sorter: (a: DataType, b: DataType) =>
        a.totalPaymentFinal - b.totalPaymentFinal,
      render: currencyRender,
      editable: false,
    },
    {
      title: t('equipment.comment'),
      dataIndex: 'comment',
      key: 'comment',
      render: (value: string | null | undefined) => value || '—',
      editable: true,
    },
    {
      title: t('marketing.operations'),
      dataIndex: 'operation',
      width: '15%',
      render: (_: unknown, record: DataType) => {
        const editable = isEditing(record);
        return (
          <Can
            requiredPermissions={[
              { action: 'manage', subject: 'Hr' },
              { action: 'delete', subject: 'Hr' },
            ]}
            userPermissions={userPermissions}
          >
            {allowed =>
              allowed && (
                <div>
                  {editable ? (
                    <span className="flex space-x-4">
                      <Button onClick={cancel}>
                        {t('organizations.cancel')}
                      </Button>
                      <Button
                        onClick={() => save(record.key)}
                        type="primary"
                        loading={updatingPayment}
                      >
                        {t('routes.save')}
                      </Button>
                    </span>
                  ) : (
                    <Typography.Link
                      disabled={editingKey !== ''}
                      onClick={() => edit(record)}
                    >
                      {t('actions.edit')}
                    </Typography.Link>
                  )}
                </div>
              )
            }
          </Can>
        );
      },
    },
  ];

  const mergedColumns: TableProps<DataType>['columns'] =
    columnsSalaryCalculation.map(col => {
      if (!col.editable) {
        return col;
      }
      return {
        ...col,
        onCell: (record: DataType) => ({
          record,
          inputType:
            col.dataIndex === 'payoutTimestamp'
              ? 'date'
              : col.dataIndex === 'sum'
                ? 'number'
                : 'text',
          dataIndex: col.dataIndex,
          title: col.title,
          editing: isEditing(record),
        }),
      };
    });

  const calculateTotals = () => {
    if (!payments || payments.length === 0) return null;

    const totals = {
      numberOfShiftsWorked: 0,
      prepaymentSum: 0,
      paymentSum: 0,
      prize: 0,
      fine: 0,
      virtualSum: 0,
      totalPayment: 0,
      totalPaymentFinal: 0,
    };

    payments.forEach(item => {
      totals.numberOfShiftsWorked += item.numberOfShiftsWorked || 0;
      totals.prepaymentSum += item.prepaymentSum || 0;
      totals.paymentSum += item.paymentSum || 0;
      totals.prize += item.prize || 0;
      totals.fine += item.fine || 0;
      totals.virtualSum += item.virtualSum || 0;
      totals.totalPayment += item.totalPayment || 0;
      totals.totalPaymentFinal += item.totalPaymentFinal || 0;
    });

    return totals;
  };

  const totalsRow = calculateTotals();

  const allowed = hasPermission(
    [
      { action: 'manage', subject: 'Hr' },
      { action: 'create', subject: 'Hr' }
    ],
    userPermissions
  );

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const rows = await getPayments({
        startPaymentDate,
        endPaymentDate,
        hrWorkerId: workerId,
        organizationId: user.organizationId,
        posId,
      });
      const header = [
        t('hr.full'),
        t('roles.position'),
        t('table.headers.monthCalculation'),
        t('hr.paymentDate'),
        t('hr.dailySalary'),
        t('validation.bonusPayout'),
        t('hr.numberOfShiftsWorked'),
        t('hr.prepaymentSum'),
        t('hr.paymentSum'),
        t('finance.prize'),
        t('finance.fine'),
        t('table.headers.cashlessSum'),
        t('table.headers.toBePaid'),
        t('table.headers.total'),
        t('equipment.comment'),
      ];
      const lines: (string | number)[][] = rows.map(row => [
        row.name || '',
        positionsMap.get(row.hrPositionId) || '',
        row.billingMonth ? dayjs(row.billingMonth).format('MM.YYYY') : '',
        dateRender(row.paymentDate),
        cellNumber(row.dailySalary),
        cellNumber(row.bonusPayout),
        cellNumber(row.numberOfShiftsWorked),
        cellNumber(row.prepaymentSum),
        cellNumber(row.paymentSum),
        cellNumber(row.prize),
        cellNumber(row.fine),
        cellNumber(row.virtualSum),
        cellNumber(row.totalPayment),
        cellNumber(row.totalPaymentFinal),
        row.comment || '',
      ]);
      const totals = rows.reduce(
        (acc, row) => {
          acc.numberOfShiftsWorked += row.numberOfShiftsWorked || 0;
          acc.prepaymentSum += row.prepaymentSum || 0;
          acc.paymentSum += row.paymentSum || 0;
          acc.prize += row.prize || 0;
          acc.fine += row.fine || 0;
          acc.virtualSum += row.virtualSum || 0;
          acc.totalPayment += row.totalPayment || 0;
          acc.totalPaymentFinal += row.totalPaymentFinal || 0;
          return acc;
        },
        {
          numberOfShiftsWorked: 0,
          prepaymentSum: 0,
          paymentSum: 0,
          prize: 0,
          fine: 0,
          virtualSum: 0,
          totalPayment: 0,
          totalPaymentFinal: 0,
        }
      );
      lines.push([
        t('finance.total'),
        '',
        '',
        '',
        '',
        '',
        cellNumber(totals.numberOfShiftsWorked),
        cellNumber(totals.prepaymentSum),
        cellNumber(totals.paymentSum),
        cellNumber(totals.prize),
        cellNumber(totals.fine),
        cellNumber(totals.virtualSum),
        cellNumber(totals.totalPayment),
        cellNumber(totals.totalPaymentFinal),
        '',
      ]);
      downloadXlsx([header, ...lines], 'Расчет_ЗП.xlsx');
    } catch {
      showToast(t('errors.other.errorCreatingReport'), 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div>
      {contextHolder}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span
            className={`text-xl sm:text-3xl font-normal text-text01 ${screens.md ? '' : 'ml-12'}`}
          >
            {t('routes.salary')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            icon={<DownloadOutlined />}
            className={`btn-outline-primary ${screens.md ? '' : 'ant-btn-icon-only'}`}
            loading={downloading}
            disabled={totalCount === 0}
            onClick={handleDownload}
          >
            {screens.md && t('tables.Download')}
          </Button>
          {allowed && (
            <Button
              icon={<PlusOutlined />}
              className={`btn-primary ${screens.md ? '' : 'ant-btn-icon-only'}`}
              onClick={() => navigate('/hr/salary/creation')}
            >
              {screens.md && t('routes.calc')}
            </Button>
          )}
        </div>
      </div>

      <div className="mt-5">
        <EmployeeSalaryFilter period count={totalCount} workers={workers} />
        <Form form={form} component={false}>
          <Table
            dataSource={payments}
            columns={mergedColumns}
            rowSelection={rowSelection}
            components={{
              body: {
                cell: EditableCell,
              },
            }}
            loading={isLoading || isInitialLoading}
            scroll={{ x: 'max-content' }}
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: totalCount,
              showSizeChanger: true,
              pageSizeOptions: ALL_PAGE_SIZES,
              showTotal: (total, range) =>
                `${range[0]}–${range[1]} из ${total} сотрудников`,
              onChange: (page, size) =>
                updateSearchParams(searchParams, setSearchParams, {
                  page: String(page),
                  size: String(size),
                }),
            }}
            summary={() => {
              if (!totalsRow) return null;
              return (
                <Table.Summary fixed>
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0}>
                      <span className="font-bold">{t('finance.total')}</span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={1} />
                    <Table.Summary.Cell index={2} />
                    <Table.Summary.Cell index={3} />
                    <Table.Summary.Cell index={4} />
                    <Table.Summary.Cell index={5} />
                    <Table.Summary.Cell index={6} />
                    <Table.Summary.Cell index={7}>
                      <span className="font-bold">
                        {formatNumber(totalsRow.numberOfShiftsWorked)}
                      </span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={8}>
                      <span className="font-bold">
                        {currencyRender(totalsRow.prepaymentSum)}
                      </span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={9}>
                      <span className="font-bold">
                        {currencyRender(totalsRow.paymentSum)}
                      </span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={10}>
                      <span className="font-bold">
                        {currencyRender(totalsRow.prize)}
                      </span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={11}>
                      <span className="font-bold">
                        {currencyRender(totalsRow.fine)}
                      </span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={12}>
                      <span className="font-bold">
                        {currencyRender(totalsRow.virtualSum)}
                      </span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={13}>
                      <span className="font-bold">
                        {currencyRender(totalsRow.totalPayment)}
                      </span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={14}>
                      <span className="font-bold">
                        {currencyRender(totalsRow.totalPaymentFinal)}
                      </span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={15} />
                  </Table.Summary.Row>
                </Table.Summary>
              );
            }}
          />
        </Form>
        {selectedRowKeys.length > 0 && (
          <Can requiredPermissions={[
            { action: 'delete', subject: 'Hr' },
            { action: 'manage', subject: 'Hr' }
          ]} userPermissions={userPermissions}>
            {allowed => allowed && (
              <div className="fixed bottom-2 sm:bottom-4 left-2 sm:left-1/2 right-2 sm:right-auto sm:transform sm:-translate-x-1/2 z-50">
                <div className="bg-blue-500 text-white px-3 py-2 sm:px-4 sm:py-3 rounded-lg shadow-lg flex items-center justify-between sm:justify-center gap-2 sm:gap-4 max-w-full sm:max-w-none">
                  <div className="flex items-center gap-2 sm:gap-4">
                    <Button
                      type="text"
                      icon={<CloseOutlined />}
                      onClick={() => setSelectedRowKeys([])}
                      className="text-white hover:text-gray-200 p-0 h-auto flex-shrink-0"
                    />
                    <span className="text-xs sm:text-sm font-medium truncate">
                      {t('techTasks.selectedTasks', {
                        count: selectedRowKeys.length,
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-4">
                    <div className="w-px h-4 bg-white hidden sm:block"></div>
                    <Button
                      type="text"
                      icon={<DeleteOutlined />}
                      onClick={handleDeleteRow}
                      className="text-white hover:text-gray-200 p-0 h-auto flex-shrink-0"
                    >
                      <span className="hidden sm:inline">
                        {t('techTasks.delete')}
                      </span>
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </Can>
        )}
      </div>
    </div>
  );
};

export default SalaryCalculation;
