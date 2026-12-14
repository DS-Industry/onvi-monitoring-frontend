import { AxiosResponse } from 'axios';
import api from '@/config/axiosConfig';

enum LOGIN {
  CREATE_LOGIN = 'user/auth/login',
  CREATE_REGISTER = 'user/auth/register',
  REGISTER_ACTIVATION = 'user/auth/activation',
  PASSWORD_CONFIRM = 'user/auth/password/confirm',
  PASSWORD_VALID = 'user/auth/password/valid/confirm',
  PASSWORD_RESET = 'user/auth/password/reset',
  WORKER = 'user/auth/worker',
  ORGANIZATION = 'user/organization/pre-create',
  LOGOUT = 'user/auth/logout',
}

enum USER {
  USER_AVATAR = 'user/avatar',
  USER_UPDATE = 'user',
  USER_UPDATE_PASSWORD = 'user/password',
}

type LoginBody = {
  email: string;
  password: string;
};

type LoginResponse = {
  admin: {
    props: {
      id: number;
      userRoleId: number;
      name: string;
      surname: string;
      middlename?: string;
      birthday?: Date;
      phone?: string;
      email: string;
      password: string;
      gender: string;
      position?: string; // deprecated ONVIONE-256
      status: string;
      avatar?: string;
      country: string;
      countryCode: number;
      timezone: number;
      refreshTokenId: string;
      receiveNotifications: number;
      createdAt: Date;
      updatedAt: Date;
    };
  };
  tokens: {
    accessToken: string;
    accessTokenExp: Date;
    refreshToken: string;
    refreshTokenExp: Date;
  };
  permissionInfo: {
    organizations: { id: number; name: string }[];
    permissions: Array<{ subject: string; action: string }>;
    subscriptionPermissions?: Array<{
      organizationId: number;
      featureCodes: string[];
    }>;
    role: string;
  };
};

export type RegisterBody = {
  name: string;
  surname: string;
  middlename?: string;
  birthday: Date;
  phone: string;
  email: string;
  password: string;
};

type RegisterResponse = {
  statusMail: {
    message: string;
    to: string;
  };
};

type RegisterActivation = {
  email: string;
  confirmString: string;
};

type RegisterActivationResponse = {
  admin: {
    props: {
      id: number;
      userRoleId: number;
      name: string;
      surname: string;
      middlename?: string;
      birthday?: Date;
      phone?: string;
      email: string;
      password: string;
      gender: string;
      position?: string; // deprecated ONVIONE-256
      status: string;
      avatar?: string;
      country: string;
      countryCode: number;
      timezone: number;
      refreshTokenId: string;
      receiveNotifications: number;
      createdAt: Date;
      updatedAt: Date;
    };
  };
  tokens: {
    accessToken: string;
    accessTokenExp: Date;
    refreshToken: string;
    refreshTokenExp: Date;
  };
  permissionInfo: {
    permissions: Array<{ subject: string; action: string }>;
    role: string;
  };
};

type ForgotPasswordBody = {
  email: string;
};

type ResetBody = {
  email: string;
  confirmString: string;
  newPassword: string;
};

type ResetResponse = {
  status: 'password change';
  correctUser: {
    props: {
      id: number;
      userRoleId: number;
      name: string;
      surname: string;
      middlename?: string;
      birthday?: Date;
      phone?: string;
      email: string;
      password: string;
      gender: string;
      position?: string; // deprecated ONVIONE-256
      status: string;
      avatar?: string;
      country: string;
      countryCode: number;
      timezone: number;
      refreshTokenId: string;
      receiveNotifications: number;
      createdAt: Date;
      updatedAt: Date;
    };
  };
};

type UpdateUserBody = {
  name?: string;
  surname?: string;
  middlename?: string;
  phone?: string;
  email?: string;
  receiveNotifications?: number;
  fcmToken?: string;
};

type UpdateUserResponse = {
  props: {
    id: number;
    userRoleId: number;
    name: string;
    surname: string;
    middlename?: string;
    birthday?: Date;
    phone?: string;
    email: string;
    password: string;
    gender: string;
    position?: string; // deprecated ONVIONE-256
    status: string;
    avatar?: string;
    country: string;
    countryCode: number;
    timezone: number;
    refreshTokenId: string;
    receiveNotifications: number;
    fcmToken?: string;
    createdAt: Date;
    updatedAt: Date;
  };
};

type UpdatePasswordBody = {
  oldPassword: string;
  newPassword: string;
};

type ValidResponse = {
  status: 'SUCCESS';
};

type WorkerRequest = {
  password: string;
};

