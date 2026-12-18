import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { getReturnTo } from '../returnTo';

/** Back to the car wash the table was opened from, or to the overview. */
const BackToStation: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();

  return (
    <Link
      to={getReturnTo(searchParams)}
      className="flex items-center text-primary02 mb-5 ml-12 md:ml-0 w-fit"
    >
      <ArrowLeftOutlined />
      <span className="ms-2">{t('login.back')}</span>
    </Link>
  );
};

export default BackToStation;
