import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "Not set";

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function fullName(first?: string | null, last?: string | null) {
  const name = [first, last].filter(Boolean).join(" ").trim();
  return name || "Unnamed user";
}

export function maskSecret(value: string) {
  if (!value) return "No value";
  return "•".repeat(Math.min(Math.max(value.length, 8), 20));
}

export function asJson(value: unknown) {
  return JSON.stringify(value, null, 2);
}

export function parseJsonInput(value: string) {
  if (!value.trim()) return {};
  return JSON.parse(value);
}
