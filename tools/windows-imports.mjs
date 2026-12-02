import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { filesBelow } from './runtime-common.mjs';

// Read PE regular and delay import tables; never LoadLibrary/execute a payload.
export function peImports(bytes) {
  const fail = () => {
    throw new Error('INVALID_WINDOWS_PE');
  };
  const range = (at, size) => {
    if (!Number.isSafeInteger(at) || at < 0 || at + size > bytes.length) fail();
    return at;
  };
  const u16 = (at) => bytes.readUInt16LE(range(at, 2));
  const u32 = (at) => bytes.readUInt32LE(range(at, 4));
  if (bytes.length < 2 || u16(0) !== 0x5a4d) return [];
  const pe = u32(60);
  if (u32(pe) !== 0x4550) fail();
  const count = u16(pe + 6),
    optionalSize = u16(pe + 20),
    optional = pe + 24;
  range(optional, optionalSize);
  const magic = u16(optional);
  if (![0x10b, 0x20b].includes(magic)) fail();
  const data = optional + (magic === 0x20b ? 112 : 96);
  const directories = u32(data - 4),
    sections = [];
  if (directories > 16 || data + directories * 8 > optional + optionalSize)
    fail();
  for (let i = 0; i < count; i++) {
    const s = optional + optionalSize + i * 40;
    range(s, 40);
    sections.push({ va: u32(s + 12), size: u32(s + 16), raw: u32(s + 20) });
  }
  const offset = (rva) => {
    const section = sections.find((s) => rva >= s.va && rva < s.va + s.size);
    if (!section) fail();
    return range(section.raw + rva - section.va, 1);
  };
  const names = new Set();
  const name = (rva) => {
    const at = offset(rva),
      end = bytes.indexOf(0, at);
    if (end < at || end - at > 256) fail();
    const value = bytes.subarray(at, end).toString('ascii').toLowerCase();
    if (!/^[a-z0-9_.-]+\.dll$/.test(value)) fail();
    names.add(value);
  };
  for (const [index, size, field] of [
    [1, 20, 12],
    [13, 32, 4],
  ]) {
    if (directories <= index) continue;
    const rva = u32(data + index * 8),
      length = u32(data + index * 8 + 4);
    if (!rva && !length) continue;
    if (!rva || length < size) fail();
    let terminated = false;
    for (let i = 0; i < Math.min(4096, Math.floor(length / size)); i++) {
      const at = offset(rva + i * size);
      range(at, size);
      if (bytes.subarray(at, at + size).every((x) => x === 0)) {
        terminated = true;
        break;
      }
      let address = u32(at + field);
      if (index === 13 && !(u32(at) & 1)) {
        const imageBase =
          magic === 0x20b
            ? Number(bytes.readBigUInt64LE(range(optional + 24, 8)))
            : u32(optional + 28);
        address -= imageBase;
      }
      name(address);
    }
    if (!terminated) fail();
  }
  return [...names].sort();
}
const inbox = new Set([
  'kernel32.dll',
  'ntdll.dll',
  'user32.dll',
  'gdi32.dll',
  'advapi32.dll',
  'crypt32.dll',
  'bcrypt.dll',
  'bcryptprimitives.dll',
  'ws2_32.dll',
  'mswsock.dll',
  'iphlpapi.dll',
  'userenv.dll',
  'shell32.dll',
  'ole32.dll',
  'oleaut32.dll',
  'winmm.dll',
  'dbghelp.dll',
  'secur32.dll',
  'version.dll',
  'shlwapi.dll',
  'comdlg32.dll',
  'comctl32.dll',
  'dwmapi.dll',
  'wintrust.dll',
  'ucrtbase.dll',
  'powrprof.dll',
  'dnsapi.dll',
  'wtsapi32.dll',
  'netapi32.dll',
  'gdiplus.dll',
]);
export async function auditWindowsImports(root) {
  const rows = [];
  for (const file of filesBelow(root).filter((p) =>
    /\.(?:exe|dll|node)$/i.test(p),
  )) {
    const bytes = await readFile(join(root, file));
    if (bytes.length < 2 || bytes.readUInt16LE(0) !== 0x5a4d) continue;
    const imports = peImports(bytes);
    for (const dll of imports)
      if (!inbox.has(dll) && !/^(?:api|ext)-ms-win-[a-z0-9-]+\.dll$/.test(dll))
        throw new Error('WINDOWS_EXTERNAL_DLL_REQUIRED:' + dll);
    rows.push({ file, imports });
  }
  return rows;
}
