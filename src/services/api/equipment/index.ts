import { AxiosResponse } from 'axios';
import api from '@/config/axiosConfig';

enum EQUIPMENT {
  GET_INCIDENT = 'user/incident',
  GET_POS = 'user/pos/filter',
  GET_POS_DEVICE = 'user/device/filter/pos',
  GET_EQUIPMENT = 'user/equipment/pos',
  GET_INCIDENT_EQUIPMENT = 'user/equipment/incident-info',
  GET_PROGRAMS = 'user/device/program/type',
  TECH_EXPENSE = 'user/tech-expense/consumables',
  EXPENSE_REPORT = 'user/tech-expense',
  TECH_PARAMS = 'user/device/tech-params',
  DOWNTIME = 'user/device/downtime',
}

enum TECHTASKS {
  CREATE_TECH_TASK = 'user/tech-task',
  READ_TECH_TASK_ITEM = 'user/tech-task/item',
  GET_CHEMICAL_CONSUMPTION = 'user/tech-task/chemistry-report',
  GET_CONSUMPTION_RATE = 'user/equipment/rate',
}

export enum StatusTechTask {
  PAUSE = 'PAUSE',
  ACTIVE = 'ACTIVE',
  RETURNED = 'RETURNED',
  FINISHED = 'FINISHED',
  OVERDUE = 'OVERDUE',
}

export enum TypeTechTask {
  ONETIME = 'ONETIME',
  REGULAR = 'REGULAR',
}

export enum PeriodType {
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
  YEARLY = 'YEARLY',
  CUSTOM = 'CUSTOM',
}

export enum StatusWorkers {
  BLOCKED = 'BLOCKED',
  ACTIVE = 'ACTIVE',
  DELETED = 'DELETED',
  VERIFICATE = 'VERIFICATE'
}

type IncidentParam = {
  dateStart: string;
  dateEnd: string;
  posId?: number;
  placementId?: number;
};

export enum EIncidentStatus {
  NEW = 'NEW',
  RESOLVED = 'RESOLVED',
}

export type Incident = {
  id: number;
  posId: number;
  workerId: number;
  appearanceDate: Date;
  startDate: Date;
  finishDate: Date;
  objectName: string;
  equipmentKnot: string;
  equipmentKnotTypeDevice: string;
  incidentName: string;
  incidentReason: string;
  incidentSolution: string;
  repair: string;
  downtime: string;
  comment: string;
  programId: number;
  status?: EIncidentStatus;
  equipmentKnotTypeDeviceId?: number;
  equipmentKnotId?: number;
  incidentNameId?: number;
  incidentReasonId?: number;
  incidentSolutionId?: number;
};

export type IncidentBody = {
  posId: number;
  workerId: number;
  appearanceDate: string;
  startDate: string;
  finishDate: string;
  objectName: string;
  equipmentKnotTypeDeviceId?: number
  equipmentKnotId?: number;
  incidentNameId?: number;
  incidentReasonId?: number;
  incidentSolutionId?: number;
  downtime: number;
  comment: string;
  carWashDeviceProgramsTypeId?: number;
};

type UpdateIncidentBody = {
  incidentId: number;
  workerId?: number;
  appearanceDate?: string;
  startDate?: string;
  finishDate?: string;
  objectName?: string;
  equipmentKnotTypeDeviceId?: number
  equipmentKnotId?: number;
  incidentNameId?: number;
  incidentReasonId?: number;
  incidentSolutionId?: number;
  downtime?: number;
  comment?: string;
  carWashDeviceProgramsTypeId?: number;
};

type PostIncidentResponse = {
  props: {
    id: number;
    posId: number;
    workerId: number;
    appearanceDate: Date;
    startDate: Date;
    finishDate: Date;
    objectName: string;
    equipmentKnotId: number;
    incidentNameId: number;
    incidentReasonId: number;
    incidentSolutionId: number;
    downtime: number;
    comment: string;
    carWashDeviceProgramsTypeId: number;
    createdAt: Date;
    updatedAt: Date;
    createdById: number;
    updatedById: number;
  };
};

