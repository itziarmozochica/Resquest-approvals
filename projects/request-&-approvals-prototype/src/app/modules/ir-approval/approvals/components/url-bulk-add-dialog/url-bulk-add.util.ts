const URL_PATTERN = /https?:\/\/[^\s"'<>,;]+/gi;

/** Every http(s) URL in a block of text (one per line, or separated by spaces, commas or semicolons), in order. */
export function extractUrls(text: string): string[] {
  const found = (text.match(URL_PATTERN) ?? []).map(url => url.replace(/[).\]]+$/, ''));
  return found.filter(url => {
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  });
}

/**
 * URLs of a CSV/TXT or an Excel (.xlsx) file, from any column. An .xlsx is a zip: its text cells live in
 * xl/sharedStrings.xml and inline cells in the sheets, so both are inflated (browser DecompressionStream) and scanned.
 * DESIGN SHORTCUT, NOT PART OF THE TASK: the real feature would parse the file with a proper library or on the backend.
 */
export async function readUrlsFromSpreadsheet(file: File): Promise<string[]> {
  if (!/\.xlsx$/i.test(file.name)) {
    return dedupe(extractUrls(await file.text()));
  }
  const entries = await readZipTextEntries(await file.arrayBuffer(), name => name === 'xl/sharedStrings.xml' || /^xl\/worksheets\/.+\.xml$/.test(name));
  const xml = entries.join('\n').replace(/&amp;/g, '&');
  return dedupe(extractUrls(xml));
}

function dedupe(urls: string[]): string[] {
  return [...new Set(urls)];
}

/** Minimal zip reader: returns the text of the entries whose name matches (stored or deflated). */
async function readZipTextEntries(buffer: ArrayBuffer, wanted: (name: string) => boolean): Promise<string[]> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder();
  const texts: string[] = [];
  let offset = 0;
  while (offset + 30 <= bytes.length && view.getUint32(offset, true) === 0x04034b50) {
    const method = view.getUint16(offset + 8, true);
    const flags = view.getUint16(offset + 6, true);
    let compressedSize = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const name = decoder.decode(bytes.subarray(offset + 30, offset + 30 + nameLength));
    const dataStart = offset + 30 + nameLength + extraLength;
    if (flags & 0x08 && compressedSize === 0) {
      // Sizes are in a data descriptor after the data: find the next header instead.
      const next = findNextHeader(bytes, dataStart);
      compressedSize = next - dataStart;
    }
    const data = bytes.subarray(dataStart, dataStart + compressedSize);
    if (wanted(name)) {
      texts.push(method === 0 ? decoder.decode(data) : await inflateRaw(data));
    }
    offset = dataStart + compressedSize;
    if (flags & 0x08) {
      offset = findNextHeader(bytes, offset);
    }
  }
  return texts;
}

function findNextHeader(bytes: Uint8Array, from: number): number {
  for (let i = from; i + 4 <= bytes.length; i++) {
    if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && (bytes[i + 2] === 0x03 || bytes[i + 2] === 0x01) && (bytes[i + 3] === 0x04 || bytes[i + 3] === 0x02)) {
      return i;
    }
  }
  return bytes.length;
}

async function inflateRaw(data: Uint8Array): Promise<string> {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(stream).text();
}
