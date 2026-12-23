import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Select } from 'antd';
import { getPlacement } from '@/services/api/device';
import { getParam, updateSearchParams } from '@/utils/searchParamsUtils';
import { updateSearchParamsPersisted } from '@/utils/filterStorage';
import { DEFAULT_PAGE } from '@/utils/constants';

type CityFilterProps = {
  className?: string;
  /** Remember the choice in this browser (default). Off for create flows. */
  persist?: boolean;
};

const CityFilter: React.FC<CityFilterProps> = ({
  className = 'w-full sm:w-80',
  persist = true,
}) => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: cityData } = useSWR('get-city', getPlacement, {
    shouldRetryOnError: false,
  });

  const cities =
    cityData?.map(item => ({
      label: item.region,
      value: String(item.id),
    })) || [];

  const handleChange = (value: string | undefined) => {
    const update = persist ? updateSearchParamsPersisted : updateSearchParams;
    // a POS belongs to one city: changing the city invalidates the POS
    update(searchParams, setSearchParams, {
      city: value,
      posId: undefined,
      page: DEFAULT_PAGE,
    });
  };

  return (
    <div className="w-full sm:w-80">
      <label className="block mb-1 text-sm font-medium text-gray-700">
        {t('filters.city.label')}
      </label>
      <Select
        showSearch
        allowClear={true}
        className={className}
        placeholder={t('filters.city.placeholder')}
        value={getParam(searchParams, 'city')}
        onChange={handleChange}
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
  );
};

export default CityFilter;