export type PosResponse = {
  id: number;
  name: string;
  slug: string;
  address: string;
  organizationId: number;
  placementId: number;
  timezone: number;
  posStatus: string;
  createdAt: Date;
  updatedAt: Date;
  createdById: number;
  updatedById: number;
};

export type WorkerResponse = {
  id: number;
  name: string;
  surname: string;
  middlename: string;
  organizationName: string;
  /** @deprecated ONVIONE-256 — API no longer returns User.position */
  position?: string;
  roleName: string;
  status: string;
  createAt: Date;
};

export type WorkerBlockResponse = {
  id: number;
  name: string;
  surname: string;
  middlename: string;
  email: string;
  /** @deprecated ONVIONE-256 */
  position?: string;
  userRoleId: number;
  status: StatusWorkers;
  createdAt: Date;
  updatedAt: Date;
};

type DeviceResponse = {
  props: {
    id: number;
    name: string;
    carWashDeviceMetaData: string;
    status: string;
    ipAddress: string;
    carWashDeviceTypeId: number;
    carWashPosId: number;
  };
};

export interface EquipmentKnot {
  id: number;
  name: string;
}

export interface EquipmentType {
  id: number;
  name: string;
  equipmentKnots: EquipmentKnot[];
}

type IncidentEquipmentKnotResponse = {
  id: number;
  problemName: string;
  reason: {
    id: number;
    infoName: string;
  }[];
  solution: {
    id: number;
    infoName: string;
  }[];
};

type AllProgramsResponse = {
  props: {
    id: number;
    carWashDeviceTypeId: number;
    name: string;
    code: string;
    description: string;
    orderNum: number;
  };
};

export type TechTaskBody = {
  name: string;
  posId?: number;
  posIds?: number[];
  type: TypeTechTask;
  periodType?: PeriodType;
  customPeriodDays?: number;
  markdownDescription?: string;
  startDate: Date;
  endSpecifiedDate?: Date;
  techTaskItem: number[];
  tagIds: number[];
};

type UpdateTechTaskBody = {
  techTaskId: number;
  name?: string;
  status?: StatusTechTask;
  periodType?: PeriodType;
  customPeriodDays?: number;
  markdownDescription?: string;
  endSpecifiedDate?: Date;
  sendWorkDate?: Date;
  techTaskItem?: number[];
  tagIds?: number[];
};

type TechTaskResponse = {
  props: {
    id: number;
    name: string;
    posId: number;
    type: TypeTechTask;
    status: StatusTechTask;
    periodType?: PeriodType;
    customPeriodDays?: number;
    nextCreateDate?: Date;
    endSpecifiedDate?: Date;
    startDate: Date;
    startWorkDate?: Date;
    sendWorkDate?: Date;
    executorId?: number;
    createdAt?: Date;
    updatedAt?: Date;
    createdById: number;
    updatedById: number;
    tags: {
      id: number;
      name: string;
      code?: string;
    }[];
  };
};

type TechTaskItemResponse = {
  props: {
    id: number;
    title: string;
    code?: string;
    type: string;
    group: string;
  };
};

export type TechTasksItem = {
  id: number;
  title: string;
  type: string;
  group: string;
  code: string;
  value?: string | null;
  image?: string | null;
};

export type TechTasksTags = {
  id: number;
  name: string;
  code?: string;
};

export type TechTaskShapeResponse = {
  id: number;
  name: string;
  posId: number;
  type: TypeTechTask;
  status: StatusTechTask;
  periodType?: PeriodType;
  customPeriodDays?: number;
  markdownDescription?: string;
  endSpecifiedDate?: Date;
  startWorkDate?: Date;
  sendWorkDate?: Date;
  executorId?: number;
  items: TechTasksItem[];
  tags: TechTasksTags[];
  createdBy: {
    firstName: string;
    lastName: string;
    id: number;
  };
  executor: {
    firstName: string;
    lastName: string;
    id: number;
  }
};

type TechTaskShapeBody = {
  valueData: {
    itemValueId: number;
    value: string;
    imageUrl?: string;
  }[];
};

