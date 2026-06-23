import type { Severity } from "../types.js";

export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(3)}%`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function escapeXml(value: string): string {
  return escapeHtml(value);
}

export function severityLabel(severity: Severity): string {
  return severity.toUpperCase();
}
