import axios from "axios";

function getApiErrorMessage(error: unknown) {
  if (!axios.isAxiosError(error)) {
    return "Something went wrong while loading dashboard data.";
  }

  if (!error.response) {
    return "Can't reach the API right now. Check that the backend is running and try again.";
  }

  const payload = error.response.data as
    | { error?: { message?: string } }
    | undefined;
  const apiMessage = payload?.error?.message?.trim();

  if (apiMessage) {
    return apiMessage;
  }

  if (error.response.status >= 500) {
    return "The API is temporarily unavailable. Please try again in a moment.";
  }

  if (error.response.status === 403) {
    return "You don't have permission to access this data.";
  }

  if (error.response.status === 401) {
    return "Your session has expired. Please sign in again.";
  }

  return "We couldn't load the latest dashboard data.";
}

const API_ORIGIN = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
const API_BASE_PATH = process.env.NEXT_PUBLIC_API_BASE_PATH ?? "/api/v1";

export const apiClient = axios.create({
  baseURL: `${API_ORIGIN}${API_BASE_PATH}`,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    return Promise.reject(new Error(getApiErrorMessage(error)));
  },
);
