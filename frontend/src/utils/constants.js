export const BASE_URL =
  typeof location !== "undefined" && location.hostname === "localhost"
    ? "http://localhost:3000"
    : "/api";
