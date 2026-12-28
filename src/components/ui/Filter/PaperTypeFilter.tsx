import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Select } from 'antd';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { getParam, updateSearchParams } from '@/utils/searchParamsUtils';
import { DEFAULT_PAGE } from '@/utils/constants';
import { getAllManagerPaperTypes } from '@/services/api/finance';
import { useUser } from '@/hooks/useUserStore';

const PaperTypeFilter: React.FC = () => {
  const { t } = useTranslation();
  const user = useUser();
  const [searchParams, setSearchParams] = useSearchParams();

  const { data: paperTypeData, isLoading } = useSWR(
    user.organizationId ? ['get-paper-type', user.organizationId] : null,
    () =>
      getAllManagerPaperTypes({
        organizationId: user.organizationId!,
      }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false
    }
  );

  const paperTypes = (paperTypeData?.map(item => ({
    id: item.props.id,
    name: item.props.name,
    type: item.props.type,
  })) || []).sort((a, b) => a.name.localeCompare(b.name));

  const paperTypeId = getParam(searchParams, 'paperTypeId', '*');

  const handleChange = (val: string | undefined) => {
    updateSearchParams(searchParams, setSearchParams, {
      paperTypeId: !val || val === '*' ? undefined : val,
      page: DEFAULT_PAGE,
    });
  };

  const papers = [
    { label: t('warehouse.all'), value: '*' },
    ...paperTypes.map(item => ({
      label: item.name,
      value: String(item.id),
    })),
  ];

  return (
    <div className="w-full sm:w-80">
      <label className="block mb-1 text-sm font-medium text-gray-700">
        {t('finance.article')}
      </label>
      <Select
        showSearch
        allowClear={paperTypeId !== '*'}
        placeholder={t('finance.article')}
        value={paperTypeId}
        onChange={handleChange}
        loading={isLoading}
        className="w-full"
        options={papers}
        optionFilterProp="label"
        filterOption={(input, option) =>
          (option?.label ?? '')
            .toString()
            .toLowerCase()
            .includes(input.toLowerCase())
        }
      />
    </div>
  );
};

export default PaperTypeFilter;