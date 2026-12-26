export interface SrtCue {
  startSec: number;
  endSec: number;
  text: string;
}

const STAMP =
  /^(\d{1,3}):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d{1,3}):(\d{2}):(\d{2})[,.](\d{1,3})/;

/** Cues exported together still match by order when at most one timestamp drifted. */
const ORDER_DRIFT_SEC = 0.75;

function pad(value: number, width: number) {
  return String(value).padStart(width, "0");
}

function formatStamp(sec: number) {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return `${pad(h, 2)}:${pad(m, 2)}:${pad(s, 2)},${pad(ms % 1000, 3)}`;
}

function stampToSec(hours: string, minutes: string, seconds: string, fraction: string) {
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds) + Number(fraction.padEnd(3, "0")) / 1000;
}

export function toSrt(cues: SrtCue[]) {
  return (
    cues
      .map(
        (cue, index) =>
          `${index + 1}\n${formatStamp(cue.startSec)} --> ${formatStamp(cue.endSec)}\n${cue.text.trim()}`,
      )
      .join("\n\n") + (cues.length ? "\n" : "")
  );
}

export function parseSrt(source: string): SrtCue[] {
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!text) return [];
  const cues: SrtCue[] = [];
  for (const block of text.split(/\n{2,}/)) {
    const rows = block
      .split("\n")
      .map((row) => row.trim())
      .filter((row) => row !== "");
    const stampAt = rows.findIndex((row) => STAMP.test(row));
    if (stampAt < 0) continue;
    const match = STAMP.exec(rows[stampAt]);
    if (!match) continue;
    const startSec = stampToSec(match[1], match[2], match[3], match[4]);
    const endSec = stampToSec(match[5], match[6], match[7], match[8]);
    const body = rows
      .slice(stampAt + 1)
      .join(" ")
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!body || endSec <= startSec) continue;
    cues.push({ startSec, endSec, text: body });
  }
  return cues;
}

/** Translation for each line, or null when that line has no matching cue. */
export function assignTranslations(lineStarts: number[], cues: SrtCue[]): Array<string | null> {
  const result: Array<string | null> = lineStarts.map(() => null);
  if (!cues.length || !lineStarts.length) return result;
  const ordered =
    cues.length === lineStarts.length &&
    cues.filter((cue, index) => Math.abs(cue.startSec - lineStarts[index]) > ORDER_DRIFT_SEC).length <= 1;
  if (ordered) {
    cues.forEach((cue, index) => {
      result[index] = cue.text;
    });
    return result;
  }
  const used = new Set<number>();
  for (const cue of cues) {
    let best = -1;
    let bestGap = ORDER_DRIFT_SEC;
    lineStarts.forEach((start, index) => {
      if (used.has(index)) return;
      const gap = Math.abs(start - cue.startSec);
      if (gap <= bestGap) {
        best = index;
        bestGap = gap;
      }
    });
    if (best >= 0) {
      used.add(best);
      result[best] = cue.text;
    }
  }
  return result;
}

export function srtFileName(title: string) {
  const base = title
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `${base || "phu-de"}.srt`;
}
