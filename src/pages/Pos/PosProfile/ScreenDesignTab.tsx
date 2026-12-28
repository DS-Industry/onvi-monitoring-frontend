import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DesktopOutlined } from '@ant-design/icons';
import { Alert, Button, Input, Spin, Switch } from 'antd';
import useSWR, { mutate } from 'swr';
import { AxiosError } from 'axios';
import { getPosById, updatePosBannerSettings } from '@/services/api/pos';
import { useToast } from '@/components/context/useContext';
import { usePermissions } from '@/hooks/useAuthStore';
import hasPermission from '@/permissions/hasPermission';
import BannerUploadCard from './components/BannerUploadCard';

const BRAND_NAME_MAX_LENGTH = 40;

type ScreenDesignTabProps = {
  posId: number;
};

const ScreenDesignTab: React.FC<ScreenDesignTabProps> = ({ posId }) => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const userPermissions = usePermissions();
  const [toggling, setToggling] = useState(false);
  const [brandName, setBrandName] = useState('');
  const [savingName, setSavingName] = useState(false);

  const canUpdate = hasPermission(
    [{ action: 'update', subject: 'Pos' }],
    userPermissions
  );

  const { data: posData, isLoading } = useSWR(
    [`get-pos-by-id`, posId],
    () => getPosById(posId),
    { shouldRetryOnError: false }
  );

  const props = posData?.props;
  const enabled = Boolean(props?.isCustomBannerEnabled);
  const savedBrandName = props?.brandName ?? '';

  useEffect(() => {
    setBrandName(savedBrandName);
  }, [savedBrandName]);

  const refresh = () => {
    void mutate([`get-pos-by-id`, posId]);
  };

  const reportError = (error: unknown) => {
    // Axios interceptor already toasts API errors
    if (!(error instanceof AxiosError)) {
      showToast(t('errors.other.errorDuringFormSubmission'), 'error');
    }
  };

  const handleToggle = async (checked: boolean) => {
    setToggling(true);
    try {
      await updatePosBannerSettings(posId, { isCustomBannerEnabled: checked });
      refresh();
      showToast(t('tables.SAVED'), 'success');
    } catch (error) {
      console.error('Failed to toggle custom banners:', error);
      reportError(error);
    } finally {
      setToggling(false);
    }
  };

  const trimmedName = brandName.trim();
  const nameChanged = trimmedName !== savedBrandName;

  const handleSaveName = async () => {
    setSavingName(true);
    try {
      await updatePosBannerSettings(posId, { brandName: trimmedName || null });
      refresh();
      showToast(t('tables.SAVED'), 'success');
    } catch (error) {
      console.error('Failed to save brand name:', error);
      reportError(error);
    } finally {
      setSavingName(false);
    }
  };

  return (
    <div className="flex flex-col space-y-6 sm:space-y-8 bg-background02">
      <div className="flex items-center space-x-4">
        <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
          <DesktopOutlined className="text-2xl text-white" />
        </div>
        <div>
          <div className="font-bold text-text01 text-2xl">
            {t('posBanners.tab')}
          </div>
          <div className="text-text02 text-md">
            {t('posBanners.description')}
          </div>
        </div>
      </div>

      <Spin spinning={isLoading}>
        <div className="flex flex-col space-y-8">
          <section className="flex flex-col space-y-4">
            <div>
              <div className="text-text01 text-lg font-semibold">
                {t('posBanners.brandSection')}
              </div>
              <div className="text-text02 text-xs">
                {t('posBanners.brandSectionHint')}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <BannerUploadCard
                posId={posId}
                field="logoUrl"
                label={t('posBanners.logo')}
                hint={t('posBanners.logoHint')}
                removeConfirmTitle={t('posBanners.removeLogoConfirm')}
                imageUrl={props?.logoUrl}
                disabled={!canUpdate}
                onUploaded={refresh}
              />
              <div>
                <div className="text-sm font-semibold text-text01">
                  {t('posBanners.brandName')}
                </div>
                <div className="mb-2 text-xs text-text02">
                  {t('posBanners.brandNameHint')}
                </div>
                <div className="flex gap-2">
                  <Input
                    value={brandName}
                    maxLength={BRAND_NAME_MAX_LENGTH}
                    showCount
                    placeholder={t('posBanners.brandNamePlaceholder')}
                    disabled={!canUpdate || isLoading}
                    onChange={e => setBrandName(e.target.value)}
                    onPressEnter={() => {
                      if (nameChanged) void handleSaveName();
                    }}
                  />
                  <Button
                    type="primary"
                    loading={savingName}
                    disabled={!canUpdate || !nameChanged}
                    onClick={() => void handleSaveName()}
                  >
                    {t('posBanners.save')}
                  </Button>
                </div>
              </div>
            </div>
          </section>

          <section className="flex flex-col space-y-4">
            <div className="text-text01 text-lg font-semibold">
              {t('posBanners.bannersSection')}
            </div>

            <div className="flex items-start justify-between gap-4 rounded-xl border border-borderFill p-4">
              <div>
                <div className="text-text01 text-sm font-semibold">
                  {t('posBanners.enable')}
                </div>
                <div className="text-text02 text-xs">
                  {t('posBanners.enableHint')}
                </div>
              </div>
              <Switch
                checked={enabled}
                loading={toggling}
                disabled={!canUpdate || isLoading}
                onChange={checked => void handleToggle(checked)}
              />
            </div>

            {!enabled && !isLoading ? (
              <Alert
                type="info"
                showIcon
                message={t('posBanners.disabledInfo')}
              />
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <BannerUploadCard
                posId={posId}
                field="homeBannerUrl"
                label={t('posBanners.homeBanner')}
                hint={t('posBanners.homeBannerHint')}
                imageUrl={props?.homeBannerUrl}
                disabled={!canUpdate}
                onUploaded={refresh}
              />
              <BannerUploadCard
                posId={posId}
                field="headerBannerUrl"
                label={t('posBanners.headerBanner')}
                hint={t('posBanners.headerBannerHint')}
                imageUrl={props?.headerBannerUrl}
                disabled={!canUpdate}
                onUploaded={refresh}
              />
            </div>
          </section>
        </div>
      </Spin>
    </div>
  );
};

export default ScreenDesignTab;
