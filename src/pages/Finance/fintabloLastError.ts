const ERROR_KEYS: Record<string, string> = {
  missing_moneybag_id: 'fintablo.errorMissingMoneybag',
  missing_direction_id: 'fintablo.errorMissingDirection',
  missing_category_id: 'fintablo.errorMissingCategory',
  missing_category_group: 'fintablo.errorMissingCategoryGroup',
  missing_token: 'fintablo.errorMissingToken',
  token_decrypt_failed: 'fintablo.errorTokenDecrypt',
  missing_pos: 'fintablo.errorMissingPos',
  enqueue_failed: 'fintablo.errorEnqueueFailed',
  fintablo_unavailable: 'fintablo.errorUnavailable',
};

const HTTP_ERROR = /^fintablo_http_(\d+)$/;
const MACHINE_CODE = /^[a-z0-9_]+$/;

export type FintabloLastErrorView =
  | { kind: 'key'; key: string; status?: string }
  | { kind: 'text'; text: string };

export function resolveFintabloLastError(raw: string): FintabloLastErrorView {
  const value = raw.trim();
  const knownKey = ERROR_KEYS[value];
  if (knownKey) {
    return { kind: 'key', key: knownKey };
  }

  const httpMatch = HTTP_ERROR.exec(value);
  if (httpMatch) {
    return resolveHttpError(Number(httpMatch[1]));
  }

  if (MACHINE_CODE.test(value)) {
    return { kind: 'key', key: 'fintablo.errorUnknown' };
  }

  return { kind: 'text', text: value };
}

function resolveHttpError(status: number): FintabloLastErrorView {
  if (status === 0) {
    return { kind: 'key', key: 'fintablo.errorHttp0' };
  }
  if (status === 400) {
    return { kind: 'key', key: 'fintablo.errorHttp400' };
  }
  if (status === 401) {
    return { kind: 'key', key: 'fintablo.errorHttp401' };
  }
  if (status === 403) {
    return { kind: 'key', key: 'fintablo.errorHttp403' };
  }
  if (status === 404) {
    return { kind: 'key', key: 'fintablo.errorHttp404' };
  }
  if (status === 429) {
    return { kind: 'key', key: 'fintablo.errorHttp429' };
  }
  if (status >= 500 && status <= 599) {
    return { kind: 'key', key: 'fintablo.errorHttp5xx' };
  }
  return {
    kind: 'key',
    key: 'fintablo.errorHttpOther',
    status: String(status),
  };
}
