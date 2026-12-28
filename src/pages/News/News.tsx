import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeftOutlined } from '@ant-design/icons';
import useSWRInfinite from 'swr/infinite';
import { Button, Col, Row, Skeleton, Typography } from 'antd';
import { getPublishedNews } from '@/services/api/news';
import NewsToastItem from './components/NewsToastItem';
import Notification from '@ui/Notification';

const { Text } = Typography;

const PAGE_SIZE = 10;

const NewsToastSkeleton: React.FC = () => (
  <div className="rounded-[18px] bg-background05 p-4">
    <Skeleton.Input active size="small" className="!w-32 !mb-2" />
    <Skeleton.Input active className="!w-full" />
  </div>
);

const News: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [notificationVisible, setNotificationVisible] = useState(true);

  const { data, isLoading, size, setSize, isValidating } = useSWRInfinite(
    (pageIndex, previousPageData) => {
      if (previousPageData && !previousPageData.hasNext) return null;
      return ['news', pageIndex + 1, PAGE_SIZE] as const;
    },
    ([, page, pageSize]) => getPublishedNews({ page, size: pageSize }),
    {
      revalidateOnFocus: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const articles = data?.flatMap(page => page.data) ?? [];
  const lastPage = data?.[data.length - 1];
  const hasMore = lastPage?.hasNext ?? false;
  const isLoadingMore =
    isLoading || (size > 0 && data && typeof data[size - 1] === 'undefined');

  return (
    <>
      <div
        className="flex text-primary02 mb-5 cursor-pointer ml-12 md:ml-0 w-fit"
        onClick={() => navigate('/')}
      >
        <ArrowLeftOutlined />
        <span className="ms-2">{t('login.back')}</span>
      </div>
      <div className="ml-12 md:ml-0 mb-5 text-xl sm:text-3xl font-normal text-text01">
        {t('news.pageTitle')}
      </div>

      {notificationVisible && (
        <Notification
          title={t('news.notification')}
          message={t('news.notificationText')}
          onClose={() => setNotificationVisible(false)}
        />
      )}

      <Row gutter={[24, 24]}>
        <Col xs={24}>
          <Row gutter={[24, 24]}>
            {isLoading && articles.length === 0
              ? Array.from({ length: 4 }).map((_, i) => (
                  <Col xs={24} md={12} key={`skeleton-${i}`}>
                    <NewsToastSkeleton />
                  </Col>
                ))
              : articles.map(item => (
                  <Col xs={24} md={12} key={item.id}>
                    <NewsToastItem item={item} />
                  </Col>
                ))}
          </Row>

          {!isLoading && articles.length === 0 && (
            <Text type="secondary" className="block text-center">
              {t('news.empty')}
            </Text>
          )}
        </Col>
      </Row>

      {hasMore && (
        <div className="mt-8 flex justify-center">
          <Button
            className="btn-primary"
            loading={isValidating && isLoadingMore}
            onClick={() => setSize(size + 1)}
          >
            {t('news.loadMore')}
          </Button>
        </div>
      )}
    </>
  );
};

export default News;
