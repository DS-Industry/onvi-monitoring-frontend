import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Select } from 'antd';
import { useTranslation } from 'react-i18next';
import { getParam, updateSearchParams } from '@/utils/searchParamsUtils';
import { DEFAULT_PAGE, getAllPaperGroupOptions } from '@/utils/constants';

const GroupFilter: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const group = getParam(searchParams, 'group', '*');

  const handleChange = (val: string | undefined) => {
    updateSearchParams(searchParams, setSearchParams, {
      group: !val || val === '*' ? undefined : val,
      page: DEFAULT_PAGE,
    });
  };

  const groupsData = [
    { label: t('warehouse.all'), value: '*' },
    ...getAllPaperGroupOptions(key => t(key)).map(item => ({
      label: item.name,
      value: item.value,
    })),
  ];

  return (
    <div className="w-full sm:w-80">
      <label className="block mb-1 text-sm font-medium text-gray-700">
        {t('finance.group')}
      </label>
      <Select
        showSearch
        allowClear={group !== '*'}
        placeholder={t('finance.group')}
        value={group}
        onChange={handleChange}
        className="w-full"
        options={groupsData}
        optionFilterProp="label"
      />
    </div>
  );
};

export default GroupFilter;
