import { AxiosResponse } from 'axios';
import api from '@/config/axiosConfig';
import ProgramDevice from '@/pages/Pos/ProgramDevice';

enum POS {
  GET_POSES = 'user/organization/pos',
  POST_POS = 'user/pos',
  GET_DEPOSIT = '/user/pos/monitoring',
  GET_PROGRAMS = '/user/pos/program',
  GET_CURRENCY = 'user/device/currency',
}

export enum CarWashPosType {
  SelfService = 'SelfService',
  Portal = 'Portal',
  SelfServiceAndPortal = 'SelfServiceAndPortal',
}

export enum CurrencyType {
  CASH = 'CASH',
  CASHLESS = 'CASHLESS',
  VIRTUAL = 'VIRTUAL',
}

enum CurrencyView {
  COIN = 'COIN',
  PAPER = 'PAPER',
}

type Pos = {
  id: number;
  name: string;
  slug: string;
  monthlyPlan: number;
  timeWork: string;
  organizationId: number;
  posMetaData: string;
  timezone: number;
  image: string;
  rating: number;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  createdById: number;
  updatedById: number;
  address: {
    id: number;
    city: string;
    location: string;
    lat: number;
    lon: number;
  };
  posType: {
    id: number;
    name: string;
    slug: string;
    carWashPosType: string;
    minSumOrder: number;
    maxSumOrder: number;
    stepSumOrder: number;
  };
};

type PosBody = {
  name: string;
  startTime: string;
  endTime: string;
  posMetaData?: string;
  address: {
    city: string;
    location: string;
    lat?: string | null;
    lon?: string | null;
  };
  organizationId: number | null;
  carWashPosType: string;
  minSumOrder: number | null;
  maxSumOrder: number | null;
  stepSumOrder: number | null;
};

export type PosRequestBody = {
  name: string;
  startTime: string;
  endTime: string;
  posMetaData: string;
  city: string;
  location: string;
  lat: string;
  lon: string;
  organizationId: number;
  carWashPosType: string | null;
  minSumOrder: number | null;
  maxSumOrder: number | null;
  stepSumOrder: number | null;
};

type UpdatePosBody = {
  name?: string;
  publicName?: string;
  startTime?: string;
  endTime?: string;
  posMetaData?: string;
  address?: {
    city: string;
    location: string;
    lat?: string | null;
    lon?: string | null;
  };
  organizationId?: number | null;
  carWashPosType?: string;
  minSumOrder?: number | null;
  maxSumOrder?: number | null;
  stepSumOrder?: number | null;
  homeBannerUrl?: string | null;
  headerBannerUrl?: string | null;
};

interface AddressProps {
  id: number;
  city: string;
  location: string;
  lat: string;
  lon: string;
}

interface Address {
  props: AddressProps;
}

interface CarWashProps {
  id: number;
  name: string;
  publicName?: string;
  slug: string;
  startTime?: string;
  endTime?: string;
  organizationId: number;
  placementId: number | null;
  posMetaData: string;
  timezone: number;
  addressId: number;
  address: Address;
  image: string;
  rating: number | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  createdById: number;
  updatedById: number;
  carWashPosType: string;
  minSumOrder: number;
  maxSumOrder: number;
  stepSumOrder: number;
  isCustomBannerEnabled?: boolean;
  homeBannerUrl?: string | null;
  headerBannerUrl?: string | null;
  logoUrl?: string | null;
  brandName?: string | null;
  positionSalaryRates: {
    hrPositionId: number;
    hrPositionName: string;
    baseRateDay: number;
    bonusRateDay: number;
    baseRateNight: number;
    bonusRateNight: number;
  }[];
}

interface UpdateCarWashResponse {
  props: CarWashProps;
  positionSalaryRates?: {
    hrPositionId: number;
    hrPositionName: string;
    baseRateDay: number | null;
    bonusRateDay: number | null;
    baseRateNight: number | null;
    bonusRateNight: number | null;
  }[];
}

export enum TurningType {
  PAYMENT = 'PAYMENT',
  CLEANING = 'CLEANING',
}

