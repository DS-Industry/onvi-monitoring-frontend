import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { debounce } from 'lodash';
import {
  getTechTaskExecution,
  StatusTechTask,
  bulkDeleteTechTasks,
  BulkDeleteTechTasksBody,
} from '@/services/api/equipment';
import useSWR from 'swr';
import { Table, Modal, Button, Checkbox, Input, Tooltip } from 'antd';
import { DeleteOutlined, CloseOutlined, PlusOutlined, StarOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import {
  ALL_PAGE_SIZES,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
} from '@/utils/constants';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import { getStatusTagRender, getTagRender } from '@/utils/tableUnits';
import { ColumnsType } from 'antd/es/table';
import { useToast } from '@/hooks/useToast';
import ColumnSelectorV2 from '@/components/ui/Table/ColumnSelectorV2';
import FilterTechTasks from './FilterTechTasks';
import { useUser } from '@/hooks/useUserStore';
import { getAvatarColorClasses } from '@/utils/avatarColors';
import { Can } from '@/permissions/Can';
import { usePermissions } from '@/hooks/useAuthStore';
import CreateTechTaskModal from './Modals/CreateTechTaskModal';
import UpdateTechTaskModal from './Modals/UpdateTechTaskModal';
import { TechTaskReadAllDisplay } from '@/types/techTaskDisplay';
import { getTechTaskDeadlineKind } from './deadlineDisplay';

const TechTasks: React.FC = () => {
  const { t } = useTranslation();
  const { showToast } = useToast();

  const [searchParams, setSearchParams] = useSearchParams();

  const posId = Number(searchParams.get('posId')) || undefined;
  const status = (searchParams.get('status') as StatusTechTask) || undefined;
  const currentPage = Number(searchParams.get('page') || DEFAULT_PAGE);
  const pageSize = Number(searchParams.get('size') || DEFAULT_PAGE_SIZE);
  const name = searchParams.get('name') || undefined;
  const tags = searchParams.get('tags')?.split(',').map(tag => tag.trim()) || undefined;
  const startDate = searchParams.get('startDate') || undefined;
  const endDate = searchParams.get('endDate') || undefined;

  const swrKey = useMemo(
    () => `get-tech-tasks-${currentPage}-${pageSize}-${posId}-${status}-${name}-${tags?.join(',')}-${startDate}-${endDate}`,
    [currentPage, pageSize, posId, status, name, tags, startDate, endDate]
  );

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [searchValue, setSearchValue] = useState(name || '');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [selectedTechTaskId, setSelectedTechTaskId] = useState<number | undefined>();

  const user = useUser();
  const userPermissions = usePermissions();
  const [modal, contextHolder] = Modal.useModal();

  const debouncedSearch = useCallback(
    debounce((value: string) => {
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

  useEffect(() => {
    if (!searchParams.get('assigned')) return;
    updateSearchParams(searchParams, setSearchParams, { assigned: undefined });
  }, [searchParams, setSearchParams]);

  const { data, isLoading: techTasksLoading, mutate } = useSWR(
    user.organizationId ? swrKey : null,
    () =>
      getTechTaskExecution({
        posId: posId,
        status: status,
        page: currentPage,
        size: pageSize,
        organizationId: user.organizationId,
        name: name,
        tags: tags,
        startDate: startDate,
        endDate: endDate,
      }).finally(() => {
        setIsInitialLoading(false);
      }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const techTasks: TechTaskReadAllDisplay[] = useMemo(
    () =>
      data?.techTaskReadAll?.map(item => ({
        ...item,
        type: t(`tables.${item.type}`),
        statusCode: item.status,
        status: t(`techTasks.statuses.${item.status}`, {
          defaultValue: t(`tables.${item.status}`),
        }),
      })) || [],
    [data, t]
  );

  const renderStatus = getStatusTagRender(t);

  const deadlineRender = (_: unknown, record: TechTaskReadAllDisplay) => {
    const deadline = getTechTaskDeadlineKind(record.endSpecifiedDate, record.statusCode);
    if (deadline.kind === 'empty') {
      return '—';
    }

    const formattedDate = deadline.date.format('D MMMM YYYY');

    if (deadline.kind === 'date') {
      return formattedDate;
    }

    const label =
      deadline.kind === 'overdue'
        ? t('techTasks.deadlineOverdue', { count: deadline.days })
        : deadline.kind === 'today'
          ? t('techTasks.deadlineToday')
          : t('techTasks.deadlineTomorrow');

    return (
      <Tooltip title={formattedDate}>
        <span
          className={
            deadline.kind === 'overdue'
              ? 'font-medium text-red-600'
              : deadline.kind === 'today'
                ? 'font-medium text-orange-600'
                : 'text-gray-800'
          }
        >
          {label}
        </span>
      </Tooltip>
    );
  };

  const handleBulkDelete = () => {
    const selectedTasks = techTasks.filter(task => selectedRowKeys.includes(task.id));
    const taskIds = selectedRowKeys.map(key => Number(key));

    modal.confirm({
      title: t('techTasks.confirmDelete'),
      content: t('techTasks.confirmDeleteMessage', { count: selectedTasks.length }),
      okText: t('techTasks.delete'),
      okType: 'danger',
      cancelText: t('organizations.cancel'),
      async onOk() {
        try {
          if (!user.organizationId) {
            showToast(t('errors.other.unexpectedErrorOccurred'), 'error');
            return;
          }

          const bulkDeleteBody: BulkDeleteTechTasksBody = {
            ids: taskIds,
            ...(posId && { posId }),
            organizationId: user.organizationId,
          };

          await bulkDeleteTechTasks(bulkDeleteBody);
          setSelectedRowKeys([]);
          await mutate();
          showToast(t('techTasks.deleteSuccess'), 'success');
        } catch (error) {
          showToast(t('techTasks.deleteError'), 'error');
        }
      },
    });
  };

  const handleSearch = (value: string) => {
    setSearchValue(value);
    debouncedSearch(value);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);
    debouncedSearch(value);
  };

  const handleCreateTask = () => {
    setCreateModalOpen(true);
  };

  const handleUpdateTask = (techTask: TechTaskReadAllDisplay) => {
    setSelectedTechTaskId(techTask.id);
    setUpdateModalOpen(true);
  };

  const handleCreateSuccess = () => {
    mutate();
  };

  const columnsTechTasks: ColumnsType<TechTaskReadAllDisplay> = [
    {
      title: (
        <Checkbox
          indeterminate={selectedRowKeys.length > 0 && selectedRowKeys.length < techTasks.length}
          checked={techTasks.length > 0 && selectedRowKeys.length === techTasks.length}
          onChange={(e) => {
            if (e.target.checked) {
              setSelectedRowKeys(techTasks.map(task => task.id));
            } else {
              setSelectedRowKeys([]);
            }
          }}
        />
      ),
      dataIndex: 'checkbox',
      key: 'checkbox',
      width: 50,
      render: (_: unknown, record: TechTaskReadAllDisplay) => (
        <Checkbox
          checked={selectedRowKeys.includes(record.id)}
          onChange={(e) => {
            if (e.target.checked) {
              setSelectedRowKeys([...selectedRowKeys, record.id]);
            } else {
              setSelectedRowKeys(selectedRowKeys.filter(key => key !== record.id));
            }
          }}
        />
      ),
    },
    {
      title: t('techTasks.columns.number'),
      dataIndex: 'id',
      key: 'id',
      width: 60,
      fixed: 'left',
    },
    {
      title: t('techTasks.columns.carWashBranch'),
      dataIndex: 'posName',
      key: 'posName',
      width: 200,
      minWidth: 150,
      render: (value: string) => value || '—',
    },
    {
      title: t('techTasks.columns.workName'),
      dataIndex: 'name',
      key: 'name',
      width: 250,
      minWidth: 200,
      render: (text, record) => {
        return (
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleUpdateTask(record)}
              className="text-blue-500 hover:text-blue-700 font-semibold text-left truncate"
            >
              {text || '—'}
            </button>
            {record.templateToNextCreate && (
              <Tooltip title={t('techTasks.mainTaskTooltip')}>
                <span className="ml-1 inline-flex flex-shrink-0">
                  <StarOutlined
                    style={{
                      color: '#FFD700',
                      fontSize: '16px',
                    }}
                  />
                </span>
              </Tooltip>
            )}
          </div>
        );
      },
    },
    {
      title: t('techTasks.columns.status'),
      dataIndex: 'status',
      key: 'status',
      width: 120,
      minWidth: 100,
      render: (status: string) => (status ? renderStatus(status) : '—'),
    },
    {
      title: t('techTasks.columns.workType'),
      dataIndex: 'type',
      key: 'type',
      width: 120,
      minWidth: 100,
      render: (value: string) => value || '—',
    },
    {
      title: t('techTasks.columns.tags'),
      dataIndex: 'tags',
      key: 'tags',
      width: 150,
      minWidth: 120,
      render: value => getTagRender(value),
    },
    {
      title: t('techTasks.columns.deadline'),
      dataIndex: 'endSpecifiedDate',
      key: 'endSpecifiedDate',
      width: 190,
      minWidth: 150,
      render: deadlineRender,
    },
    {
      title: t('techTasks.columns.author'),
      dataIndex: 'createdBy',
      key: 'createdBy',
      width: 120,
      minWidth: 100,
      render: (_: unknown, record: TechTaskReadAllDisplay) => {
        if (!record.createdBy) {
          return '—';
        }

        const { firstName, lastName, id } = record.createdBy;
        const firstInitial = firstName && firstName.length > 0 ? firstName.charAt(0) : '';
        const lastInitial = lastName && lastName.length > 0 ? lastName.charAt(0) : '';
        const initials = `${firstInitial}${lastInitial}`.toUpperCase();
        const fullName = `${firstName || ''} ${lastName || ''}`.trim();
        const avatarColors = getAvatarColorClasses(id);

        return (
          <div className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium ${avatarColors}`}
              title={fullName}
            >
              {initials}
            </div>
            <span className="text-sm text-gray-700 truncate">
              {fullName || '—'}
            </span>
          </div>
        );
      },
    },
    {
      title: t('techTasks.columns.executor'),
      dataIndex: 'executor',
      key: 'executor',
      width: 120,
      minWidth: 100,
      render: (_: unknown, record: TechTaskReadAllDisplay) => {
        if (!record.executor) {
          return '—';
        }

        const { firstName, lastName, id } = record.executor;
        const firstInitial = firstName && firstName.length > 0 ? firstName.charAt(0) : '';
        const lastInitial = lastName && lastName.length > 0 ? lastName.charAt(0) : '';
        const initials = `${firstInitial}${lastInitial}`.toUpperCase();
        const fullName = `${firstName || ''} ${lastName || ''}`.trim();
        const avatarColors = getAvatarColorClasses(id);

        return (
          <div className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium ${avatarColors}`}
              title={fullName}
            >
              {initials}
            </div>
            <span className="text-sm text-gray-700 truncate">
              {fullName || '—'}
            </span>
          </div>
        );
      },
    },
  ];

  const { ColumnSelector, visibleColumns } = ColumnSelectorV2({
    columns: columnsTechTasks,
    storageKey: 'tech-tasks-columns-v2',
  });

  return (
    <>
      {contextHolder}
      <div className="ml-4 sm:ml-8 md:ml-12 lg:ml-0 mb-5">
        <div className="flex items-center space-x-2">
          <span className="ms-10 md:ms-0 text-lg sm:text-xl md:text-2xl lg:text-3xl font-normal text-text01">
            {t('routes.technicalTasks')}
          </span>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 lg:gap-4 mb-6 px-4 sm:px-6 md:px-8 lg:px-0">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 w-full lg:w-auto">
          <Input.Search
            placeholder={t('techTasks.searchPlaceholder')}
            value={searchValue}
            onChange={handleSearchChange}
            onSearch={handleSearch}
            allowClear
            className="w-full sm:w-72 md:w-80"
            style={{ height: '32px' }}
          />
          <div className="flex items-center gap-2 sm:gap-3">
            <div style={{ height: '32px' }}>
              <FilterTechTasks display={['status', 'tags', 'dateRange', 'branch']} />
            </div>
            <div style={{ height: '32px' }}>
              {ColumnSelector}
            </div>
          </div>
        </div>

        <Can
          requiredPermissions={[
            { action: 'manage', subject: 'TechTask' },
            { action: 'create', subject: 'TechTask' },
          ]}
          userPermissions={userPermissions}
        >
          {allowed =>
            allowed && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                className="btn-primary w-full sm:w-auto"
                style={{ height: '32px', paddingTop: '4px', paddingBottom: '4px' }}
                onClick={handleCreateTask}
              >
                <span className="hidden sm:inline">{t('techTasks.createTask')}</span>
                <span className="sm:hidden">{t('techTasks.createTask')}</span>
              </Button>
            )
          }
        </Can>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-full max-w-full">
          <Table<TechTaskReadAllDisplay>
            dataSource={techTasks}
            columns={visibleColumns}
            rowKey="id"
            loading={techTasksLoading || isInitialLoading}
            scroll={{ x: 'max-content' }}
            className="responsive-table"
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: data?.totalCount || 0,
              pageSizeOptions: ALL_PAGE_SIZES,
              showTotal: (total, range) =>
                `${range[0]}-${range[1]} / ${total}`,
              onChange: (page, size) => {
                updateSearchParams(searchParams, setSearchParams, {
                  page: String(page),
                  size: String(size),
                });
              },
              responsive: true,
              showSizeChanger: true,
              showQuickJumper: true,
            }}
          />
        </div>
      </div>

      {selectedRowKeys.length > 0 && (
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
                {t('techTasks.selectedTasks', { count: selectedRowKeys.length })}
              </span>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <div className="w-px h-4 bg-white hidden sm:block"></div>
              <Can
                requiredPermissions={[
                  { action: 'manage', subject: 'TechTask' },
                  { action: 'update', subject: 'TechTask' },
                ]}
                userPermissions={userPermissions}
              >
                {allowed => allowed && (
                  <Button
                    type="text"
                    icon={<DeleteOutlined />}
                    onClick={handleBulkDelete}
                    className="text-white hover:text-gray-200 p-0 h-auto flex-shrink-0"
                  >
                    <span className="hidden sm:inline">{t('techTasks.delete')}</span>
                  </Button>
                )}
              </Can>
            </div>
          </div>
        </div>
      )}

      <CreateTechTaskModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={handleCreateSuccess}
      />
      <UpdateTechTaskModal
        open={updateModalOpen}
        onClose={() => {
          setUpdateModalOpen(false);
          setSelectedTechTaskId(undefined);
        }}
        techTaskId={selectedTechTaskId}
        onSuccess={handleCreateSuccess}
      />
    </>
  );
};

export default TechTasks;
