import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Notification from '@ui/Notification.tsx';
import useSWR from 'swr';
import {
  getWorkers,
  getWorkersCount,
  StatusWorkers,
  WorkerResponse,
} from '@/services/api/equipment';
import { usePermissions } from '@/hooks/useAuthStore';
import { Button, Select, Table, Tooltip } from 'antd';
import hasPermission from '@/permissions/hasPermission';
import { EditOutlined, PlusOutlined } from '@ant-design/icons';
import { ColumnsType } from 'antd/es/table';
import { getStatusTagRender } from '@/utils/tableUnits';
import EmployeeCreationDrawer from './EmployeeCreationDrawer';
import EmployeeUpdateModal from './EmployeeUpdateModal';
import { useColumnSelector } from '@/hooks/useTableColumnSelector';
import ColumnSelector from '@/components/ui/Table/ColumnSelector';
import { useSearchParams } from 'react-router-dom';
import {
  ALL_PAGE_SIZES,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
} from '@/utils/constants';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import { useUser } from '@/hooks/useUserStore';
import GeneralFilters from '@/components/ui/Filter/GeneralFilters';
import { getRoles } from '@/services/api/organization';

const LATIN_NAME = /^[A-Za-z]/;

function compareEmployeeNames(left: string, right: string): number {
  const leftName = left.trim();
  const rightName = right.trim();
  const leftLatin = LATIN_NAME.test(leftName);
  const rightLatin = LATIN_NAME.test(rightName);

  if (leftLatin !== rightLatin) {
    return leftLatin ? -1 : 1;
  }

  return leftName.localeCompare(rightName, leftLatin ? 'en' : 'ru', {
    sensitivity: 'base',
  });
}