type DepositParam = {
  dateStart: Date;
  dateEnd: Date;
  posId?: number;
  posIds?: number[];
  organizationId?: number;
  placementId?: number;
  placementIds?: number[];
  countryId?: number;
  turningType?: TurningType;
  page?: number;
  size?: number;
};

const serializeDepositQueryParams = (params: DepositParam) => {
  const { placementIds, posIds, ...rest } = params;

  return {
    ...rest,
    placementIds:
      placementIds?.length ? placementIds.join(',') : undefined,
    posIds: posIds?.length ? posIds.join(',') : undefined,
  };
};

export type DepositResponse = {
  id: number;
  name: string;
  city: string;
  counter: number;
  cashSum: number;
  virtualSum: number;
  yandexSum: number;
  onviSum: number;
  mobileSum: number;
  cardSum: number;
  lastOper: Date;
  discountSum: number;
  cashbackSumCard: number;
  cashbackSumMub: number;
  carCount: number;           
  receiptAverage: number;   
};

type DepositPosResponse = {
  oper: {
    id: number;
    name: string;
    city: string;
    counter: number;
    cashSum: number;
    virtualSum: number;
    yandexSum: number;
    onviSum: number;
    mobileSum: number;
    cardSum: number;
    lastOper: Date;
    discountSum: number;
    cashbackSumCard: number;
    cashbackSumMub: number;
    carCount: number;           
    receiptAverage: number;
    legalOperSum: number;
    optiSum: number; 
  }[];
  totalCount: number;
};

export type DepositDeviceResponse = {
  oper: {
    id: number;
    sumOper: number;
    dateOper: Date;
    dateLoad: Date;
    counter: number;
    localId: number;
    currencyType: string;
  }[];
  totalCount: number;
};

export type ProgramDetail = {
  programName: string;
  counter: number;
  totalTime: number;
  averageTime: string;
  totalProfit?: number;
  averageProfit?: number;
  lastOper?: Date;
};

export type Program = {
  id: number;
  name: string;
  posType?: CarWashPosType;
  programsInfo: ProgramDetail[];
};

type ProgramPosResponse = {
  prog: {
    id: number;
    name: string;
    posType?: CarWashPosType;
    programsInfo: {
      programName: string;
      counter: number;
      totalTime: number;
      averageTime: string;
      totalProfit?: number;
      averageProfit?: number;
      lastOper?: Date;
    }[];
  }[];
  totalCount: number;
};

type ProgramDevice = {
  prog: {
    id: number;
    name: string;
    dateBegin: Date;
    dateEnd: Date;
    time: string;
    localId: number;
    payType: string;
    isCar: number;
  }[];
  totalCount: number;
};

export type ProgramDeviceType = ProgramDevice['prog'][0];

type DevicesParams = {
  turningType?: TurningType;
  dateStart: Date;
  dateEnd: Date;
};

type DeviceParams = {
  dateStart: Date;
  dateEnd: Date;
  turningType?: TurningType; 
  page?: number;
  size?: number;
};

type PlanFactResponse = {
  plan: {
    posId: number;
    plan: number;
    cashFact: number;
    virtualSumFact: number;
    yandexSumFact: number;
    onviSumFact: number;
    legalOperSumFact: number;
    sumFact: number;
    completedPercent: number;
    notCompletedPercent: number;
  }[];
  totalCount: number;
};

export type PlanFactMonthlyByPosResponse = {
  posId: number;
  monthly: {
    monthDate: string;
    plan: number;
    cashFact: number;
    virtualSumFact: number;
    yandexSumFact: number;
    onviSumFact: number;
    legalOperSumFact: number;
    sumFact: number;
    completedPercent: number;
    notCompletedPercent: number;
  }[];
  total: {
    plan: number;
    cashFact: number;
    virtualSumFact: number;
    yandexSumFact: number;
    onviSumFact: number;
    legalOperSumFact: number;
    sumFact: number;
    completedPercent: number;
    notCompletedPercent: number;
  };
};

