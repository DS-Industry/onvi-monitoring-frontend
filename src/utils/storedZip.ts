const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let value = i;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[i] = value >>> 0;
  }
  return table;
})();

const crc32 = (data: Uint8Array): number => {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
};

const encoder = new TextEncoder();

const writeUint16 = (view: DataView, offset: number, value: number) => {
  view.setUint16(offset, value, true);
};

const writeUint32 = (view: DataView, offset: number, value: number) => {
  view.setUint32(offset, value, true);
};

export type StoredZipFile = {
  name: string;
  data: Uint8Array;
};

/** Builds an uncompressed ZIP so several report files download as one archive. */
export const createStoredZip = (files: StoredZipFile[]): Uint8Array => {
  const encoded = files.map(file => ({
    nameBytes: encoder.encode(file.name),
    data: file.data,
    crc: crc32(file.data),
  }));

  const localSize = encoded.reduce(
    (sum, file) => sum + 30 + file.nameBytes.length + file.data.length,
    0
  );
  const centralSize = encoded.reduce(
    (sum, file) => sum + 46 + file.nameBytes.length,
    0
  );
  const output = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(output.buffer);
  let offset = 0;
  const centralOffsets: number[] = [];

  for (const file of encoded) {
    centralOffsets.push(offset);
    writeUint32(view, offset, 0x04034b50);
    writeUint16(view, offset + 4, 20);
    writeUint16(view, offset + 6, 0x0800);
    writeUint16(view, offset + 8, 0);
    writeUint16(view, offset + 10, 0);
    writeUint16(view, offset + 12, 0);
    writeUint32(view, offset + 14, file.crc);
    writeUint32(view, offset + 18, file.data.length);
    writeUint32(view, offset + 22, file.data.length);
    writeUint16(view, offset + 26, file.nameBytes.length);
    writeUint16(view, offset + 28, 0);
    output.set(file.nameBytes, offset + 30);
    output.set(file.data, offset + 30 + file.nameBytes.length);
    offset += 30 + file.nameBytes.length + file.data.length;
  }

  const centralStart = offset;
  encoded.forEach((file, index) => {
    writeUint32(view, offset, 0x02014b50);
    writeUint16(view, offset + 4, 20);
    writeUint16(view, offset + 6, 20);
    writeUint16(view, offset + 8, 0x0800);
    writeUint16(view, offset + 10, 0);
    writeUint16(view, offset + 12, 0);
    writeUint16(view, offset + 14, 0);
    writeUint32(view, offset + 16, file.crc);
    writeUint32(view, offset + 20, file.data.length);
    writeUint32(view, offset + 24, file.data.length);
    writeUint16(view, offset + 28, file.nameBytes.length);
    writeUint16(view, offset + 30, 0);
    writeUint16(view, offset + 32, 0);
    writeUint16(view, offset + 34, 0);
    writeUint16(view, offset + 36, 0);
    writeUint32(view, offset + 38, 0);
    writeUint32(view, offset + 42, centralOffsets[index]);
    output.set(file.nameBytes, offset + 46);
    offset += 46 + file.nameBytes.length;
  });

  writeUint32(view, offset, 0x06054b50);
  writeUint16(view, offset + 4, 0);
  writeUint16(view, offset + 6, 0);
  writeUint16(view, offset + 8, encoded.length);
  writeUint16(view, offset + 10, encoded.length);
  writeUint32(view, offset + 12, offset - centralStart);
  writeUint32(view, offset + 16, centralStart);
  writeUint16(view, offset + 20, 0);

  return output;
};