type TechTaskShapeWithUrlsBody = {
  valueData: {
    itemValueId: number;
    value: string;
  }[];
  imageUrls: {
    itemValueId: number;
    imageUrl: string;
  }[];
};

type ChemicalParams = {
  dateStart: string;
  dateEnd: string;
  posId: number | string;
  placementId: number | string;
};

export interface TechTaskChemistryReportResponse {
  posChemistryProductions: PosChemistryProduction[];
  chemistryAddLevels: PosChemistryAddLevel[];
}

export interface PosChemistryProduction {
  techTaskId: number;
  period: string;
  techRateInfos: TechRateInfo[];
}

export interface TechRateInfo {
  code: string;
  spent: string;
  time: string;
  recalculation: string;
  service: string;
}

export interface PosChemistryAddLevel {
  code: string;
  level: number | null;
  add: number | null;
  drain: number | null;
  techTaskDate: string;
}

export type ConsumptionRateResponse = {
  id: number;
  programTypeName: string;
  literRate: number;
  concentration: number;
};

type ConsumptionRateCoeffPatch = {
  valueData: {
    programTechRateId: number;
    literRate: number;
    concentration: number;
  }[];
};

type ConsumptionRateCoeffPatchResponse = {
  props: {
    id: number;
    carWashPosId: number;
    carWashDeviceProgramsTypeId: number;
    literRate: number;
    concentration: number;
  };
};

type PosParams = {
  placementId?: number;
  placementIds?: number[];
  organizationId?: number;
  posId?: number;
  posIds?: number[];
  search?: string;
  size?: number;
  page?: number;
};

const serializePosFilterQueryParams = (params: PosParams) => {
  const { placementIds, posIds, ...rest } = params;

  return {
    ...rest,
    placementIds:
      placementIds?.length ? placementIds.join(',') : undefined,
    posIds: posIds?.length ? posIds.join(',') : undefined,
  };
};

type ProgramParams = {
  posId?: number;
};

type CreateTags = {
  name: string;
  code?: string;
};

type CreateTagsResponse = {
  props: {
    id: number;
    name: string;
    code?: string;
  };
};

type TechTasksManageParams = {
  posId?: number;
  page?: number;
  size?: number;
};

type TechTasksManageResponse = {
  techTaskManageInfo: {
    id: number;
    name: string;
    posId: number;
    type: string;
    status: string;
    periodType?: string;
    customPeriodDays?: number;
    markdownDescription?: string;
    nextCreateDate?: Date;
    endSpecifiedDate?: Date;
    startDate: Date;
    items: {
      id: number;
      title: string;
    }[];
    createdAt: Date;
    updatedAt: Date;
    createdById: number;
    updatedById: number;
    tags: {
      id: number;
      name: string;
      code?: string;
    }[];
  }[];
  totalCount: number;
};

export type TechTaskManagerInfoRaw =
  TechTasksManageResponse['techTaskManageInfo'][number];

export type TechTaskManagerInfo = {
  id: number;
  name: string;
  posId: number;
  type: TypeTechTask;
  status: StatusTechTask;
  periodType?: PeriodType;
  customPeriodDays?: number;
  markdownDescription?: string;
  nextCreateDate?: Date;
  endSpecifiedDate?: Date;
  startDate: Date;
  items: {
    id: number;
    title: string;
  }[];
  createdAt: Date;
  updatedAt: Date;
  createdById: number;
  updatedById: number;
  tags: {
    id: number;
    name: string;
    code?: string;
  }[];
};

export const transformTechTaskManagerInfo = (raw: TechTaskManagerInfoRaw): TechTaskManagerInfo => ({
  ...raw,
  type: raw.type as TypeTechTask,
  status: raw.status as StatusTechTask,
  periodType: raw.periodType as PeriodType | undefined,
});

type TechTasksExecutionParams = {
  posId?: number;
  status?: StatusTechTask;
  page?: number;
  size?: number;
  organizationId?: number;
  name?: string;
  tags?: string[];
  startDate?: string;
  endDate?: string;
  authorId?: number;
  executorId?: number;
};

