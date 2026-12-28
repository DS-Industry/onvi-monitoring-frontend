import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Input } from 'antd';
import { useTranslation } from 'react-i18next';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import { DEFAULT_PAGE } from '@/utils/constants.ts';

const { Search } = Input;

type SearchInputFilterProps = {
  className?: string;
};

const SearchInputFilter: React.FC<SearchInputFilterProps> = ({
  className = 'w-full sm:w-80',
}) => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') ?? '';
  const [value, setValue] = useState(urlSearch);

  // Keep the field in step with the URL when filters are reset or restored elsewhere.
  useEffect(() => {
    setValue(urlSearch);
  }, [urlSearch]);

  const handleSearch = (val: string) => {
    updateSearchParams(searchParams, setSearchParams, {
      search: val,
      page: DEFAULT_PAGE,
    });
  };

  return (
    <div className={className}>
      <label className="block mb-1 text-sm font-medium text-text02">
        {t('analysis.search')}
      </label>
      <Search
        placeholder={t('filters.search.placeholder')}
        className="w-full"
        value={value}
        onChange={e => setValue(e.target.value)}
        onSearch={handleSearch}
      />
    </div>
  );
};

export default SearchInputFilter;
