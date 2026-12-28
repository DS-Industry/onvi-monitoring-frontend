import DropdownInput from '@/components/ui/Input/DropdownInput';
import useFormHook from '@/hooks/useFormHook';
import { getPoses } from '@/services/api/equipment';
import {
  AllWorkersResponse,
  deleteCollectionById,
  getAllWorkers,
  getCollectionById,
  postCollection,
  recalculateCollection,
  RecalculateCollectionBody,
  returnCollection,
  sendCollection,
} from '@/services/api/finance';
import React, { useEffect, useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import useSWR, { mutate } from 'swr';
import useSWRMutation from 'swr/mutation';
import DateTimeInput from '@/components/ui/Input/DateTimeInput';
import dayjs from 'dayjs';
import { Button, Descriptions, Divider } from 'antd';
import { usePermissions } from '@/hooks/useAuthStore';
import { Can } from '@/permissions/Can';
import { UpOutlined, DownOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useToast } from '@/components/context/useContext';
import CashCollectionDeviceTypeTable from '@/pages/Finance/CashCollectionDeviceTypeTable';
import CollectionDeviceTable from '@/pages/Finance/CollectionDeviceTable';
import { formatNumber, getShortageToneClass } from '@/utils/tableUnits';
import { updateSearchParams } from '@/utils/searchParamsUtils';
import { useUser } from '@/hooks/useUserStore';

type TableRow = {
  id: number;
  typeName: string;
  sumPaperDeviceType: number;
  sumCoinDeviceType: number;
  sumFactDeviceType: number;
  shortageDeviceType: number;
  virtualSumDeviceType: number;
};

type CashCollectionDevice = {
  id: number;
  deviceId: number;
  deviceName: string;
  deviceType: string;
  oldTookMoneyTime: Date;
  tookMoneyTime: Date;
  sumDevice: number;
  sumCoinDevice: number;
  sumPaperDevice: number;
  virtualSumDevice: number;
};

type Collection = {
  id: number;
  cashCollectionDate: Date;
  oldCashCollectionDate: Date;
  status: string;
  sumFact: number;
  virtualSum: number;
  sumCard: number;
  shortage: number;
  countCar: number;
  countCarCard: number;
  averageCheck: number;
  managerId?: number;
  managerName?: string;
  cashCollectionDeviceType: {
    id: number;
    typeName: string;
    sumCoinDeviceType: number;
    sumPaperDeviceType: number;
    sumFactDeviceType: number;
    shortageDeviceType: number;
    virtualSumDeviceType: number;
  }[];
  cashCollectionDevice: {
    id: number;
    deviceId: number;
    deviceName: string;
    deviceType: string;
    oldTookMoneyTime: Date;
    tookMoneyTime: Date;
    sumDevice: number;
    sumCoinDevice: number;
    sumPaperDevice: number;
    virtualSumDevice: number;
  }[];
};

const CollectionCreation: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const userPermissions = usePermissions();
  const { showToast } = useToast();
  const [isDeletingCollection, setIsDeletingCollection] = useState(false);
  const [selectedManagerId, setSelectedManagerId] = useState<number | undefined>(undefined);
  const user = useUser();

  const id = searchParams.get('id');
  const status = searchParams.get('status');
  const city = Number(searchParams.get('city')) || undefined;
  const posIdFromParams = searchParams.get('posId') ? Number(searchParams.get('posId')) : undefined;

  const isRole4or7 = user.userRoleId === 4 || user.userRoleId === 7;


  const { data: posData } = useSWR(
    [`get-pos`, city],
    () => getPoses({ placementId: city }),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const { data: collections } = useSWR(
    id ? [`get-collection`, id] : null,
    () => getCollectionById(Number(id)),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const poses: { name: string; value: number }[] =
    posData?.map(item => ({ name: item.name, value: item.id })) || [];

  const defaultValues = {
    posId: posIdFromParams || 0,
    cashCollectionDate: '',
  };

  const [formData, setFormData] = useState(defaultValues);

  const { register, handleSubmit, errors, setValue } = useFormHook(formData);

  const { data: workersData } = useSWR(
    formData.posId ? [`get-workers`, formData.posId] : null,
    () => getAllWorkers(formData.posId),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  const workersMap = useMemo(() => {
    const map = new Map<number, AllWorkersResponse['props']>();
    workersData?.forEach((worker: AllWorkersResponse) => {
      if (worker.props) {
        map.set(worker.props.id, worker.props);
      }
    });
    return map;
  }, [workersData]);

  const workers: { name: string; value: number; key: number }[] = useMemo(() => {
    return workersData
      ?.map((worker: AllWorkersResponse) => {
        if (!worker.props) return null;
        return {
          name: worker.props.surname
            ? `${worker.props.name} ${worker.props.surname}`
            : worker.props.name,
          value: worker.props.id,
          key: worker.props.id
        };
      })
      .filter(Boolean) as { name: string; value: number; key: number }[] || [];
  }, [workersData]);

  useEffect(() => {
    if (collections?.managerId) {
      setSelectedManagerId(collections.managerId);
    } else if (user?.id) {
      setSelectedManagerId(user.id);
    }
  }, [collections, id, user]);

  const { trigger: postColl, isMutating: collectionLoading } = useSWRMutation(
    ['post-collection'],
    async () =>
      postCollection({
        cashCollectionDate: new Date(formData.cashCollectionDate),
        posId: formData.posId,
        managerId: selectedManagerId,
      })
  );

  const { trigger: returnColl, isMutating: returningColl } = useSWRMutation(
    id ? ['return-collection'] : null,
    async () => returnCollection(Number(id))
  );

  type FieldType = 'posId' | 'cashCollectionDate';

  const handleInputChange = (field: FieldType, value: string) => {
    const numericFields = ['posId'];
    const updatedValue = numericFields.includes(field) ? Number(value) : value;
    setFormData(prev => ({ ...prev, [field]: updatedValue }));
    setValue(field, value);

    if (field === 'posId') {
      setSelectedManagerId(undefined);
    }
  };

  useEffect(() => {
    if (collections && Object.keys(collections).length > 0) {
      setTableData(collections.cashCollectionDeviceType);

      const correctedDevices = collections.cashCollectionDevice.map(device => {
        const oldDate = new Date(device.oldTookMoneyTime);
        const tookDate = new Date(device.tookMoneyTime);
        if (oldDate >= tookDate) {
          const newTook = new Date(oldDate);
          newTook.setDate(newTook.getDate() + 1);
          return { ...device, tookMoneyTime: newTook };
        }
        return device;
      });

      setDeviceData(correctedDevices);
      setCollectionData(collections);
      setOldCashCollectionDate(collections.oldCashCollectionDate);
      setCashCollectionDate(collections.cashCollectionDate);
    } else {
      setTableData([]);
      setDeviceData([]);
      setCollectionData({} as Collection);
    }
  }, [collections]);

  const onSubmit = async () => {
    try {
      const result = await postColl();
      if (result) {
        setTableData(result.cashCollectionDeviceType);
        setDeviceData(result.cashCollectionDevice);
        setCollectionData(result);
        setHideButton(true);
        updateSearchParams(searchParams, setSearchParams, {
          id: result.id.toString(),
        });
        // resetForm();
      } else {
        throw new Error('Invalid update data.');
      }
    } catch (error) {
      showToast(t('errors.other.errorDuringFormSubmission'), 'error');
      console.error('Error during form submission: ', error);
    }
  };

  const [tableData, setTableData] = useState<TableRow[]>([]);
  const [deviceData, setDeviceData] = useState<CashCollectionDevice[]>([]);
  const [collectionData, setCollectionData] = useState<Collection>(
    {} as Collection
  );
  const [showData, setShowData] = useState(true);
  const [editingRow, setEditingRow] = useState<number | null>(null);
  const [openCashColl, setOpenCashColl] = useState(true);
  const [openCollDevice, setOpenCollDevice] = useState(true);
  const [hideButton, setHideButton] = useState(false);
  const [oldCashCollectionDate, setOldCashCollectionDate] = useState<
    Date | undefined
  >(undefined);
  const [cashCollectionDate, setCashCollectionDate] = useState<
    Date | undefined
  >(undefined);

  useEffect(() => {
    if (location.state?.referrer) {
      sessionStorage.setItem('collectionCreationReferrer', location.state.referrer);
    }
  }, [location.state]);

  const getReferrer = () => {
    return location.state?.referrer || sessionStorage.getItem('collectionCreationReferrer');
  };

  const clearReferrer = () => {
    sessionStorage.removeItem('collectionCreationReferrer');
  };

  const navigateToCollection = () => {
    const referrer = getReferrer();
    clearReferrer();
    if (referrer) {
      navigate(`/finance/collection?${referrer}`);
    } else {
      navigate('/finance/collection');
    }
  };

  const navigateBackWithReferrer = () => {
    const referrer = getReferrer();
    clearReferrer();
    if (referrer) {
      navigate(`/finance/collection?${referrer}`);
    } else {
      navigate(-1);
    }
  };

  const handleTableChange = (
    id: number,
    key: string,
    value: string | number
  ) => {
    setTableData(prevData =>
      prevData?.map(item => (item.id === id ? { ...item, [key]: value } : item))
    );
  };

  const handleDateChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    rowId: number,
    key: string
  ) => {
    const inputDate = e.target.value;
    const isoDate = new Date(inputDate).toISOString();

    setDeviceData(prevData =>
      prevData.map(row =>
        row.deviceId === rowId ? { ...row, [key]: isoDate } : row
      )
    );
  };

  const { trigger: recalCollection, isMutating } = useSWRMutation(
    ['recal-collection'],
    async (
      _,
      {
        arg,
      }: {
        arg: RecalculateCollectionBody;
      }
    ) => {
      return recalculateCollection(arg, collectionData.id);
    }
  );

  const { trigger: senCollection, isMutating: sendingColl } = useSWRMutation(
    ['send-collection'],
    async (
      _,
      {
        arg,
      }: {
        arg: RecalculateCollectionBody;
      }
    ) => {
      return sendCollection(arg, collectionData.id);
    }
  );

  const handleRecalculation = async () => {
    const collectionDeviceType: {
      cashCollectionDeviceTypeId: number;
      sumCoin: number;
      sumPaper: number;
    }[] =
      tableData?.map(data => ({
        cashCollectionDeviceTypeId: data.id,
        sumCoin: Number(data.sumCoinDeviceType),
        sumPaper: Number(data.sumPaperDeviceType),
      })) || [];

    const collectionDevice: {
      cashCollectionDeviceId: number;
      oldTookMoneyTime?: Date;
      tookMoneyTime: Date;
    }[] =
      deviceData?.map(data => ({
        cashCollectionDeviceId: data.id,
        oldTookMoneyTime: data.oldTookMoneyTime,
        tookMoneyTime: data.tookMoneyTime,
      })) || [];

    const result = await recalCollection({
      oldCashCollectionDate: oldCashCollectionDate,
      cashCollectionDate: cashCollectionDate,
      cashCollectionDeviceData: collectionDevice,
      cashCollectionDeviceTypeData: collectionDeviceType,
      managerId: selectedManagerId,
    });

    if (result) {
      setTableData(result.cashCollectionDeviceType);
      setDeviceData(result.cashCollectionDevice);
      (setOldCashCollectionDate(result.oldCashCollectionDate),
        setCashCollectionDate(result.cashCollectionDate));
      setCollectionData(result);
    }
  };

  const handleSend = async () => {
    const collectionDeviceType: {
      cashCollectionDeviceTypeId: number;
      sumCoin: number;
      sumPaper: number;
    }[] =
      tableData?.map(data => ({
        cashCollectionDeviceTypeId: data.id,
        sumCoin: Number(data.sumCoinDeviceType),
        sumPaper: Number(data.sumPaperDeviceType),
      })) || [];

    const collectionDevice: {
      cashCollectionDeviceId: number;
      oldTookMoneyTime?: Date;
      tookMoneyTime: Date;
    }[] =
      deviceData?.map(data => ({
        cashCollectionDeviceId: data.id,
        oldTookMoneyTime: data.oldTookMoneyTime,
        tookMoneyTime: data.tookMoneyTime,
      })) || [];
    const result = await senCollection({
      oldCashCollectionDate: oldCashCollectionDate,
      cashCollectionDate: cashCollectionDate,
      cashCollectionDeviceData: collectionDevice,
      cashCollectionDeviceTypeData: collectionDeviceType,
      managerId: selectedManagerId,
    });

    if (result) {
      setTableData(result.cashCollectionDeviceType);
      setDeviceData(result.cashCollectionDevice);
      setCollectionData(result);
      setOldCashCollectionDate(result.oldCashCollectionDate);
      setCashCollectionDate(result.cashCollectionDate);

      navigateToCollection();
    }
  };

  const handleReturn = async () => {
    const collectionId = id ? Number(id) : collectionData.id;

    if (!collectionId) {
      showToast(t('errors.other.errorDuringFormSubmission'), 'error');
      return;
    }

    const result = id
      ? await returnColl()
      : await returnCollection(collectionId);

    if (result) {
      navigateToCollection();
    }
  };

  const handleDelete = async () => {
    setIsDeletingCollection(true);
    try {
      const collectionId = id ? Number(id) : collectionData.id;

      if (!collectionId) {
        showToast(t('errors.other.errorDuringFormSubmission'), 'error');
        setIsDeletingCollection(false);
        return;
      }

      const result = await mutate(
        [`delete-collection`, collectionId],
        () => deleteCollectionById(collectionId),
        false
      );

      if (result) {
        navigateToCollection();
      }
    } catch (error) {
      showToast(t('success.recordDeleted'), 'error');
    } finally {
      setIsDeletingCollection(false);
    }
  };

  const getManagerName = () => {
    if (collectionData.managerName) {
      return collectionData.managerName;
    }
    if (collectionData.managerId && workersMap) {
      const worker = workersMap.get(collectionData.managerId);
      return worker ? (worker.surname ? `${worker.name} ${worker.surname}` : worker.name) : '-';
    }
    return '-';
  };

  return (
    <div className="space-y-6">
      <div
        className="flex text-primary02 mb-5 cursor-pointer ml-12 md:ml-0 "
        onClick={navigateBackWithReferrer}
      >
        <ArrowLeftOutlined />
        <p className="ms-2">{t('login.back')}</p>
      </div>
      <div className="ml-12 md:ml-0 mb-5">
        <div className="flex items-center space-x-2">
          <span className="text-xl sm:text-3xl font-normal text-text01">
            {t('routes.collection')}
          </span>
        </div>
      </div>

      {status === t('tables.SENT') || status === t('tables.SAVED') ? (
        <></>
      ) : (
        <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
          <div className="flex space-x-4">
            <DateTimeInput
              title={t('finance.collectionDate') + '*'}
              value={
                formData.cashCollectionDate
                  ? dayjs(formData.cashCollectionDate)
                  : undefined
              }
              changeValue={date =>
                handleInputChange(
                  'cashCollectionDate',
                  date ? date.format('YYYY-MM-DDTHH:mm') : ''
                )
              }
              error={!!errors.cashCollectionDate}
              helperText={errors.cashCollectionDate?.message || ''}
              {...register('cashCollectionDate', {
                required: 'Cash Collection Date is required',
              })}
              classname="w-64"
            />
          </div>
          <DropdownInput
            title={t('finance.carWash')}
            options={poses}
            classname="w-64"
            {...register('posId', {
              required: 'Pos ID is required',
              validate: value => value !== 0 || 'Pos ID is required',
            })}
            value={formData.posId}
            onChange={value => handleInputChange('posId', value)}
            error={!!errors.posId}
            helperText={errors.posId?.message}
          />
          {!hideButton && (
            <div className="flex justify-between">
              <Button
                htmlType="submit"
                loading={collectionLoading}
                type="primary"
              >
                {t('finance.form')}
              </Button>
            </div>
          )}
        </form>
      )}
      <div className="flex justify-end">
        {collectionData && Object.keys(collectionData).length > 0 && (
          <Button
            icon={showData ? <UpOutlined /> : <DownOutlined />}
            onClick={() => setShowData(!showData)}
          >
            {t('finance.add')}
          </Button>
        )}
      </div>
      {showData && collectionData && Object.keys(collectionData).length > 0 && (
        <>
          <Descriptions
            title={''}
            column={{ xs: 1, sm: 2, md: 2, lg: 3, xl: 3, xxl: 3 }}
            labelStyle={{ fontWeight: 500 }}
            contentStyle={{
              textAlign: 'right',
              fontSize: '16px',
              fontWeight: 'bold',
            }}
          >
            <Descriptions.Item label={t('finance.no')}>
              {collectionData.id}
            </Descriptions.Item>
            <Descriptions.Item label={t('marketing.total')}>{`${formatNumber(collectionData.sumFact) || '00'
              } ₽`}</Descriptions.Item>
            <Descriptions.Item label={t('finance.cars')}>
              {formatNumber(collectionData.countCar) || 0}
            </Descriptions.Item>
            {!isRole4or7 && (
              <Descriptions.Item label={t('finance.cash')}>{`${formatNumber(collectionData.virtualSum) || '00'
                } ₽`}</Descriptions.Item>
            )}

            <Descriptions.Item label={t('finance.short')}>
              <span className={getShortageToneClass(collectionData.shortage)}>{`${formatNumber(collectionData.shortage) || '00'
              } ₽`}</span>
            </Descriptions.Item>
            <Descriptions.Item label={t('marketing.avg')}>{`${collectionData.averageCheck
              ? formatNumber(collectionData.averageCheck)
              : '0'
              } ₽`}</Descriptions.Item>
          </Descriptions>
          <div className="flex flex-col space-y-5">
            <div className="flex space-x-2 items-center">
              <div className="text-black opacity-40 font-medium">
                {t('finance.oldCashDate')} :
              </div>
              {status === t('tables.SENT') ? (
                <div className="font-bold">
                  {dayjs(oldCashCollectionDate).format('DD-MM-YYYY HH:mm:ss')}
                </div>
              ) : (
                <DateTimeInput
                  value={
                    oldCashCollectionDate
                      ? dayjs(oldCashCollectionDate)
                      : undefined
                  }
                  changeValue={date =>
                    setOldCashCollectionDate(date ? date.toDate() : undefined)
                  }
                  {...register('cashCollectionDate')}
                  classname="w-64"
                />
              )}
            </div>
            <div className="flex space-x-2 items-center">
              <div className="text-black opacity-40 font-medium">
                {t('finance.responsible')} :
              </div>
              {status === t('tables.SENT') ? (
                <div className="font-bold w-64">
                  {getManagerName()}
                </div>
              ) : (
                <DropdownInput
                  title=""
                  options={workers}
                  classname="w-64"
                  value={selectedManagerId || 0}
                  onChange={(value) => setSelectedManagerId(Number(value))}
                  error={false}
                />
              )}
            </div>

            <div className="flex space-x-2 items-center">
              <div className="text-black opacity-40 font-medium min-w-[150px]">
                {t('finance.cashDate')} :
              </div>
              {status === t('tables.SENT') ? (
                <div className="font-bold">
                  {dayjs(cashCollectionDate).format('DD-MM-YYYY HH:mm:ss')}
                </div>
              ) : (
                <DateTimeInput
                  value={
                    cashCollectionDate ? dayjs(cashCollectionDate) : undefined
                  }
                  changeValue={date =>
                    setCashCollectionDate(date ? date.toDate() : undefined)
                  }
                  {...register('cashCollectionDate')}
                  classname="w-64"
                />
              )}
            </div>
          </div>
          <Divider />
        </>
      )}
      <div>
        {tableData.length > 0 ? (
          <div>
            <div className="flex items-center space-x-2">
              <div
                className="cursor-pointer bg-background03 w-6 h-6 rounded text-text01 flex items-center justify-center"
                onClick={() => setOpenCashColl(!openCashColl)}
              >
                {openCashColl ? <UpOutlined /> : <DownOutlined />}
              </div>
              <div className="text-2xl font-semibold text-text01">
                {t('finance.cashColl')}
              </div>
            </div>
            {openCashColl && (
              <CashCollectionDeviceTypeTable
                tableData={tableData}
                status={String(status)}
                t={t}
                handleTableChange={handleTableChange}
                loading={collectionLoading}
                hideVirtualSum={isRole4or7}
              />
            )}
          </div>
        ) : (
          <></>
        )}
      </div>
      <div>
        {tableData.length > 0 ? (
          <div>
            <div className="flex items-center space-x-2">
              <div
                className="cursor-pointer bg-background03 w-6 h-6 rounded text-text01 flex items-center justify-center"
                onClick={() => setOpenCollDevice(!openCollDevice)}
              >
                {openCollDevice ? <UpOutlined /> : <DownOutlined />}
              </div>
              <div className="text-2xl font-semibold text-text01">
                {t('finance.collDev')}
              </div>
            </div>
            {openCollDevice && (
              <CollectionDeviceTable
                deviceData={deviceData}
                editingRow={editingRow}
                setEditingRow={setEditingRow}
                handleDateChange={handleDateChange}
                status={String(status)}
                t={t}
                loading={collectionLoading}
                hideVirtualSum={isRole4or7}
                onSaveError={(msg) => showToast(msg, 'error')}
              />
            )}
          </div>
        ) : (
          <></>
        )}
      </div>
      {collectionData && Object.keys(collectionData).length > 0 && (
        <div className="flex space-x-3">
          <Button onClick={navigateBackWithReferrer}>
            {t('organizations.cancel')}
          </Button>
          <Can
            requiredPermissions={[
              { action: 'manage', subject: 'CashCollection' },
              { action: 'create', subject: 'CashCollection' },
            ]}
            userPermissions={userPermissions}
          >
            {allowed =>
              allowed &&
              status !== t('tables.SENT') && (
                <div className="flex space-x-3">
                  <Button
                    onClick={handleDelete}
                    loading={isDeletingCollection}
                    className="bg-errorFill text-text04 hover:bg-red-300"
                  >
                    {t('marketing.delete')}
                  </Button>
                  <Button
                    htmlType="submit"
                    loading={isMutating}
                    type="primary"
                    onClick={handleRecalculation}
                  >
                    {t('finance.recal')}
                  </Button>
                  <Button
                    htmlType="submit"
                    loading={sendingColl}
                    type="primary"
                    onClick={handleSend}
                  >
                    {t('finance.recalSend')}
                  </Button>
                </div>
              )
            }
          </Can>
          <Can
            requiredPermissions={[
              { action: 'manage', subject: 'CashCollection' },
              { action: 'update', subject: 'CashCollection' },
            ]}
            userPermissions={userPermissions}
          >
            {allowed =>
              allowed &&
              status === t('tables.SENT') && (
                <Button
                  loading={returningColl}
                  type="primary"
                  onClick={handleReturn}
                >
                  {t('finance.return')}
                </Button>
              )
            }
          </Can>
        </div>
      )}
    </div>
  );
};

export default CollectionCreation;