type TechTasksExecutionResponse = {
  techTaskReadAll: {
    id: number;
    name: string;
    posId: number;
    type: string;
    status: string;
    periodType?: string;
    customPeriodDays?: number;
    endSpecifiedDate?: Date;
    startWorkDate?: Date;
    sendWorkDate?: Date;
    executorId?: number;
    posName?: string;
    tags: {
      id: number;
      name: string;
      code?: string;
    }[];
    createdBy: {
      firstName: string;
      lastName: string;
      id: number
    } | null;
    executor: {
      firstName: string;
      lastName: string;
      id: number
    } | null;
  }[];
  totalCount: number;
};

export type TechTaskReadAllRaw =
  TechTasksExecutionResponse['techTaskReadAll'][number];

export type TechTaskReadAll = {
  id: number;
  name: string;
  posId: number;
  type: TypeTechTask;
  status: StatusTechTask;
  periodType?: PeriodType;
  customPeriodDays?: number;
  endSpecifiedDate?: Date;
  startWorkDate?: Date;
  sendWorkDate?: Date;
  executorId?: number;
  posName?: string;
  tags: {
    id: number;
    name: string;
    code?: string;
  }[];
  createdBy: {
    firstName: string;
    lastName: string;
    id: number
  } | null;
  executor: {
    firstName: string;
    lastName: string;
    id: number
  } | null;
};

export const transformTechTaskReadAll = (raw: TechTaskReadAllRaw): TechTaskReadAll => ({
  ...raw,
  type: raw.type as TypeTechTask,
  status: raw.status as StatusTechTask,
  periodType: raw.periodType as PeriodType | undefined,
});

type TechTasksReportParams = {
  posId?: number;
  type?: TypeTechTask;
  status?: StatusTechTask;
  page?: number;
  size?: number;
  organizationId?: number;
  name?: string;
  tags?: string[];
  startDate?: string;
  endDate?: string;
  executorId?: number;
};

type WorkersParams = {
  page?: number;
  size?: number;
  roleId?: number;
  status?: StatusWorkers;
  name?: string;
};

export async function getIncident(params: IncidentParam): Promise<Incident[]> {
  const response: AxiosResponse<Incident[]> = await api.get(
    EQUIPMENT.GET_INCIDENT,
    { params }
  );

  return response.data;
}

export async function createIncident(
  body: IncidentBody
): Promise<PostIncidentResponse> {
  const response: AxiosResponse<PostIncidentResponse> = await api.post(
    EQUIPMENT.GET_INCIDENT,
    body
  );
  return response.data;
}

export async function updateIncident(
  body: UpdateIncidentBody
): Promise<PostIncidentResponse> {
  const response: AxiosResponse<PostIncidentResponse> = await api.patch(
    EQUIPMENT.GET_INCIDENT,
    body
  );
  return response.data;
}

export type IncidentSimpleBody = {
  posId: number;
  workerId: number;
  appearanceDate: string;
  comment: string;
};

export async function createSimpleIncident(
  body: IncidentSimpleBody
): Promise<PostIncidentResponse> {
  const response: AxiosResponse<PostIncidentResponse> = await api.post(
    `${EQUIPMENT.GET_INCIDENT}/simple`,
    body
  );
  return response.data;
}

export async function getPoses(params: PosParams): Promise<PosResponse[]> {
  const response: AxiosResponse<PosResponse[]> = await api.get(
    EQUIPMENT.GET_POS,
    { params: serializePosFilterQueryParams(params) }
  );

  return response.data;
}

export async function getWorkers(
  orgId: number,
  params?: WorkersParams
): Promise<WorkerResponse[]> {
  const response: AxiosResponse<WorkerResponse[]> = await api.get(
    `user/permission/worker/${orgId}`,
    { params }
  );

  return response.data;
}

export async function getWorkersCount(
  orgId: number
): Promise<{ count: number }> {
  const response: AxiosResponse<{ count: number }> = await api.get(
    `user/permission/worker-count/${orgId}`
  );

  return response.data;
}

export async function getDevices(
  posId: number | undefined
): Promise<DeviceResponse[]> {
  const response: AxiosResponse<DeviceResponse[]> = await api.get(
    EQUIPMENT.GET_POS_DEVICE + `/${posId}`
  );

  return response.data;
}

