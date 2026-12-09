export type OrganizationNameIssue =
  | 'empty'
  | 'prefix'
  | 'ooo_quotes'
  | 'ip_fio';

/** ООО «anything except nested guillemets» */
const OOO_NAME_RE = /^ООО «[^«»]*»$/;

/** One FIO part: capital Cyrillic + lowercase (hyphenated Title Case allowed). */
const IP_NAME_PART = '[А-ЯЁ][а-яё]+(?:-[А-ЯЁ][а-яё]+)*';

/** ИП Surname Name Patronymic — exactly three Title Case words. */
const IP_NAME_RE = new RegExp(
  `^ИП ${IP_NAME_PART} ${IP_NAME_PART} ${IP_NAME_PART}$`
);

/**
 * Legal entity / IE display name rules for ONVI Business.
 * No status suffixes — use organizationStatus instead.
 */
export function getOrganizationNameIssue(
  value: string | null | undefined
): OrganizationNameIssue | null {
  const name = (value ?? '').trim();
  if (!name) {
    return 'empty';
  }

  if (name.startsWith('ООО')) {
    return OOO_NAME_RE.test(name) ? null : 'ooo_quotes';
  }

  if (name.startsWith('ИП')) {
    return IP_NAME_RE.test(name) ? null : 'ip_fio';
  }

  return 'prefix';
}

export function isValidOrganizationName(
  value: string | null | undefined
): boolean {
  return getOrganizationNameIssue(value) === null;
}
