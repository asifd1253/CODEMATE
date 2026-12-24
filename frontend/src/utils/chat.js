import axios from "axios";
import { BASE_URL } from "./constants";

export const chat = axios.create({
  baseURL: BASE_URL + "/chat",
  withCredentials: true,
  headers: { "X-CodeMate-Chat": "1" },
  timeout: 30000,
});

export function fullName(person) {
  return [person.firstName, person.lastName].filter(Boolean).join(" ");
}

export function timeLabel(value) {
  return new Date(value).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function dayLabel(value) {
  const date = new Date(value);
  if (date.toDateString() === new Date().toDateString()) return "Today";
  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function fileSize(size) {
  return size < 1024
    ? size + " B"
    : size < 1048576
      ? Math.ceil(size / 1024) + " KB"
      : (size / 1048576).toFixed(1) + " MB";
}
