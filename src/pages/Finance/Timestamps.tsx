import Button from '@/components/ui/Button/Button';
import SearchDropdownInput from '@/components/ui/Input/SearchDropdownInput';
import { getPoses } from '@/services/api/equipment';
import { getTimestamp, postTimestamp } from '@/services/api/finance';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import useSWRMutation from 'swr/mutation';
import { useToast } from '@/components/context/useContext';
import { Table } from 'antd';
import dayjs from 'dayjs';
import { useSearchParams } from 'react-router-dom';
import {
  POS_FILTER_KEYS,
  updateSearchParamsPersisted,
} from '@/utils/filterStorage';
import { useRestoreFilters } from '@/hooks/useRestoreFilters';
import { useUser } from '@/hooks/useUserStore';
import { Can } from '@/permissions/Can';
import useAuthStore from '@/config/store/authSlice';
import { sortTimestampDevices } from '@/utils/sortTimestampDevices';

type TimestampResponse = {
  deviceId: number;
  deviceName: string;
  oldTookMoneyTime?: Date;
  tookMoneyTime?: Date;
};

type TimestampBody = {
  dateTimeStamp: Date;
};

const Timestamps: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  useRestoreFilters(POS_FILTER_KEYS);
  const posId = searchParams.get('posId');
  const [disabledButtons, setDisabledButtons] = useState<{
    [key: number]: boolean;
  }>({});
  const { showToast } = useToast();
  const user = useUser();
  const city = Number(searchParams.get('city')) || undefined;
  const userPermissions = useAuthStore(state => state.permissions);

  const { data: posData } = useSWR(
    user.organizationId ? [`get-pos`, city, user.organizationId] : null,
    () => getPoses({ placementId: city, organizationId: user.organizationId }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const poses: { name: string; value: number }[] =
    posData?.map(item => ({
      name: item.name,
      value: item.id,
    })) || [];

  const {
    data: timestampData,
    isLoading,
    mutate,
  } = useSWR<TimestampResponse[]>(
    posId !== '*' && posId ? [`get-timestamp`, posId] : null,
    () => getTimestamp(Number(posId)),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
    }
  );

  const { trigger: postTime } = useSWRMutation(
    ['post-timestamp'],
    async (_, { arg }: { arg: { body: TimestampBody; id: number } }) => {
      return postTimestamp(arg.body, arg.id);
    }
  );

  const handleBegin = async (deviceId: number) => {
    try {
      const body = { dateTimeStamp: new Date() }; // Send current timestamp
      const response = await postTime({ body, id: deviceId });

      if (response) {
        setDisabledButtons(prev => ({ ...prev, [deviceId]: true }));
      }

      mutate(prevData => {
        if (!prevData) return prevData;
        return prevData.map(item =>
          item.deviceId === deviceId
            ? { ...item, tookMoneyTime: response.tookMoneyTime }
            : item
        );
      }, false);
    } catch (error) {
      console.error('Error in postTimestamp:', error);
      showToast(t('errors.other.errorInPostTimestamp'), 'error');
    }
  };

  const columnsTimestamp = [
    {
      title: t('equipment.device'),
      dataIndex: 'deviceName',
      key: 'deviceName',
      render: (value: string) => value || '—',
    },
    {
      title: t('routes.collection'),
      key: 'begin',
      render: (_: unknown, record: TimestampResponse) => (
        <Can
          requiredPermissions={[{ action: 'create', subject: 'CashCollection' }, { action: 'manage', subject: 'CashCollection' }]}
          userPermissions={userPermissions}
        >
          {allowed => {
            if (!allowed) return null;
            const isDone =
              !!disabledButtons[record.deviceId] || !!record.tookMoneyTime;
            return (
              <div className="flex justify-start">
                <Button
                  title={isDone ? 'Проинкассировал' : 'Проинкассировать'}
                  classname={
                    isDone
                      ? '!border !border-successFill !bg-successFill/15 !text-successFill rounded px-2 py-2 cursor-not-allowed'
                      : '!border !border-[#d9d9d9] !bg-background02 !text-text02 rounded px-2 py-2 hover:!border-text02 hover:!text-text01'
                  }
                  type="outline"
                  handleClick={() => handleBegin(record.deviceId)}
                  disabled={isDone}
                />
              </div>
            );
          }}
        </Can>
      ),
    },
    {
      title: t('table.headers.datePrevious'),
      dataIndex: 'oldTookMoneyTime',
      key: 'oldTookMoneyTime',
      render: (val: Date) =>
        val ? dayjs(val).format('DD.MM.YYYY HH:mm:ss') : '—',
    },
    {
      title: t('table.headers.dateCurrent'),
      dataIndex: 'tookMoneyTime',
      key: 'tookMoneyTime',
      render: (val: Date) =>
        val ? dayjs(val).format('DD.MM.YYYY HH:mm:ss') : '—',
    },
  ];

  return (
    <div>
      <div className="ml-12 md:ml-0 mb-5">
        <div className="flex items-center space-x-2">
          <span className="text-xl sm:text-3xl font-normal text-text01">
            {t('routes.timestamp')}
          </span>
        </div>
      </div>

      <div className="mt-5">
        <SearchDropdownInput
          title={t('finance.carWash')}
          options={poses}
          classname="w-64"
          value={Number(posId)}
          onChange={value =>
            updateSearchParamsPersisted(searchParams, setSearchParams, {
              posId: value,
            })
          }
          allowClear={true}
        />

        <div className="mt-8">
          <Table
            dataSource={timestampData ? sortTimestampDevices(timestampData) : timestampData}
            columns={columnsTimestamp}
            rowKey="id"
            pagination={false}
            scroll={{ x: 'max-content' }}
            loading={isLoading}
          />
        </div>
      </div>
    </div>
  );
};

export default Timestamps;
