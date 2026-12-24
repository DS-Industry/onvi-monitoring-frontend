import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PlusOutlined } from '@ant-design/icons';
import { Image, Modal, Spin, Upload } from 'antd';
import type { UploadFile, UploadProps } from 'antd/es/upload';
import { AxiosError } from 'axios';
import { useToast } from '@/components/context/useContext';
import { updatePosBannerSettings } from '@/services/api/pos';
import { uploadFileWithPresignedUrl } from '@/services/api/s3';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export type ScreenImageField = 'homeBannerUrl' | 'headerBannerUrl' | 'logoUrl';

const S3_FOLDER: Record<ScreenImageField, string> = {
  homeBannerUrl: 'banners/home',
  headerBannerUrl: 'banners/header',
  logoUrl: 'logo',
};

type BannerUploadCardProps = {
  posId: number;
  field: ScreenImageField;
  label: string;
  hint?: string;
  removeConfirmTitle?: string;
  /** No `update Pos` permission: show the image read-only, no upload or remove. */
  disabled?: boolean;
  imageUrl?: string | null;
  onUploaded: () => void;
};

const BannerUploadCard: React.FC<BannerUploadCardProps> = ({
  posId,
  field,
  label,
  hint,
  removeConfirmTitle,
  disabled = false,
  imageUrl,
  onUploaded,
}) => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const uploadingRef = useRef(false);
  const [modal, contextHolder] = Modal.useModal();

  useEffect(() => {
    if (imageUrl) {
      setFileList([
        {
          uid: `-${field}`,
          name: field,
          status: 'done',
          url: imageUrl,
        },
      ]);
    } else {
      setFileList([]);
    }
  }, [field, imageUrl]);

  const uploadBanner = async (file: File) => {
    if (uploadingRef.current) return;

    uploadingRef.current = true;
    setUploading(true);
    setFileList([
      {
        uid: `upload-${Date.now()}`,
        name: file.name,
        status: 'uploading',
      },
    ]);

    try {
      const safeName = file.name.replace(/[^\w.-]+/g, '_');
      const key = `pos/${posId}/${S3_FOLDER[field]}/${Date.now()}-${safeName}`;
      const uploadedKey = await uploadFileWithPresignedUrl(file, key);
      const s3Url = `${import.meta.env.VITE_S3_CLOUD}/${uploadedKey}`;

      await updatePosBannerSettings(posId, { [field]: s3Url });

      setFileList([
        {
          uid: `-${field}`,
          name: file.name,
          status: 'done',
          url: s3Url,
        },
      ]);
      onUploaded();
      showToast(t('tables.SAVED'), 'success');
    } catch (error) {
      console.error('Failed to upload banner:', error);
      setFileList(
        imageUrl
          ? [
              {
                uid: `-${field}`,
                name: field,
                status: 'done',
                url: imageUrl,
              },
            ]
          : []
      );
      // Axios interceptor already toasts API errors; only toast for non-API failures (e.g. S3)
      if (!(error instanceof AxiosError)) {
        showToast(t('errors.other.errorDuringFormSubmission'), 'error');
      }
    } finally {
      uploadingRef.current = false;
      setUploading(false);
    }
  };

  const removeBanner = async () => {
    if (uploadingRef.current) return;
    uploadingRef.current = true;
    setUploading(true);
    try {
      await updatePosBannerSettings(posId, { [field]: null });
      setFileList([]);
      onUploaded();
      showToast(t('tables.SAVED'), 'success');
    } catch (error) {
      console.error('Failed to remove banner:', error);
      if (!(error instanceof AxiosError)) {
        showToast(t('errors.other.errorDuringFormSubmission'), 'error');
      }
    } finally {
      uploadingRef.current = false;
      setUploading(false);
    }
  };

  const uploadProps: UploadProps = {
    listType: 'picture-card',
    accept: 'image/*',
    maxCount: 1,
    fileList,
    showUploadList: {
      showPreviewIcon: true,
      showRemoveIcon: true,
    },
    beforeUpload: file => {
      if (!file.type.startsWith('image/')) {
        showToast(t('errors.other.invalidFileType'), 'error');
        return Upload.LIST_IGNORE;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        showToast(t('posBanners.imageTooLarge'), 'error');
        return Upload.LIST_IGNORE;
      }

      void uploadBanner(file);
      return Upload.LIST_IGNORE;
    },
    disabled: disabled || uploading,
    onRemove: () => {
      if (uploadingRef.current || disabled) return false;
      modal.confirm({
        title: removeConfirmTitle ?? t('posBanners.removeConfirm'),
        okText: t('posBanners.remove'),
        okButtonProps: { danger: true },
        cancelText: t('posBanners.cancel'),
        onOk: removeBanner,
      });
      return false;
    },
  };

  if (disabled) {
    return (
      <div>
        <div className="text-sm font-semibold text-text01">{label}</div>
        {hint ? <div className="mb-2 text-xs text-text02">{hint}</div> : <div className="mb-2" />}
        {imageUrl ? (
          <Image src={imageUrl} alt={label} width={102} />
        ) : (
          <span className="text-text02">—</span>
        )}
      </div>
    );
  }

  return (
    <div>
      {contextHolder}
      <div className="text-sm font-semibold text-text01">{label}</div>
      {hint ? <div className="mb-2 text-xs text-text02">{hint}</div> : <div className="mb-2" />}
      <Spin spinning={uploading}>
        <Upload {...uploadProps}>
          {fileList.length >= 1 ? null : (
            <div className="text-text02">
              <PlusOutlined />
              <div className="mt-2">{t('hr.upload')}</div>
            </div>
          )}
        </Upload>
      </Spin>
    </div>
  );
};

export default BannerUploadCard;
