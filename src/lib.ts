import { ApiError } from "./api";

export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type Difficulty = "easy" | "medium" | "hard";
export type LearningMethod = "dictation" | "shadowing";
export type Accent = "us" | "uk" | "au";

export const LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const DIFFICULTIES: { value: Difficulty; label: string }[] = [
  { value: "easy", label: "Dễ" },
  { value: "medium", label: "Vừa" },
  { value: "hard", label: "Khó" },
];
export const METHODS: { value: LearningMethod; label: string }[] = [
  { value: "dictation", label: "Nghe chép" },
  { value: "shadowing", label: "Nói đuổi" },
];
export const ACCENTS: { value: Accent; label: string }[] = [
  { value: "us", label: "Mỹ" },
  { value: "uk", label: "Anh" },
  { value: "au", label: "Úc" },
];

export const LEARNER = import.meta.env.VITE_LEARNER_URL || "http://localhost:3000";

export function messageOf(error: unknown) {
  return error instanceof ApiError ? error.message : "Không thực hiện được. Hãy thử lại.";
}

export function clockToSec(value: string): number | null {
  const text = value.trim();
  if (/^\d+(\.\d+)?$/.test(text)) return Number(text);
  const parts = text.split(":");
  if (parts.length < 2 || parts.length > 3 || parts.some((part) => part === "" || Number.isNaN(Number(part)))) {
    return null;
  }
  const numbers = parts.map(Number);
  const [h, m, s] = numbers.length === 3 ? numbers : [0, numbers[0], numbers[1]];
  return h * 3600 + m * 60 + s;
}

export function secToClock(sec: number) {
  const total = Math.max(0, sec);
  const m = Math.floor(total / 60);
  const seconds = (total - m * 60).toFixed(1).replace(/\.0$/, "");
  return `${m}:${seconds.padStart(seconds.includes(".") ? 4 : 2, "0")}`;
}

export function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
}

export function fold(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}
