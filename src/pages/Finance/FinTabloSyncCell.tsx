import { useRef, useState } from 'react';
import { Button, Popover, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import {
  isFintabloSyncStatus,
  retryManagerPaperFinTablo,
  shouldShowFintabloRetry,
  type FintabloSyncStatus,
} from '@/services/api/finance/fintablo';
import { resolveFintabloLastError } from './fintabloLastError';

const STATUS_COLOR: Record<FintabloSyncStatus, string> = {
  pending: 'processing',
  synced: 'success',
  failed: 'error',
};

type FinTabloSyncCellProps = {
  paperId: number;
  fintabloSyncStatus?: FintabloSyncStatus | null;
  fintabloLastError?: string | null;
  canRetry: boolean;
  onRetried: () => void;
};

const STATUS_LABEL: Record<FintabloSyncStatus, string> = {
  pending: 'fintablo.syncPending',
  synced: 'fintablo.syncSynced',
  failed: 'fintablo.syncFailed',
};

const TruncatedErrorText = ({ text }: { text: string }) => {
  const textRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);

  const isTruncated = () => {
    const element = textRef.current;
    return !!element && element.scrollWidth > element.clientWidth;
  };

  return (
    <Popover
      trigger="hover"
      placement="bottomLeft"
      mouseEnterDelay={0.15}
      open={open}
      onOpenChange={nextOpen => setOpen(nextOpen && isTruncated())}
      content={<div className="max-w-xs text-sm text-text01">{text}</div>}
    >
      <span
        ref={textRef}
        className="block w-full min-w-0 self-stretch truncate text-xs text-text01"
      >
        {text}
      </span>
    </Popover>
  );
};

const FinTabloSyncCell = ({
  paperId,
  fintabloSyncStatus,
  fintabloLastError,
  canRetry,
  onRetried,
}: FinTabloSyncCellProps) => {
  const { t } = useTranslation();
  const [isRetrying, setIsRetrying] = useState(false);

  if (!isFintabloSyncStatus(fintabloSyncStatus)) {
    return null;
  }

  const handleRetry = async () => {
    setIsRetrying(true);
    try {
      await retryManagerPaperFinTablo(paperId);
      onRetried();
    } catch {
      void 0;
    } finally {
      setIsRetrying(false);
    }
  };

  const errorView = fintabloLastError
    ? resolveFintabloLastError(fintabloLastError)
    : null;
  const errorText = errorView
    ? errorView.kind === 'text'
      ? errorView.text
      : t(
          errorView.key,
          errorView.status ? { status: errorView.status } : undefined
        )
    : null;

  return (
    <div className="flex w-full min-w-0 flex-col items-start gap-1">
      <Tag color={STATUS_COLOR[fintabloSyncStatus]}>
        {t(STATUS_LABEL[fintabloSyncStatus])}
      </Tag>
      {fintabloSyncStatus === 'failed' && errorText ? (
        <div className="w-full min-w-0 self-stretch">
          <TruncatedErrorText text={errorText} />
        </div>
      ) : null}
      {shouldShowFintabloRetry(fintabloSyncStatus, canRetry) ? (
        <Button
          type="link"
          size="small"
          className="h-auto p-0"
          loading={isRetrying}
          aria-label={t('fintablo.retry')}
          onClick={handleRetry}
        >
          {t('fintablo.retry')}
        </Button>
      ) : null}
    </div>
  );
};

export default FinTabloSyncCell;
