import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Select } from 'antd';
import { useTranslation } from 'react-i18next';
import { getParam, updateSearchParams } from '@/utils/searchParamsUtils';
import { DEFAULT_PAGE } from '@/utils/constants';

const FinTabloSyncFilter: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const fintabloSync = getParam(searchParams, 'fintabloSync', '*');

  const handleChange = (val: string | undefined) => {
    updateSearchParams(searchParams, setSearchParams, {
      fintabloSync: !val || val === '*' ? undefined : val,
      page: DEFAULT_PAGE,
    });
  };

  const options = [
    { label: t('warehouse.all'), value: '*' },
    { label: t('fintablo.syncSynced'), value: 'synced' },
    { label: t('fintablo.syncNotSynced'), value: 'not_synced' },
  ];

  return (
    <div className="w-full sm:w-80">
      <label className="block mb-1 text-sm font-medium text-gray-700">
        {t('fintablo.syncFilter')}
      </label>
      <Select
        showSearch
        allowClear={fintabloSync !== '*'}
        placeholder={t('fintablo.syncFilter')}
        value={fintabloSync}
        onChange={handleChange}
        className="w-full"
        options={options}
        optionFilterProp="label"
      />
    </div>
  );
};

export default FinTabloSyncFilter;
