import { emptyLayout, readLayout, type Layout } from "./layout";
const filename = ".peep-studio-browser.json";
const encode = new TextEncoder();
const nameBytes = encode.encode(filename);
// Original colour artwork is editor-only and travels in this sidecar.
const limit = 48 * 1024 * 1024;
const getView = (bytes: Uint8Array) =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
function join(parts: Uint8Array[]) {
  const bytes = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    bytes.set(part, at);
    at += part.length;
  }
  return bytes;
}
function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function directory(bytes: Uint8Array) {
  if (bytes.length > 64 * 1024 * 1024)
    throw Error("Project archive exceeds 64 MiB.");
  const v = getView(bytes);
  let end = -1;
  for (
    let at = bytes.length - 22;
    at >= Math.max(0, bytes.length - 65557);
    at--
  )
    if (
      v.getUint32(at, true) === 0x06054b50 &&
      at + 22 + v.getUint16(at + 20, true) === bytes.length
    ) {
      end = at;
      break;
    }
  if (end < 0) throw Error("Invalid project ZIP.");
  const count = v.getUint16(end + 10, true),
    start = v.getUint32(end + 16, true),
    size = v.getUint32(end + 12, true);
  if (
    v.getUint32(end + 4, true) !== 0 ||
    v.getUint16(end + 8, true) !== count ||
    count > 10000 ||
    start + size !== end
  )
    throw Error("Unsupported project ZIP directory.");
  const entries: { bytes: Uint8Array; owned: boolean; offset: number }[] = [];
  let at = start,
    ownedCount = 0;
  for (let i = 0; i < count; i++) {
    if (at + 46 > end || v.getUint32(at, true) !== 0x02014b50)
      throw Error("Invalid project ZIP entry.");
    const n = v.getUint16(at + 28, true),
      length = 46 + n + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    if (at + length > end) throw Error("Truncated project ZIP directory.");
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + n));
    const owned = name.toLowerCase() === filename;
    if (owned && (name !== filename || ++ownedCount > 1))
      throw Error("Duplicate Studio layout file.");
    entries.push({ bytes: bytes.subarray(at, at + length), owned, offset: at });
    at += length;
  }
  if (at !== end) throw Error("Invalid project ZIP directory length.");
  return { entries, start, end };
}
function finish(prefix: Uint8Array, entries: Uint8Array[], oldEnd: Uint8Array) {
  const central = join(entries),
    end = oldEnd.slice(),
    v = getView(end);
  v.setUint16(8, entries.length, true);
  v.setUint16(10, entries.length, true);
  v.setUint32(12, central.length, true);
  v.setUint32(16, prefix.length, true);
  const result = join([prefix, central, end]);
  if (result.length > 64 * 1024 * 1024)
    throw Error("Project archive exceeds 64 MiB with Studio layout.");
  return result;
}
// Add only an editor sidecar. Existing source entries and compressed payloads
// are retained byte-for-byte; no gameplay JSON is decoded or rewritten.
export function saveArchive(archive: Uint8Array, layout: Layout): Uint8Array {
  const dir = directory(archive),
    data = encode.encode(JSON.stringify(readLayout(layout)));
  if (data.length > limit) throw Error("Studio artwork and layout exceed 48 MiB.");
  const local = new Uint8Array(30 + nameBytes.length),
    lv = getView(local),
    crc = crc32(data);
  lv.setUint16(12, 33, true); // 1980-01-01: a valid, deterministic ZIP date.
  lv.setUint32(0, 0x04034b50, true);
  lv.setUint16(4, 20, true);
  lv.setUint16(6, 0x800, true);
  lv.setUint32(14, crc, true);
  lv.setUint32(18, data.length, true);
  lv.setUint32(22, data.length, true);
  lv.setUint16(26, nameBytes.length, true);
  local.set(nameBytes, 30);
  const central = new Uint8Array(46 + nameBytes.length),
    cv = getView(central);
  cv.setUint16(14, 33, true);
  cv.setUint32(0, 0x02014b50, true);
  cv.setUint16(4, 20, true);
  cv.setUint16(6, 20, true);
  cv.setUint16(8, 0x800, true);
  cv.setUint32(16, crc, true);
  cv.setUint32(20, data.length, true);
  cv.setUint32(24, data.length, true);
  cv.setUint16(28, nameBytes.length, true);
  cv.setUint32(42, dir.start, true);
  central.set(nameBytes, 46);
  return finish(
    join([archive.subarray(0, dir.start), local, data]),
    [...dir.entries.filter((e) => !e.owned).map((e) => e.bytes), central],
    archive.subarray(dir.end),
  );
}
export async function openArchive(
  archive: Uint8Array,
): Promise<{ archive: Uint8Array; layout: Layout }> {
  const dir = directory(archive),
    entry = dir.entries.find((e) => e.owned);
  if (!entry) return { archive, layout: emptyLayout() };
  const v = getView(archive),
    at = entry.offset,
    local = v.getUint32(at + 42, true),
    method = v.getUint16(at + 10, true),
    packed = v.getUint32(at + 20, true),
    size = v.getUint32(at + 24, true);
  if (
    size > limit ||
    packed > limit ||
    v.getUint16(at + 8, true) & 1 ||
    local + 30 > dir.start ||
    v.getUint32(local, true) !== 0x04034b50
  )
    throw Error("Invalid Studio layout entry.");
  const start =
    local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
  if (start + packed > dir.start) throw Error("Truncated Studio layout entry.");
  let data = archive.slice(start, start + packed);
  if (method === 8) {
    const reader = new Blob([data])
      .stream()
      .pipeThrough(new DecompressionStream("deflate-raw"))
      .getReader();
    const parts: Uint8Array[] = [];
    let total = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > limit) throw Error("Studio artwork and layout exceed 48 MiB.");
        parts.push(value);
      }
      data = join(parts);
    } finally {
      await reader.cancel();
    }
  } else if (method !== 0)
    throw Error("Unsupported Studio layout compression.");
  if (data.length !== size || crc32(data) !== v.getUint32(at + 16, true))
    throw Error("Damaged Studio layout file.");
  const layout = readLayout(
    JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(data)),
  );
  return {
    archive: finish(
      archive.subarray(0, dir.start),
      dir.entries.filter((e) => !e.owned).map((e) => e.bytes),
      archive.subarray(dir.end),
    ),
    layout,
  };
}

/** Preview-only archive projection. Never used by the authored Save path. */
export function replaceArchiveFiles(archive:Uint8Array,files:Record<string,unknown>):Uint8Array {
 const dir=directory(archive),parts=[archive.subarray(0,dir.start)],entries=dir.entries.filter(e=>{
  const v=getView(e.bytes),name=new TextDecoder().decode(e.bytes.subarray(46,46+v.getUint16(28,true)));
  return !Object.hasOwn(files,name);
 }).map(e=>e.bytes);
 let offset=dir.start;
 for(const [name,value] of Object.entries(files)){
  const filename=encode.encode(name),data=encode.encode(JSON.stringify(value)),crc=crc32(data);
  const local=new Uint8Array(30+filename.length),lv=getView(local);
  lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x800,true);lv.setUint16(12,33,true);
  lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,filename.length,true);local.set(filename,30);
  const central=new Uint8Array(46+filename.length),cv=getView(central);
  cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint16(14,33,true);
  cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,filename.length,true);cv.setUint32(42,offset,true);central.set(filename,46);
  parts.push(local,data);entries.push(central);offset+=local.length+data.length;
 }
 return finish(join(parts),entries,archive.subarray(dir.end));
}