export async function getEquipmentKnots(
  posId: number | string
): Promise<EquipmentType[]> {
  const response: AxiosResponse<EquipmentType[]> = await api.get(
    EQUIPMENT.GET_EQUIPMENT + `/${posId}`
  );

  return response.data;
}

export async function getIncidentEquipmentKnots(
  id: number
): Promise<IncidentEquipmentKnotResponse[]> {
  const response: AxiosResponse<IncidentEquipmentKnotResponse[]> =
    await api.get(EQUIPMENT.GET_INCIDENT_EQUIPMENT + `/${id}`);

  return response.data;
}

export async function getPrograms(
  params: ProgramParams
): Promise<AllProgramsResponse[]> {
  const response: AxiosResponse<AllProgramsResponse[]> = await api.get(
    EQUIPMENT.GET_PROGRAMS,
    { params }
  );

  return response.data;
}

export async function createTechTask(
  body: TechTaskBody
): Promise<TechTaskResponse> {
  const response: AxiosResponse<TechTaskResponse> = await api.post(
    TECHTASKS.CREATE_TECH_TASK,
    body
  );
  return response.data;
}

export async function updateTechTask(
  body: UpdateTechTaskBody
): Promise<TechTaskResponse> {
  const response: AxiosResponse<TechTaskResponse> = await api.patch(
    TECHTASKS.CREATE_TECH_TASK,
    body
  );
  return response.data;
}

export async function getTechTaskItem(): Promise<TechTaskItemResponse[]> {
  const response: AxiosResponse<TechTaskItemResponse[]> = await api.get(
    TECHTASKS.READ_TECH_TASK_ITEM
  );

  return response.data;
}

export async function getTechTaskShapeItem(
  id: number
): Promise<TechTaskShapeResponse> {
  const response: AxiosResponse<TechTaskShapeResponse> = await api.get(
    TECHTASKS.CREATE_TECH_TASK + `/${id}`
  );

  return response.data;
}

export async function createTechTaskShape(
  id: number,
  body: TechTaskShapeBody,
): Promise<TechTaskResponse> {
  const response: AxiosResponse<TechTaskResponse> = await api.post(
    `${TECHTASKS.CREATE_TECH_TASK}/${id}`,
    body
  );

  return response.data;
}

export async function createTechTaskShapeWithUrls(
  id: number,
  body: TechTaskShapeWithUrlsBody
): Promise<TechTaskResponse> {
  const response: AxiosResponse<TechTaskResponse> = await api.post(
    `${TECHTASKS.CREATE_TECH_TASK}/${id}/with-urls`,
    body
  );

  return response.data;
}

export async function getChemicalReport(
  params: ChemicalParams
): Promise<TechTaskChemistryReportResponse> {
  const response: AxiosResponse<TechTaskChemistryReportResponse> = await api.get(
    TECHTASKS.GET_CHEMICAL_CONSUMPTION,
    { params }
  );

  return response.data;
}

export async function getConsumptionRate(
  posId: number
): Promise<ConsumptionRateResponse[]> {
  const response: AxiosResponse<ConsumptionRateResponse[]> = await api.get(
    TECHTASKS.GET_CONSUMPTION_RATE + `/${posId}`
  );

  return response.data;
}

export async function patchProgramCoefficient(
  id: number,
  body: ConsumptionRateCoeffPatch
): Promise<ConsumptionRateCoeffPatchResponse[]> {
  const response: AxiosResponse<ConsumptionRateCoeffPatchResponse[]> =
    await api.patch(TECHTASKS.GET_CONSUMPTION_RATE + `/${id}`, body);
  return response.data;
}

export async function createTag(body: CreateTags): Promise<CreateTagsResponse> {
  const response: AxiosResponse<CreateTagsResponse> = await api.post(
    TECHTASKS.CREATE_TECH_TASK + '/tag',
    body
  );
  return response.data;
}

export async function getTags(): Promise<CreateTagsResponse[]> {
  const response: AxiosResponse<CreateTagsResponse[]> = await api.get(
    TECHTASKS.CREATE_TECH_TASK + '/tag'
  );

  return response.data;
}

