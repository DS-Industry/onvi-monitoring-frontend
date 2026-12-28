/** Car wash page URL to go back to from a full table. */
export const RETURN_TO_PARAM = 'returnTo';

const STATION_PATH = '/station/enrollments/';

/** Only car wash pages are accepted, so the param cannot redirect elsewhere. */
export const getReturnTo = (searchParams: URLSearchParams): string => {
  const returnTo = searchParams.get(RETURN_TO_PARAM);
  return returnTo?.startsWith(STATION_PATH) ? returnTo : '/';
};
