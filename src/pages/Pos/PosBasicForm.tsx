import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CarOutlined, PlusOutlined } from '@ant-design/icons';
import useFormHook from '@/hooks/useFormHook';
import {
  Button,
  Form,
  Input,
  Popconfirm,
  Select,
  Spin,
  TimePicker,
  Upload,
} from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { UploadChangeParam, UploadFile } from 'antd/es/upload';
import useSWR, { mutate } from 'swr';
import useSWRMutation from 'swr/mutation';
import {
  createCarWash,
  deleteCarWash,
  getPosById,
  updateCarWash,
} from '@/services/api/pos';
import { getOrganization, Organization } from '@/services/api/organization';
import { useToast } from '@/components/context/useContext';
import { useUser } from '@/hooks/useUserStore';
import { usePermissions } from '@/hooks/useAuthStore';
import hasPermission from '@/permissions/hasPermission';
import RequiredFieldsHint from '@/components/ui/RequiredFieldsHint';

type PosBasicFormValues = {
  name: string;
  publicName: string;
  address: string;
  location: string;
  lat: string;
  lon: string;
  startTime: string;
  endTime: string;
  organizationId: number;
  carWashPosType: string;
  minSumOrder: number | null;
  maxSumOrder: number | null;
  stepSumOrder: number | null;
};

type PosBasicFormProps = {
  posId: number | null;
  organizations?: Organization[];
  compact?: boolean;
  showHeader?: boolean;
  onCancel?: () => void;
  onSaved?: () => void;
  onDeleted?: () => void;
};

const emptyValues = (organizationId: number): PosBasicFormValues => ({
  name: '',
  publicName: '',
  address: '',
  location: '',
  lat: '',
  lon: '',
  startTime: '',
  endTime: '',
  organizationId,
  carWashPosType: '',
  minSumOrder: null,
  maxSumOrder: null,
  stepSumOrder: null,
});

