const DEFAULT_API_BASE_URL = "http://localhost:3000/api";
const DEFAULT_WS_URL = "http://localhost:3000";
const DEFAULT_PRODUCER_URL = "http://localhost:3001";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL;
export const WS_URL = import.meta.env.VITE_WS_URL ?? DEFAULT_WS_URL;
export const PRODUCER_URL = import.meta.env.VITE_PRODUCER_URL ?? DEFAULT_PRODUCER_URL;