type WorkerResponse = {
  user: {
    props: {
      id: number;
      userRoleId: number;
      name: string;
      surname: string;
      middlename?: string;
      birthday?: Date;
      phone?: string;
      email: string;
      password: string;
      gender: string;
      position?: string; // deprecated ONVIONE-256
      status: string;
      avatar?: string;
      country: string;
      countryCode: number;
      timezone: number;
      refreshTokenId: string;
      receiveNotifications: number;
      createdAt: Date;
      updatedAt: Date;
    };
  };
  tokens: {
    accessToken: string;
    accessTokenExp: Date;
    refreshToken: string;
    refreshTokenExp: Date;
  };
};

type OrganizationCreateRquest = {
  fullName: string;
  shortName: string;
  organizationType: string;
  addressRegistration: string;
  additionalAddress: string;
  phone: string;
  email: string;
  inn: string;
  kpp: string;
  ogrn: string;
  bank: string;
  bik: string;
  settlementAccount: string;
  correspondentAccount: string;
  addressBank: string;
  rateVat: string;
  okpo: string;
};

type OrganizationCreateResponse = {
  id: number;
  name: string;
  slug: string;
  address: string;
  organizationStatus: string;
  organizationType: string;
  organizationDocumentId?: number;
  createdAt: Date;
  updatedAt: Date;
  ownerId: number;
};

export async function loginPlatformUser(
  body: LoginBody
): Promise<LoginResponse> {
  const response: AxiosResponse<LoginResponse> = await api.post(
    LOGIN.CREATE_LOGIN,
    body
  );
  return response.data;
}

export async function registerPlatformUser(
  body: RegisterBody
): Promise<RegisterResponse> {
  const response: AxiosResponse<RegisterResponse> = await api.post(
    LOGIN.CREATE_REGISTER,
    body
  );
  return response.data;
}

export async function registerActivationUser(
  body: RegisterActivation
): Promise<RegisterActivationResponse> {
  const response: AxiosResponse<RegisterActivationResponse> = await api.post(
    LOGIN.REGISTER_ACTIVATION,
    body
  );
  return response.data;
}

export async function forgotPasswordUser(
  body: ForgotPasswordBody
): Promise<RegisterResponse> {
  const response: AxiosResponse<RegisterResponse> = await api.post(
    LOGIN.PASSWORD_CONFIRM,
    body
  );
  return response.data;
}

export async function passwordValidUser(
  body: RegisterActivation
): Promise<unknown> {
  const response: AxiosResponse<unknown> = await api.post(
    LOGIN.PASSWORD_VALID,
    body
  );
  return response.data;
}

export async function passwordResetUser(
  body: ResetBody
): Promise<ResetResponse> {
  const response: AxiosResponse<ResetResponse> = await api.post(
    LOGIN.PASSWORD_RESET,
    body
  );
  return response.data;
}

// export async function uploadUserAvatar(body: any): Promise<any> {
// //     const response: AxiosResponse<any> = await api.post(USER.USER_AVATAR, body);
// //     return response.data;
// }

export type CurrentUserResponse = {
  props?: LoginResponse['admin']['props'];
  permissionInfo?: LoginResponse['permissionInfo'];
};

/** Current platform user + fresh permissionInfo (same payload as after login). */
export async function getCurrentUser(): Promise<CurrentUserResponse> {
  const response: AxiosResponse<CurrentUserResponse> = await api.get(
    USER.USER_UPDATE
  );
  return response.data;
}

export async function updateUserProfile(
  body: UpdateUserBody,
  file?: File | null
): Promise<UpdateUserResponse> {
  const formData = new FormData();

  for (const key in body) {
    const value = body[key as keyof UpdateUserBody];
    if (value !== undefined) {
      // Convert value to a string if it's a number
      formData.append(key, value.toString());
    }
  }

  if (file) {
    formData.append('file', file);
  }

  const response: AxiosResponse<UpdateUserResponse> = await api.patch(
    USER.USER_UPDATE,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );
  return response.data;
}

export async function updateUserPassword(
  body: UpdatePasswordBody
): Promise<UpdateUserResponse> {
  const response: AxiosResponse<UpdateUserResponse> = await api.patch(
    USER.USER_UPDATE_PASSWORD,
    body
  );
  return response.data;
}

export async function createUserRole(
  body: WorkerRequest,
  confirm: string
): Promise<WorkerResponse> {
  const response: AxiosResponse<WorkerResponse> = await api.post(
    LOGIN.WORKER + `/${confirm}`,
    body
  );
  return response.data;
}

export async function getWorkerStatus(confirm: string): Promise<ValidResponse> {
  const response: AxiosResponse<ValidResponse> = await api.get(
    LOGIN.WORKER + `/valid/${confirm}`
  );
  return response.data;
}

export async function precreateOrganization(
  body: OrganizationCreateRquest
): Promise<OrganizationCreateResponse> {
  const response: AxiosResponse<OrganizationCreateResponse> = await api.post(
    LOGIN.ORGANIZATION,
    body
  );
  return response.data;
}

export async function logoutPlatformUser(): Promise<void> {
  await api.post(LOGIN.LOGOUT);
}