export async function getTechTaskManage(
  params: TechTasksManageParams
): Promise<{ techTaskManageInfo: TechTaskManagerInfo[]; totalCount: number }> {
  const response: AxiosResponse<TechTasksManageResponse> = await api.get(
    TECHTASKS.CREATE_TECH_TASK + '/manage',
    { params }
  );

  return {
    techTaskManageInfo: response.data.techTaskManageInfo.map(transformTechTaskManagerInfo),
    totalCount: response.data.totalCount
  };
}

export async function getTechTaskExecution(
  params: TechTasksExecutionParams
): Promise<{ techTaskReadAll: TechTaskReadAll[]; totalCount: number }> {
  const response: AxiosResponse<TechTasksExecutionResponse> = await api.get(
    TECHTASKS.CREATE_TECH_TASK + '/me',
    { params }
  );

  return {
    techTaskReadAll: response.data.techTaskReadAll.map(transformTechTaskReadAll),
    totalCount: response.data.totalCount
  };
}

export async function getTechTaskReport(
  params: TechTasksReportParams
): Promise<TechTasksExecutionResponse> {
  const response: AxiosResponse<TechTasksExecutionResponse> = await api.get(
    TECHTASKS.CREATE_TECH_TASK + '/report',
    { params }
  );

  return response.data;
}

export async function blockWorker(userId: number): Promise<WorkerBlockResponse> {
  const response: AxiosResponse<WorkerBlockResponse> = await api.patch(
    `user/permission/worker/${userId}/block`
  );
  return response.data;
}

export async function unblockWorker(userId: number): Promise<WorkerBlockResponse> {
  const response: AxiosResponse<WorkerBlockResponse> = await api.patch(
    `user/permission/worker/${userId}/unblock`
  );
  return response.data;
}

export async function deleteTechTask(id: number): Promise<void> {
  const response: AxiosResponse<void> = await api.delete(
    `user/tech-task/${id}`
  );
  return response.data;
}

export type BulkDeleteTechTasksBody = {
  ids: number[];
  posId?: number;
  organizationId: number;
};

export async function bulkDeleteTechTasks(body: BulkDeleteTechTasksBody): Promise<void> {
  const response: AxiosResponse<void> = await api.delete(
    'user/tech-task/bulk/delete',
    { data: body }
  );
  return response.data;
}

export type TechTaskCommentResponse = {
  id: number;
  content: string;
  imageUrl?: string;
  techTaskId: number;
  authorId: number;
  createdAt: Date;
  updatedAt: Date;
  author: {
    id: number;
    firstName: string;
    lastName: string;
  };
};

export type CreateTechTaskCommentBody = {
  content: string;
  imageUrl?: string;
};

export async function getTechTaskComments(techTaskId: number): Promise<TechTaskCommentResponse[]> {
  const response: AxiosResponse<TechTaskCommentResponse[]> = await api.get(
    `user/tech-task/${techTaskId}/comments`
  );
  return response.data;
}

export async function createTechTaskComment(
  techTaskId: number,
  body: CreateTechTaskCommentBody
): Promise<TechTaskCommentResponse> {
  const response: AxiosResponse<TechTaskCommentResponse> = await api.post(
    `user/tech-task/${techTaskId}/comments`,
    body
  );
  return response.data;
}

export enum ConsumablesType {
  SPARE_EQUIPMENT = 'SPARE_EQUIPMENT',
  BRUSH = 'BRUSH',
  TPOWER = 'TPOWER',
  SOAP = 'SOAP',
  WAX = 'WAX',
  PRESOAK = 'PRESOAK',
  TIRE = 'TIRE',
  SALT = 'SALT',
}

export interface TechConsumablesResponse {
  id: number;
  posId: number;
  nomenclatureId: number;
  nomenclatureName: string;
  type: string;
}

export interface TechExpenseConsumablesCreateDto {
  posId: number;
  nomenclatureId: number;
  type?: string;
}

export interface DeleteManyDto {
  ids: number[];
}

