import axios from "axios";

export const apiClient = axios.create({
  headers: {
    Accept: "application/json",
  },
});

export function getHttpErrorDetails(error: unknown): {
  status: number;
  data: unknown;
} {
  if (!axios.isAxiosError(error)) {
    return { status: 0, data: null };
  }

  return {
    status: error.response?.status ?? 0,
    data: error.response?.data,
  };
}

export function isHttpRequestCancelled(error: unknown): boolean {
  return axios.isCancel(error);
}
