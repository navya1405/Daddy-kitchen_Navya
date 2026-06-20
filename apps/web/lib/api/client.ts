import axios from "axios";

type ApiErrorDetail = {
  path?: unknown;
  message?: unknown;
};

/**
 * Turn a validation `details` array (per-field Zod issues) into a short,
 * human-readable suffix like "code is required, name is required" so the admin
 * sees exactly which fields failed instead of a bare "Request validation failed".
 */
function formatFieldIssues(details: unknown): string | null {
  if (!Array.isArray(details)) return null;

  const parts = details
    .map((detail) => {
      const { path, message } = detail as ApiErrorDetail;
      // Only Zod field issues carry a `message`; Prisma/constraint details
      // (e.g. `{ code: "P2002" }`) don't and would otherwise read as noise.
      if (typeof message !== "string") return null;
      const field = typeof path === "string" ? path : "";
      let text = message.trim();
      // Zod v4 emits "Invalid input: expected string, received undefined" for
      // missing fields — collapse that to a plain "is required".
      if (
        !text ||
        /received (undefined|null|nan)/i.test(text) ||
        /^required$/i.test(text)
      ) {
        text = "is required";
      }
      return field ? `${field}: ${text}` : text;
    })
    .filter((part): part is string => Boolean(part));

  return parts.length > 0 ? parts.join(", ") : null;
}

function getApiErrorMessage(error: unknown) {
  if (!axios.isAxiosError(error)) {
    return "Something went wrong while loading dashboard data.";
  }

  if (!error.response) {
    return "Can't reach the API right now. Check that the backend is running and try again.";
  }

  const payload = error.response.data as
    | { error?: { message?: string; details?: unknown } }
    | undefined;
  const apiMessage = payload?.error?.message?.trim();
  const fieldIssues = formatFieldIssues(payload?.error?.details);

  if (apiMessage) {
    return fieldIssues ? `${apiMessage} (${fieldIssues})` : apiMessage;
  }

  if (fieldIssues) {
    return `Please check these fields: ${fieldIssues}.`;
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