const PosBasicForm: React.FC<PosBasicFormProps> = ({
  posId,
  organizations,
  compact = false,
  showHeader = true,
  onCancel,
  onSaved,
  onDeleted,
}) => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const user = useUser();
  const userPermissions = usePermissions();
  const isCreate = posId === null;
  const [formData, setFormData] = useState<PosBasicFormValues>(
    emptyValues(Number(user.organizationId) || 0)
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const canDeletePos = hasPermission(
    [
      { action: 'delete', subject: 'Pos' },
      { action: 'manage', subject: 'Pos' },
    ],
    userPermissions
  );

  const { register, handleSubmit, errors, setValue, reset } =
    useFormHook(formData);

  const { data: posData, isLoading } = useSWR(
    posId ? [`get-pos-by-id`, posId] : null,
    () => getPosById(posId!),
    { shouldRetryOnError: false }
  );

  const { data: organizationData } = useSWR(
    organizations ? null : [`get-org`],
    () => getOrganization({}),
    { shouldRetryOnError: false }
  );

  const organizationOptions = (organizations ?? organizationData ?? []).map(
    item => ({
      value: item.id,
      label: item.name,
    })
  );

  useEffect(() => {
    if (isCreate) {
      const nextValues = emptyValues(Number(user.organizationId) || 0);
      setFormData(nextValues);
      reset(nextValues);
      setSelectedFile(null);
      return;
    }

    if (!posData) return;

    const nextValues: PosBasicFormValues = {
      name: posData.props.name,
      publicName: posData.props.publicName || '',
      address: posData.props.address.props.city || '',
      location: posData.props.address.props.location || '',
      lat: posData.props.address.props.lat || '',
      lon: posData.props.address.props.lon || '',
      startTime: posData.props.startTime || '',
      endTime: posData.props.endTime || '',
      organizationId: posData.props.organizationId,
      carWashPosType: posData.props.carWashPosType || '',
      minSumOrder: posData.props.minSumOrder,
      maxSumOrder: posData.props.maxSumOrder,
      stepSumOrder: posData.props.stepSumOrder,
    };
    setFormData(nextValues);
    reset(nextValues);
    setSelectedFile(null);
  }, [isCreate, posData, reset, user.organizationId]);

  const buildAddress = () => ({
    city: formData.address,
    location: formData.location,
    lat: formData.lat === '' || formData.lat == null ? '' : String(formData.lat),
    lon: formData.lon === '' || formData.lon == null ? '' : String(formData.lon),
  });

  const { trigger: savePos, isMutating } = useSWRMutation(
    [`save-pos`, posId],
    async () => {
      const body = {
        name: formData.name,
        startTime: formData.startTime,
        endTime: formData.endTime,
        organizationId: formData.organizationId,
        carWashPosType: formData.carWashPosType || '',
        minSumOrder: formData.minSumOrder,
        maxSumOrder: formData.maxSumOrder,
        stepSumOrder: formData.stepSumOrder,
        address: buildAddress(),
      };

      if (isCreate) {
        return createCarWash(body, selectedFile);
      }

      return updateCarWash(
        Number(posId),
        { ...body, publicName: formData.publicName },
        selectedFile
      );
    }
  );

  const fieldClass = compact
    ? 'w-full'
    : 'w-full sm:w-auto sm:min-w-72 lg:min-w-96';

  const handleInputChange = (
    field: keyof PosBasicFormValues,
    value: string | number | null
  ) => {
    const numericFields = ['stepSumOrder', 'minSumOrder', 'maxSumOrder'];
    const nextValue = numericFields.includes(field)
      ? value === '' || value === null
        ? null
        : Number(value)
      : value;
    setFormData(prev => ({ ...prev, [field]: nextValue }));
    setValue(field, nextValue);
  };

  const handleTimeChange = (
    field: 'startTime' | 'endTime',
    time: Dayjs | null
  ) => {
    const timeString = time ? time.format('HH:mm') : '';
    setFormData(prev => ({ ...prev, [field]: timeString }));
    setValue(field, timeString);
  };

  const handleFileChange = (info: UploadChangeParam<UploadFile>) => {
    const file = (info.fileList[0]?.originFileObj as File) || null;
    setSelectedFile(file);
  };

  const onSubmit = async () => {
    try {
      const result = await savePos();
      if (result) {
        if (posId) {
          mutate([`get-pos-by-id`, posId]);
        }
        showToast(
          isCreate ? t('success.recordCreated') : t('success.recordUpdated'),
          'success'
        );
        onSaved?.();
      } else {
        showToast(t('errors.other.errorDuringFormSubmission'), 'error');
      }
    } catch (error) {
      console.error('Error during form submission: ', error);
      showToast(t('errors.other.errorDuringFormSubmission'), 'error');
    }
  };

  const handleDelete = async () => {
    if (!posId) return;
    setIsDeleting(true);
    try {
      const result = await deleteCarWash(posId);
      if (result) {
        showToast(t('success.recordDeleted'), 'success');
        onDeleted?.();
      }
    } catch (error) {
      showToast(t('errors.other.errorDeletingNomenclature'), 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  if (!isCreate && isLoading && !posData) {
    return (
      <div className="flex h-[400px] w-full items-center justify-center">
        <Spin />
      </div>
    );
  }

  const requiredMark = isCreate ? (
    <span className="text-errorFill">*</span>
  ) : null;

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={
        compact
          ? 'flex flex-col'
          : 'flex flex-col space-y-6 sm:space-y-8 lg:space-y-10'
      }
    >
      {showHeader ? (
        <div className="flex items-center space-x-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600">
            <CarOutlined className="text-2xl text-white" />
          </div>
          <div>
            <div className="text-2xl font-bold text-text01">
              {t('pos.basicInformation')}
            </div>
            <div className="text-md text-text02">{t('pos.displaying')}</div>
          </div>
        </div>
      ) : null}

      {isCreate ? <RequiredFieldsHint className="mb-5" /> : null}

      <div className="flex flex-col space-y-6 sm:space-y-8">
        <div>
          <div className="flex text-sm font-semibold text-text01">
            {t('equipment.name')}
            {requiredMark}
          </div>
          <Form.Item
            className="mb-0"
            help={errors.name?.message}
            validateStatus={errors.name ? 'error' : undefined}
          >
            <Input
              placeholder={t('organizations.fullNamePlaceholder')}
              className={fieldClass}
              {...register('name', {
                required: isCreate && t('validation.nameRequired'),
              })}
              value={formData.name}
              onChange={e => handleInputChange('name', e.target.value)}
              status={errors.name ? 'error' : ''}
            />
          </Form.Item>
        </div>

        {!isCreate ? (
          <div>
            <div className="text-sm font-semibold text-text01">
              {t('pos.publicName')}
            </div>
            <Input
              placeholder={t('pos.enterPublicName')}
              className={fieldClass}
              value={formData.publicName}
              onChange={e => handleInputChange('publicName', e.target.value)}
            />
          </div>
        ) : null}

        <div>
          <div className="flex text-sm font-semibold text-text01">
            {t('table.columns.city')}
            {requiredMark}
          </div>
          <Form.Item
            className="mb-0"
            help={errors.address?.message}
            validateStatus={errors.address ? 'error' : undefined}
          >
            <Input
              placeholder={t('table.columns.city')}
              className={fieldClass}
              {...register('address', {
                required: isCreate && t('validation.cityRequired'),
              })}
              value={formData.address}
              onChange={e => handleInputChange('address', e.target.value)}
              status={errors.address ? 'error' : ''}
            />
          </Form.Item>
        </div>

        <div>
          <div className="flex text-sm font-semibold text-text01">
            {t('table.columns.address')}
            {requiredMark}
          </div>
          <Form.Item
            className="mb-0"
            help={errors.location?.message}
            validateStatus={errors.location ? 'error' : undefined}
          >
            <Input
              placeholder={t('marketing.enterAddress')}
              className={fieldClass}
              {...register('location', {
                required: isCreate && t('validation.locationRequired'),
              })}
              value={formData.location}
              onChange={e => handleInputChange('location', e.target.value)}
              status={errors.location ? 'error' : ''}
            />
          </Form.Item>
        </div>

        <div>
          <div className="text-sm font-semibold text-text01">{t('pos.lat')}</div>
          <Input
            placeholder="00"
            type="number"
            className={fieldClass}
            value={formData.lat}
            onChange={e => handleInputChange('lat', e.target.value)}
          />
        </div>

        <div>
          <div className="text-sm font-semibold text-text01">{t('pos.lon')}</div>
          <Input
            placeholder="00"
            type="number"
            className={fieldClass}
            value={formData.lon}
            onChange={e => handleInputChange('lon', e.target.value)}
          />
        </div>

        <div>
          <div className="flex text-sm font-semibold text-text01">
            {t('pos.opening')}
            {requiredMark}
          </div>
          <div className="mt-2 flex items-center space-x-2">
            <div>С</div>
            <Form.Item
              className="mb-0"
              help={errors.startTime?.message}
              validateStatus={errors.startTime ? 'error' : undefined}
            >
              <TimePicker
                placeholder={t('shift.selectStartTime')}
                format="HH:mm"
                className="w-32"
                {...register('startTime', {
                  required: isCreate && t('shift.startTimeRequired'),
                })}
                value={
                  formData.startTime ? dayjs(formData.startTime, 'HH:mm') : null
                }
                onChange={time => handleTimeChange('startTime', time)}
                status={errors.startTime ? 'error' : ''}
              />
            </Form.Item>
            <div>{t('analysis.endDate')}</div>
            <Form.Item
              className="mb-0"
              help={errors.endTime?.message}
              validateStatus={errors.endTime ? 'error' : undefined}
            >
              <TimePicker
                placeholder={t('shift.selectEndTime')}
                format="HH:mm"
                className="w-32"
                {...register('endTime', {
                  required: isCreate && t('shift.endTimeRequired'),
                })}
                value={
                  formData.endTime ? dayjs(formData.endTime, 'HH:mm') : null
                }
                onChange={time => handleTimeChange('endTime', time)}
                status={errors.endTime ? 'error' : ''}
              />
            </Form.Item>
          </div>
        </div>

        <div>
          <div className="flex text-sm font-semibold text-text01">
            {t('pos.company')}
            {requiredMark}
          </div>
          <Form.Item
            className="mb-0"
            help={errors.organizationId?.message}
            validateStatus={errors.organizationId ? 'error' : undefined}
          >
            <Select
              placeholder={t('pos.companyName')}
              options={organizationOptions}
              className={fieldClass}
              {...register('organizationId', {
                required: isCreate && t('validation.organizationRequired'),
              })}
              value={formData.organizationId || undefined}
              onChange={value => handleInputChange('organizationId', value)}
              status={errors.organizationId ? 'error' : ''}
            />
          </Form.Item>
        </div>

        <div>
          <div className="flex text-sm font-semibold text-text01">
            {t('pos.type')}
            {requiredMark}
          </div>
          <Form.Item
            className="mb-0"
            help={errors.carWashPosType?.message}
            validateStatus={errors.carWashPosType ? 'error' : undefined}
          >
            <Select
              placeholder={t('pos.self')}
              options={[
                { label: 'МСО', value: 'SelfService' },
                { label: t('pos.robot'), value: 'Portal' },
                {
                  label: `МСО + ${t('pos.robot')}`,
                  value: 'SelfServiceAndPortal',
                },
              ]}
              className={fieldClass}
              {...register('carWashPosType', {
                required: isCreate && t('validation.carWashPosTypeRequired'),
              })}
              value={formData.carWashPosType || undefined}
              onChange={value => handleInputChange('carWashPosType', value)}
              status={errors.carWashPosType ? 'error' : ''}
            />
          </Form.Item>
        </div>

        <div>
          <div className="flex text-sm font-semibold text-text01">
            {t('pos.minAmount')}
            {requiredMark}
          </div>
          <Form.Item
            className="mb-0"
            help={errors.minSumOrder?.message}
            validateStatus={errors.minSumOrder ? 'error' : undefined}
          >
            <Input
              placeholder="00"
              type="number"
              className={fieldClass}
              {...register('minSumOrder', {
                required: isCreate && t('validation.minSumOrderRequired'),
              })}
              value={formData.minSumOrder ?? ''}
              onChange={e => handleInputChange('minSumOrder', e.target.value)}
              suffix={<div>₽</div>}
              status={errors.minSumOrder ? 'error' : ''}
            />
          </Form.Item>
        </div>

        <div>
          <div className="flex text-sm font-semibold text-text01">
            {t('pos.maxAmount')}
            {requiredMark}
          </div>
          <Form.Item
            className="mb-0"
            help={errors.maxSumOrder?.message}
            validateStatus={errors.maxSumOrder ? 'error' : undefined}
          >
            <Input
              placeholder="00"
              type="number"
              className={fieldClass}
              {...register('maxSumOrder', {
                required: isCreate && t('validation.maxSumOrderRequired'),
              })}
              value={formData.maxSumOrder ?? ''}
              onChange={e => handleInputChange('maxSumOrder', e.target.value)}
              suffix={<div>₽</div>}
              status={errors.maxSumOrder ? 'error' : ''}
            />
          </Form.Item>
        </div>

        <div>
          <div className="flex text-sm font-semibold text-text01">
            {t('pos.stepAmount')}
            {requiredMark}
          </div>
          <Form.Item
            className="mb-0"
            help={errors.stepSumOrder?.message}
            validateStatus={errors.stepSumOrder ? 'error' : undefined}
          >
            <Input
              placeholder="00"
              type="number"
              className={fieldClass}
              {...register('stepSumOrder', {
                required: isCreate && t('validation.stepSumOrderRequired'),
              })}
              value={formData.stepSumOrder ?? ''}
              onChange={e => handleInputChange('stepSumOrder', e.target.value)}
              suffix={<div>₽</div>}
              status={errors.stepSumOrder ? 'error' : ''}
            />
          </Form.Item>
        </div>

        <div>
          <div className="text-sm font-semibold text-text01">
            {t('hr.upload')}
          </div>
          <Upload
            listType="picture-card"
            showUploadList
            beforeUpload={() => false}
            onChange={handleFileChange}
            maxCount={1}
            className="upload-full-width w-full sm:w-96"
          >
            {selectedFile ? null : (
              <div className="w-full text-text02">
                <PlusOutlined />
                <div className="mt-2">{t('hr.upload')}</div>
              </div>
            )}
          </Upload>
        </div>
      </div>

      <style>
        {`
    .upload-full-width .ant-upload.ant-upload-select {
        width: 100% !important;
        height: auto;
    }
    .upload-full-width .ant-upload-list {
        width: 100%;
    }
    .upload-full-width .ant-upload-list-picture-card .ant-upload-list-item {
        width: 100%;
        height: auto;
    }
`}
      </style>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row">
        {onCancel ? (
          <Button onClick={onCancel}>{t('organizations.cancel')}</Button>
        ) : null}
        {!isCreate && canDeletePos ? (
          <Popconfirm
            title={t('common.title')}
            okText={t('common.okText')}
            cancelText={t('organizations.cancel')}
            onConfirm={handleDelete}
          >
            <Button
              className="bg-errorFill text-white hover:bg-red-300"
              loading={isDeleting}
            >
              {t('marketing.delete')}
            </Button>
          </Popconfirm>
        ) : null}
        <Button htmlType="submit" type="primary" loading={isMutating}>
          {isCreate ? t('organizations.save') : t('marketing.apply')}
        </Button>
      </div>
    </form>
  );
};

export default PosBasicForm;
