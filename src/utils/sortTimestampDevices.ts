const DEVICE_TYPE_PREFIXES: { rank: number; prefixes: string[] }[] = [
  { rank: 0, prefixes: ['пост', 'моечный пост'] },
  { rank: 1, prefixes: ['портал'] },
  { rank: 2, prefixes: ['пылесос'] },
  { rank: 3, prefixes: ['сушилка'] },
  { rank: 4, prefixes: ['вендинг'] },
  { rank: 5, prefixes: ['мфу'] },
  { rank: 6, prefixes: ['терминал'] },
  { rank: 7, prefixes: ['сухой туман'] },
];

const UNKNOWN_TYPE_RANK = DEVICE_TYPE_PREFIXES.length;

const normalizeDeviceName = (name: string): string =>
  name.trim().toLowerCase().replace(/ё/g, 'е');

const getDeviceTypeRank = (name: string): number => {
  const normalized = normalizeDeviceName(name);
  const matched = DEVICE_TYPE_PREFIXES.find(type =>
    type.prefixes.some(prefix => {
      if (normalized === prefix) return true;
      return (
        normalized.startsWith(`${prefix} `) ||
        normalized.startsWith(`${prefix}№`) ||
        normalized.startsWith(`${prefix}#`)
      );
    })
  );
  return matched?.rank ?? UNKNOWN_TYPE_RANK;
};

const getDeviceNumbers = (name: string): number[] => {
  const matches = name.match(/\d+/g);
  return matches ? matches.map(Number) : [];
};

const compareDeviceNumbers = (leftName: string, rightName: string): number => {
  const leftNumbers = getDeviceNumbers(leftName);
  const rightNumbers = getDeviceNumbers(rightName);
  const length = Math.max(leftNumbers.length, rightNumbers.length);

  for (let index = 0; index < length; index += 1) {
    const left = leftNumbers[index] ?? Number.NEGATIVE_INFINITY;
    const right = rightNumbers[index] ?? Number.NEGATIVE_INFINITY;
    if (left !== right) return left - right;
  }

  return 0;
};

export const compareTimestampDevices = (
  leftName: string,
  rightName: string
): number => {
  const rankDiff = getDeviceTypeRank(leftName) - getDeviceTypeRank(rightName);
  if (rankDiff !== 0) return rankDiff;

  const numberDiff = compareDeviceNumbers(leftName, rightName);
  if (numberDiff !== 0) return numberDiff;

  return normalizeDeviceName(leftName).localeCompare(
    normalizeDeviceName(rightName),
    'ru'
  );
};

export const sortTimestampDevices = <T extends { deviceName: string }>(
  devices: T[]
): T[] =>
  [...devices].sort((left, right) =>
    compareTimestampDevices(left.deviceName, right.deviceName)
  );