const ListOfEmployees: React.FC = () => {
  const { t } = useTranslation();
  const [isModalOpenUpdate, setIsModalOpenUpdate] = useState(false);
  const [isModalOpenCreation, setIsModalOpenCreation] = useState(false);
  const [workerId, setWorkerId] = useState(0);
  const userPermissions = usePermissions();
  const user = useUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const roleId = Number(searchParams.get('roleId')) || undefined;
  const status = searchParams.get('status') || undefined;
  const name = searchParams.get('search') || undefined;
  const currentPage = Number(searchParams.get('page') || DEFAULT_PAGE);
  const pageSize = Number(searchParams.get('size') || DEFAULT_PAGE_SIZE);
  const hasActiveFilters = Boolean(roleId || status || name);

  const { data: workerData, isLoading: loadingWorkers } = useSWR(
    user.organizationId
      ? [
          'get-worker',
          user.organizationId,
          currentPage,
          pageSize,
          roleId,
          status,
          name,
        ]
      : null,
    () => {
      return getWorkers(Number(user.organizationId!)!, {
        page: currentPage,
        size: pageSize,
        roleId: roleId,
        status: status as StatusWorkers,
        name: name,
      });
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const { data: workerCount } = useSWR(
    user.organizationId ? [`get-workers-count`, user.organizationId] : null,
    () => getWorkersCount(Number(user.organizationId!)!),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  // worker-count ignores role/status/search, so filtered total comes from the full filtered list.
  const { data: filteredWorkers } = useSWR(
    user.organizationId && hasActiveFilters
      ? [
          'get-workers-filtered-count',
          user.organizationId,
          roleId,
          status,
          name,
        ]
      : null,
    () =>
      getWorkers(Number(user.organizationId!)!, {
        roleId: roleId,
        status: status as StatusWorkers,
        name: name,
      }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const totalWorkers = hasActiveFilters
    ? (filteredWorkers?.length ?? 0)
    : (workerCount?.count ?? 0);

  const { data: rolesData } = useSWR([`get-role`], () => getRoles(), {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    keepPreviousData: true,
    shouldRetryOnError: false,
  });

  const workers =
    workerData?.map(item => ({
      ...item,
      name: `${item.surname} ${item.name} ${item.middlename}`,
      status: t(`tables.${item.status}`),
      createdAt: item.createAt
        ? new Date(item.createAt).toLocaleDateString('ru-RU')
        : 'N/A',
    }))
      .sort((a, b) => compareEmployeeNames(a.name, b.name)) || [];

  const handleUpdate = (rowId: number) => {
    setWorkerId(rowId);
    setIsModalOpenUpdate(true);
  };

  const allowed = hasPermission(
    [
      { action: 'manage', subject: 'Organization' },
      { action: 'update', subject: 'Organization' }
    ],
    userPermissions
  );

  const statusRender = getStatusTagRender(t);

  const columnsEmployees: ColumnsType<WorkerResponse> = [
    {
      title: t('table.headers.name'),
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: t('table.headers.roleName'),
      dataIndex: 'roleName',
      key: 'roleName',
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
    },
  ];

  if (allowed) {
    columnsEmployees.push({
      title: t('routes.edit'),
      dataIndex: 'actions',
      key: 'actions',
      render: (_: unknown, record: { id: number }) => (
        <Tooltip title="Редактировать">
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

  const {
    checkedList,
    setCheckedList,
    options: columnOptions,
    visibleColumns,
  } = useColumnSelector(columnsEmployees, 'employees-columns');

  const onCloseCreation = () => {
    setIsModalOpenCreation(false);
  };

  const onCloseUpdate = () => {
    setIsModalOpenUpdate(false);
  };

  return (
    <div>
      <div className="ml-12 md:ml-0 mb-5 flex items-start justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-xl sm:text-3xl font-normal text-text01">
            {t('routes.listOf')}
          </span>
        </div>
        {allowed && (
          <Button
            icon={<PlusOutlined />}
            className="btn-primary"
            onClick={() => setIsModalOpenCreation(true)}
          >
            <div className="hidden sm:flex">{t('routes.add')}</div>
          </Button>
        )}
      </div>
      <div className="mt-5">
        <Notification
          title={t('roles.access')}
          message={t('roles.change')}
          message2={t('roles.then')}
          showEmp={true}
        />
        <GeneralFilters
          count={totalWorkers}
          display={['count', 'search']}
        >
          <div>
            <label className="block mb-1 text-sm font-medium text-gray-700">
              {t('warehouse.category')}
            </label>
            <Select
              showSearch
              allowClear={true}
              className="w-full sm:w-80"
              options={rolesData?.map(item => ({
                label: item.name,
                value: String(item.id),
              }))}
              value={searchParams.get('roleId') || undefined}
              onChange={value => {
                updateSearchParams(searchParams, setSearchParams, {
                  roleId: value,
                  page: DEFAULT_PAGE,
                });
              }}
            />
          </div>
          <div>
            <label className="block mb-1 text-sm font-medium text-gray-700">
              {t('constants.status')}
            </label>
            <Select
              showSearch
              allowClear={true}
              className="w-full sm:w-80"
              options={[
                { label: t('tables.ACTIVE'), value: StatusWorkers.ACTIVE },
                { label: t('tables.BLOCKED'), value: StatusWorkers.BLOCKED },
                {
                  label: t('tables.VERIFICATE'),
                  value: StatusWorkers.VERIFICATE,
                },
                { label: t('tables.DELETED'), value: StatusWorkers.DELETED },
              ]}
              value={searchParams.get('status') || undefined}
              onChange={value => {
                updateSearchParams(searchParams, setSearchParams, {
                  status: value,
                  page: DEFAULT_PAGE,
                });
              }}
            />
          </div>
        </GeneralFilters>
        <ColumnSelector
          checkedList={checkedList}
          options={columnOptions}
          onChange={setCheckedList}
        />
        <Table
          dataSource={workers}
          columns={visibleColumns}
          loading={loadingWorkers}
          scroll={{ x: 'max-content' }}
          pagination={{
            current: currentPage,
            pageSize: pageSize,
            total: totalWorkers,
            pageSizeOptions: ALL_PAGE_SIZES,
            showSizeChanger: true,
            showTotal: (total, range) =>
              `${range[0]}–${range[1]} из ${total} пользователей`,
            onChange: (page, size) =>
              updateSearchParams(searchParams, setSearchParams, {
                page: String(page),
                size: String(size),
              }),
          }}
        />
        <EmployeeUpdateModal
          open={isModalOpenUpdate}
          onClose={onCloseUpdate}
          workerId={workerId}
        />
        <EmployeeCreationDrawer
          open={isModalOpenCreation}
          onClose={onCloseCreation}
        />
      </div>
    </div>
  );
};

export default ListOfEmployees;