export async function getTechConsumables(
  posId: number,
  params?: { page?: number; size?: number; type?: string }
): Promise<TechConsumablesResponse[]> {
  const response: AxiosResponse<TechConsumablesResponse[]> = await api.get(
    `${EQUIPMENT.TECH_EXPENSE}/${posId}`,
    { params }
  );
  return response.data;
}

export async function createTechConsumables(
  data: TechExpenseConsumablesCreateDto
): Promise<TechConsumablesResponse> {
  const response: AxiosResponse<TechConsumablesResponse> = await api.post(
    EQUIPMENT.TECH_EXPENSE,
    data
  );
  return response.data;
}

export async function deleteTechConsumables(
  data: DeleteManyDto
): Promise<{ status: string }> {
  const response: AxiosResponse<{ status: string }> = await api.delete(
    `${EQUIPMENT.TECH_EXPENSE}/many`,
    { data }
  );
  return response.data;
}

export enum TechExpenseReportStatus {
  SAVED = 'SAVED',
  SENT = 'SENT',
  CREATED = 'CREATED',
}

export interface TechExpenseReportCreateDto {
  posId: number;
  startPeriod: Date;
  endPeriod: Date;
}

export interface TechExpenseReportItem {
  id: number;
  techConsumablesId: number;
  techConsumablesName: string;
  techExpenseReportId: number;
  quantityAtStart: number;
  quantityByReport: number;
  quantityOnWarehouse: number;
  calculationQuantityOnWarehouse: number;
  quantityWriteOff?: number;
  quantityAtEnd?: number;
  quantityExpensesOnWarehouse?: number;
  quantityComingOnWarehouse?: number;
}

export interface TechExpenseReport {
  id: number;
  posId: number;
  startPeriod: Date;
  endPeriod: Date;
  carryingDocumentWarehouseAt?: Date;
  status: TechExpenseReportStatus;
  isWriteOffFromWarehouse: boolean;
  createdAt: Date;
  updatedAt: Date;
  createdById: number;
  updatedById: number;
  items: TechExpenseReportItem[];
}

export interface TechExpenseReportItemUpdateDto {
  id: number;
  quantityWriteOff?: number;
  quantityAtEnd?: number;
}

export interface TechExpenseReportRecalculateDto {
  startPeriod?: Date;
  endPeriod?: Date;
  carryingDocumentWarehouseAt?: Date;
  itemUpdates?: TechExpenseReportItemUpdateDto[];
}

export interface TechExpenseActionResponse {
  status: string;
}

export interface TechExpenseReportsFilter {
  startPeriod?: Date;
  endPeriod?: Date;
  posId?: number;
  page?: number;
  size?: number;
}

export async function getTechExpenseReports(
  params: TechExpenseReportsFilter
): Promise<{ reports: TechExpenseReport[]; totalCount: number }> {
  const response: AxiosResponse<TechExpenseReport[]> = await api.get(
    `${EQUIPMENT.EXPENSE_REPORT}/report`,
    { params }
  );
  return {
    reports: response.data,
    totalCount: response.data.length,
  };
}

export async function createTechExpenseReport(
  data: TechExpenseReportCreateDto
): Promise<TechExpenseReport> {
  const response: AxiosResponse<TechExpenseReport> = await api.post(
    `${EQUIPMENT.EXPENSE_REPORT}/report`,
    data
  );
  return response.data;
}

export async function recalculateTechExpenseReport(
  reportId: number,
  data: TechExpenseReportRecalculateDto
): Promise<TechExpenseReport> {
  const response: AxiosResponse<TechExpenseReport> = await api.post(
    `${EQUIPMENT.EXPENSE_REPORT}/report/recalculate/${reportId}`,
    data
  );
  return response.data;
}

export async function sendTechExpenseReport(
  reportId: number,
  data: TechExpenseReportRecalculateDto
): Promise<TechExpenseReport> {
  const response: AxiosResponse<TechExpenseReport> = await api.post(
    `${EQUIPMENT.EXPENSE_REPORT}/report/send/${reportId}`,
    data
  );
  return response.data;
}

