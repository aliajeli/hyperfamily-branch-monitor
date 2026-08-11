import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatDate(date) {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export function formatUptime(percent) {
  return `${percent.toFixed(2)}%`;
}

export function getStatusColor(status) {
  switch (status) {
    case "online":
      return "bg-nord-14 text-white";
    case "warning":
      return "bg-nord-13 text-nord-0";
    case "offline":
      return "bg-nord-11 text-white";
    default:
      return "bg-nord-3 text-white";
  }
}

export function getPingStatusColor(pingTime) {
  if (!pingTime) return "offline";
  if (pingTime < 50) return "online";
  if (pingTime < 150) return "warning";
  return "offline";
}
