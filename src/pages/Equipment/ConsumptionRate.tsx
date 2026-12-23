import {
  ConsumptionRateResponse,
  getConsumptionRate,
  getPoses,
  patchProgramCoefficient,
} from '@/services/api/equipment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { mutate } from 'swr';
import useSWRMutation from 'swr/mutation';
import { usePermissions } from '@/hooks/useAuthStore';
import { Can } from '@/permissions/Can';
import { useSearchParams } from 'react-router-dom';
import GeneralFilters from '@/components/ui/Filter/GeneralFilters';
import Input from '@/components/ui/Input/Input';
import { Table, Button, Select, Spin } from 'antd';
import { getParam } from '@/utils/searchParamsUtils';
import { updateSearchParamsPersisted } from '@/utils/filterStorage';
import { DEFAULT_PAGE } from '@/utils/constants';
import { getPlacement } from '@/services/api/device';
import { useUser } from '@/hooks/useUserStore';

const ConsumptionRate: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const placementId = searchParams.get('city');
  const posId = searchParams.get('posId');
  const city = placementId ? Number(placementId) : undefined;
  const userPermissions = usePermissions();
  const user = useUser();

  const { data: posData, isLoading } = useSWR(
    user.organizationId ? [`get-pos`, city, user.organizationId] : null,
    () => getPoses({ placementId: city, organizationId: user.organizationId }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const { data: consumptionRateData, isLoading: programCoeffsLoading } = useSWR(
    posId ? [`get-consumption-rate`, posId] : null,
    () => getConsumptionRate(Number(posId)),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const { trigger: patchProgramCoeff, isMutating } = useSWRMutation(
    ['patch-program-coeff', posId],
    async (
      _,
      {
        arg,
      }: {
        arg: {
          valueData: {
            programTechRateId: number;
            literRate: number;
            concentration: number;
          }[];
        };
      }
    ) => {
      return patchProgramCoefficient(Number(posId), arg);
    }
  );

  const { data: cityData } = useSWR('get-city', getPlacement, {
    shouldRetryOnError: false,
  });

  const cities = [
    ...(cityData?.map(item => ({
      label: item.region,
      value: String(item.id),
    })) || []),
  ];

  const posesFilter = [
    ...(posData?.map(item => ({
      label: item.name,
      value: String(item.id),
    })) || []),
  ];

  const [tableData, setTableData] = useState(consumptionRateData);

  useEffect(() => {
    if (consumptionRateData) {
      const sortedData = [...consumptionRateData].sort((a, b) =>
        a.programTypeName.localeCompare(b.programTypeName)
      );
      setTableData(sortedData);
    }
  }, [consumptionRateData]);

  useEffect(() => {
    if (consumptionRateData) {
      const sortedData = [...consumptionRateData].sort((a, b) =>
        a.programTypeName.localeCompare(b.programTypeName)
      );
      setTableData(sortedData); // Update state with sorted data
    }
  }, [consumptionRateData]);

  const handleTableChange = (
    id: number,
    key: string,
    value: string | number
  ) => {
    setTableData(prevData => {
      const updatedData = prevData?.map(item =>
        item.id === id ? { ...item, [key]: value } : item
      );

      return updatedData?.sort((a, b) =>
        a.programTypeName.localeCompare(b.programTypeName)
      );
    });
  };

  const handleSubmit = async () => {
    const hasNegativeValues =
      tableData &&
      tableData.some(data => data.literRate < 0 || data.concentration < 0);

    if (hasNegativeValues) {
      return; // Stop execution if there are negative values
    }

    const programCoeff: {
      programTechRateId: number;
      literRate: number;
      concentration: number;
    }[] =
      tableData?.map(data => ({
        programTechRateId: data.id,
        literRate: Number(data.literRate),
        concentration: Number(data.concentration),
      })) || [];

    const result = await patchProgramCoeff({
      valueData: programCoeff,
    });

    if (result) {
      mutate([`get-consumption-rate`, posId]);
    }
  };

  const columnsConsumptionRate = [
    {
      title: t('equipment.program'),
      dataIndex: 'programTypeName',
      key: 'programTypeName',
      render: (row: { programTypeName: string }) => (
        <span>{row.programTypeName}</span>
      ),
    },
    {
      title: t('equipment.consumption'),
      dataIndex: 'literRate',
      key: 'literRate',
      render: (
        row: { literRate: number; id: number },
        handleChange: (arg0: number, arg1: string, arg2: string) => void
      ) => (
        <Input
          type="number"
          value={row.literRate}
          changeValue={e => handleChange(row.id, 'literRate', e.target.value)}
          error={row.literRate < 0}
        />
      ),
    },
    {
      title: t('equipment.concentration'),
      dataIndex: 'concentration',
      key: 'concentration',
      render: (
        row: { concentration: number; id: number },
        handleChange: (arg0: number, arg1: string, arg2: string) => void
      ) => (
        <Input
          type="number"
          value={row.concentration}
          changeValue={e =>
            handleChange(row.id, 'concentration', e.target.value)
          }
          error={row.concentration < 0}
        />
      ),
    },
  ];

  return (
    <div>
      <div className="ml-12 md:ml-0 mb-5">
        <div className="flex items-center space-x-2">
          <span className="text-xl sm:text-3xl font-normal text-text01">
            {t('routes.consumption')}
          </span>
        </div>
      </div>
      <GeneralFilters
        count={tableData?.length || 0}
        display={['count']}
        persistKeys={['city', 'posId']}
      >
        <div className="w-full sm:w-80">
          <label className="block mb-1 text-sm font-medium text-gray-700">
            {t('filters.city.label')}
          </label>
          <Select
            showSearch
            allowClear={false}
            className="w-full"
            placeholder={t('filters.city.placeholder')}
            value={getParam(searchParams, 'city', '') || null}
            onChange={(value: string | undefined) => {
              updateSearchParamsPersisted(searchParams, setSearchParams, {
                city: value,
                page: DEFAULT_PAGE,
              });
            }}
            options={cities}
            optionFilterProp="label"
            filterOption={(input, option) =>
              (option?.label ?? '')
                .toString()
                .toLowerCase()
                .includes(input.toLowerCase())
            }
          />
        </div>
        <div className="w-full sm:w-80">
          <label className="block mb-1 text-sm font-medium text-gray-700">
            {t('analysis.posId')}
          </label>
          <Select
            showSearch
            allowClear={false}
            placeholder={t('chemical.select')}
            value={getParam(searchParams, 'posId') || null}
            onChange={(value: string | undefined) => {
              updateSearchParamsPersisted(searchParams, setSearchParams, {
                posId: value,
                page: DEFAULT_PAGE,
              });
            }}
            loading={isLoading}
            className="w-full"
            options={posesFilter}
            optionFilterProp="label"
            filterOption={(input, option) =>
              (option?.label ?? '')
                .toString()
                .toLowerCase()
                .includes(input.toLowerCase())
            }
            notFoundContent={isLoading ? <Spin size="small" /> : null}
          />
        </div>
      </GeneralFilters>
      <div className="mt-8">
        <Table
          dataSource={tableData}
          columns={columnsConsumptionRate.map(col => ({
            ...col,
            render: (text: number, record: ConsumptionRateResponse) =>
              col.render ? col.render(record, handleTableChange) : text,
          }))}
          rowKey="id"
          pagination={false}
          scroll={{ x: 'max-content' }}
          loading={programCoeffsLoading}
        />
      </div>
      {tableData && tableData.length > 0 && (
        <div className="flex mt-4 space-x-4">
          <Button className="w-[168px] btn-outline-primary">
            {t('organizations.cancel')}
          </Button>
          <Can
            requiredPermissions={[
              { action: 'manage', subject: 'Incident' },
              { action: 'update', subject: 'Incident' },
            ]}
            userPermissions={userPermissions}
          >
            {allowed =>
              allowed && (
                <Button
                  htmlType="submit"
                  loading={isMutating}
                  onClick={handleSubmit}
                  className="w-[168px] btn-primary"
                >
                  {t('organizations.save')}
                </Button>
              )
            }
          </Can>
        </div>
      )}
    </div>
  );
};

export default ConsumptionRate;