export async function sendWarehouseTechExpenseReport(
  reportId: number
): Promise<TechExpenseActionResponse> {
  const response: AxiosResponse<TechExpenseActionResponse> = await api.post(
    `${EQUIPMENT.EXPENSE_REPORT}/report/send-warehouse/${reportId}`
  );
  return response.data;
}

export async function cancelWarehouseTechExpenseReport(
  reportId: number
): Promise<TechExpenseActionResponse> {
  const response: AxiosResponse<TechExpenseActionResponse> = await api.post(
    `${EQUIPMENT.EXPENSE_REPORT}/report/cancel-warehouse/${reportId}`
  );
  return response.data;
}

export async function returnTechExpenseReport(
  reportId: number
): Promise<TechExpenseActionResponse> {
  const response: AxiosResponse<TechExpenseActionResponse> = await api.post(
    `${EQUIPMENT.EXPENSE_REPORT}/report/return/${reportId}`
  );
  return response.data;
}

export async function deleteTechExpenseReport(
  reportId: number
): Promise<TechExpenseActionResponse> {
  const response: AxiosResponse<TechExpenseActionResponse> = await api.delete(
    `${EQUIPMENT.EXPENSE_REPORT}/report/${reportId}`
  );
  return response.data;
}

export async function getTechExpenseReport(
  reportId: number
): Promise<TechExpenseReport> {
  const response: AxiosResponse<TechExpenseReport> = await api.get(
    `${EQUIPMENT.EXPENSE_REPORT}/report/${reportId}`
  );
  return response.data;
}

export interface EngineHoursResponse {
  deviceId: number;
  deviceName: string;
  posName: string;
  pumpVersion: number;
  oilLimit: number | null;
  pumpRunHours: number | null;  
  oilRunHours: number | null;
  oilRunHoursPump: number | null;
  lastOilChangeDate: string | null;
  lastPumpChangeDate: string | null;
}

export enum EExcessType {
  EXCESS = "EXCESS",
  ALL = "ALL"
}

export interface GetEngineHoursParams {
  dateStart: string;
  dateEnd: string;
  placementIds?: number[];
  posIds?: number[];
  excess?: EExcessType;
  organizationId?: number;
}

export async function getEngineHours(
  params: GetEngineHoursParams
): Promise<EngineHoursResponse[]> {
  const response: AxiosResponse<EngineHoursResponse[]> = await api.get(
    `${EQUIPMENT.TECH_PARAMS}/engine-hours`,
    { params }
  );
  return response.data;
}

export interface UpdateTechParamsPayload {
  pumpVersion?: number;
  oilLimit?: number;
  lastOilChangeDate?: string | null;
  lastPumpChangeDate?: string | null;
}

export async function updateDeviceTechParams(
  deviceId: number,
  data: UpdateTechParamsPayload
): Promise<void> {
  await api.patch(
    `${EQUIPMENT.TECH_PARAMS}/${deviceId}`, 
    data
  );
}

export enum DowntimeType {
  COIN = 'COIN',
  PAPER = 'PAPER',
  POS = 'POS',
  DEVICE = 'DEVICE',
}

export interface DowntimeChannel {
  type: DowntimeType;
  idleFrom: string;
  idleTo: string;
  durationHours: number;
  neighborOperCount: number;
}

export interface DowntimeIdlePeriod {
  idleFrom: string;
  idleTo: string;
  durationHours: number;
  neighborOperCount: number;
}

export interface DowntimeDevice {
  deviceId: number;
  deviceName: string;
  deviceStatus: boolean;
  channels: DowntimeChannel[];
  idlePeriods: DowntimeIdlePeriod[];
}

export interface DowntimePos {
  posId: number;
  posName: string;
  devices: DowntimeDevice[];
}

export interface DowntimeResponse {
  pos: DowntimePos[];
  totalCount: number;
}

export interface GetDowntimeParams {
  dateStart: string;
  dateEnd: string;
  placementIds?: number[];
  posIds?: number[];
  downtimeType?: DowntimeType;
  organizationId?: number;
  page?: number;
  size?: number;
}

export async function getDowntime(params: GetDowntimeParams): Promise<DowntimeResponse> {
  const response = await api.get(EQUIPMENT.DOWNTIME, { params });
  return response.data;
}