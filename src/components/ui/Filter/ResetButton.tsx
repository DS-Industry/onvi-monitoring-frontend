import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import { Button } from 'antd';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import { clearSavedFilters, type PersistedFilterKey } from '@/utils/filterStorage';
import { DEFAULT_PAGE_SIZE, DEFAULT_PAGE } from '@/utils/constants';

type ResetButtonProps = {
  onReset?: () => void;
  /** Remembered geography filters of the page that Reset must also forget. */
  persistedKeys?: readonly PersistedFilterKey[];
  className?: string;
};

const ResetButton: React.FC<ResetButtonProps> = ({
  onReset,
  persistedKeys = [],
  className = 'w-[168px]',
}) => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const resetFilters = () => {
    const today = dayjs().format('YYYY-MM-DDTHH:mm');

    updateSearchParams(searchParams, setSearchParams, {
      dateStart: today,
      dateEnd: today,
      city: undefined,
      page: DEFAULT_PAGE,
      size: DEFAULT_PAGE_SIZE,
      posId: undefined,
      deviceId: '',
      warehouseId: '',
      organizationId: '',
      search: '',
      ...Object.fromEntries(persistedKeys.map(key => [key, undefined])),
    });
  };

  const handleClick = () => {
    if (onReset) {
      onReset();
    } else {
      resetFilters();
    }
    // forget only the geography filters this page uses
    clearSavedFilters(persistedKeys);
  };

  return (
    <Button type="default" onClick={handleClick} className={className}>
      {t('filters.reset')}
    </Button>
  );
};

export default ResetButton;