type CurrencyResponse = {
  id: number;
  code: number;
  name: number;
  currencyType: CurrencyType;
  currencyView?: CurrencyView;
};

export type FalseDepositResponse = {
  deviceId: number;
  deviceName: string;
  operDay: Date;
  falseOperCount: string;
};

export type FalseDepositDeviceResponse = {
  oper: {
    id: number;
    sumOper: number;
    dateOper: Date;
    dateLoad: Date;
    counter: string;
    localId: number;
    currencyType: string;
    falseCheck: boolean;
  }[];
  totalCount: number;
};

export async function getPosById(id: number): Promise<UpdateCarWashResponse> {
  const response: AxiosResponse<UpdateCarWashResponse> = await api.get(
    `user/pos/${id}`
  );
  return response.data;
}

export async function createCarWash(
  body: PosBody,
  file?: File | null
): Promise<Pos> {
  const formData = new FormData();

  for (const key in body) {
    const value = body[key as keyof PosBody];
    if (value !== undefined && value !== null) {
      if (typeof value === 'object' && !Array.isArray(value)) {
        formData.append(key, JSON.stringify(value));
      } else {
        formData.append(key, value.toString());
      }
    }
  }

  if (file) {
    formData.append('file', file);
  }

  const response: AxiosResponse<Pos> = await api.post(POS.POST_POS, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
}

export async function updateCarWash(
  id: number,
  body: UpdatePosBody,
  file?: File | null
): Promise<Pos> {
  const formData = new FormData();

  for (const key in body) {
    const value = body[key as keyof UpdatePosBody];
    if (value !== undefined && value !== null) {
      if (typeof value === 'object' && !Array.isArray(value)) {
        formData.append(key, JSON.stringify(value));
      } else {
        formData.append(key, value.toString());
      }
    }
  }

  if (file) {
    formData.append('file', file);
  }

  const response: AxiosResponse<Pos> = await api.patch(
    `user/pos/${id}`,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );
  return response.data;
}

export async function updatePosBannerSettings(
  id: number,
  body: {
    isCustomBannerEnabled?: boolean;
    homeBannerUrl?: string | null;
    headerBannerUrl?: string | null;
    logoUrl?: string | null;
    brandName?: string | null;
  }
): Promise<Pos> {
  const formData = new FormData();

  if (body.isCustomBannerEnabled !== undefined) {
    formData.append('isCustomBannerEnabled', String(body.isCustomBannerEnabled));
  }
  // null clears the banner: the backend treats an empty string as removal
  if (body.homeBannerUrl !== undefined) {
    formData.append('homeBannerUrl', body.homeBannerUrl ?? '');
  }
  if (body.headerBannerUrl !== undefined) {
    formData.append('headerBannerUrl', body.headerBannerUrl ?? '');
  }
  if (body.logoUrl !== undefined) {
    formData.append('logoUrl', body.logoUrl ?? '');
  }
  if (body.brandName !== undefined) {
    formData.append('brandName', body.brandName ?? '');
  }

  // Do not set Content-Type manually — axios/browser must add the multipart boundary
  const response: AxiosResponse<Pos> = await api.patch(
    `user/pos/${id}`,
    formData
  );
  return response.data;
}

export async function deleteCarWash(id: number): Promise<{ status: string }> {
  const response: AxiosResponse<{ status: string }> = await api.patch(
    `user/pos/${id}/delete`
  );
  return response.data;
}

export async function postPosData(body: PosBody): Promise<Pos> {
  const response: AxiosResponse<Pos> = await api.post(POS.POST_POS, body);
  return response.data;
}

export async function getDeposit(
  posId: number | string,
  params: DevicesParams
): Promise<DepositResponse[]> {
  const response: AxiosResponse<DepositResponse[]> = await api.get(
    POS.GET_DEPOSIT + `/${posId}`,
    { params }
  );
  return response.data;
}

export async function getDepositPos(
  params: DepositParam
): Promise<DepositPosResponse> {
  const response: AxiosResponse<DepositPosResponse> = await api.get(
    POS.GET_DEPOSIT,
    { params: serializeDepositQueryParams(params) }
  );
  return response.data;
}

export async function getDepositDevice(
  deviceId: number,
  params: DeviceParams & { currencyId?: number }
): Promise<DepositDeviceResponse> {
  const response: AxiosResponse<DepositDeviceResponse> = await api.get(
    `/user/device/monitoring/${deviceId}`,
    { params }
  );
  return response.data;
}

export async function getPrograms(
  posId: number | string,
  params: DevicesParams
): Promise<Program[]> {
  const response: AxiosResponse<Program[]> = await api.get(
    POS.GET_PROGRAMS + `/${posId}`,
    { params }
  );
  return response.data;
}

export async function getProgramPos(
  params: DepositParam
): Promise<ProgramPosResponse> {
  const response: AxiosResponse<ProgramPosResponse> = await api.get(
    POS.GET_PROGRAMS,
    { params }
  );
  return response.data;
}

export async function getProgramDevice(
  deviceId: number,
  params: DeviceParams
): Promise<ProgramDevice> {
  const response: AxiosResponse<ProgramDevice> = await api.get(
    `/user/device/program/${deviceId}`,
    { params }
  );
  return response.data;
}

export async function getPlanFact(
  params: DepositParam
): Promise<PlanFactResponse> {
  const response: AxiosResponse<PlanFactResponse> = await api.get(
    POS.POST_POS + '/plan-fact',
    { params }
  );
  return response.data;
}

export async function getPlanFactMonthlyByPos(
  posId: number,
  params: { dateStart: Date; dateEnd: Date }
): Promise<PlanFactMonthlyByPosResponse> {
  const response: AxiosResponse<PlanFactMonthlyByPosResponse> = await api.get(
    `user/pos/plan-fact/${posId}/monthly`,
    { params }
  );
  return response.data;
}

export async function getCurrency(): Promise<CurrencyResponse[]> {
  const url = POS.GET_CURRENCY;
  const response: AxiosResponse<CurrencyResponse[]> = await api.get(url);
  return response.data;
}

export async function getFalseDepositDevice(
  posId: number,
  params: DeviceParams
): Promise<FalseDepositResponse[]> {
  const response: AxiosResponse<FalseDepositResponse[]> = await api.get(
    `/user/pos/false-operations/${posId}`,
    { params }
  );
  return response.data;
}

export async function deleteFalseOperations(body: {
  ids: number[];
}): Promise<{ status: 'SUCCESS' }> {
  const response: AxiosResponse<{ status: 'SUCCESS' }> = await api.delete(
    `/user/device/operations`,
    { data: body }
  );
  return response.data;
}

export async function getFalseDepositDeviceById(
  deviceId: number,
  params: DeviceParams
): Promise<FalseDepositDeviceResponse> {
  const response: AxiosResponse<FalseDepositDeviceResponse> = await api.get(
    `/user/device/false-operations/${deviceId}`,
    { params }
  );
  return response.data;
}

export type UpdatePositionSalaryRateRequest = {
  posId: number;
  hrPositionId: number;
  baseRateDay: number;
  bonusRateDay: number;
  baseRateNight: number;
  bonusRateNight: number;
};

export type UpdatePosMonthlyPlanRequest = {
  monthDate: string;
  monthlyPlan: number;
};

export type UpdatePosMonthlyPlanResponse = {
  id: number;
  posId: number;
  monthDate: string;
  monthlyPlan: number;
};

export async function updatePosMonthlyPlan(
  id: number,
  body: UpdatePosMonthlyPlanRequest
): Promise<UpdatePosMonthlyPlanResponse> {
  const response: AxiosResponse<UpdatePosMonthlyPlanResponse> = await api.patch(
    `user/pos/${id}/monthly-plan`,
    body
  );
  return response.data;
}

export async function updatePositionSalaryRate(
  id: number,
  body: UpdatePositionSalaryRateRequest
): Promise<{ status: 'SUCCESS' }> {
  const response: AxiosResponse<{ status: 'SUCCESS' }> = await api.patch(
    `user/pos/${id}/position-salary-rate`,
    body
  );
  return response.data;
}
