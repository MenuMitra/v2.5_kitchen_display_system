const DEFAULT_MESSAGE = "Something went wrong. Please try again.";

export const MOBILE_NOT_FOUND_MESSAGE =
  "User with this mobile number does not exist";

export const NO_ACTIVE_SESSION_MESSAGE =
  "No active login session found. Please login first.";

/**
 * Extract a message string from an API response body (supports v2.3 and v2.4 error shapes).
 */
export function extractApiResponseMessage(data) {
  if (!data || typeof data !== "object") return "";

  if (typeof data.detail === "string" && data.detail.trim()) {
    return data.detail.trim();
  }

  if (Array.isArray(data.detail)) {
    const fromArray = data.detail
      .map((item) => (typeof item === "string" ? item : item?.msg || item?.message || ""))
      .filter(Boolean)
      .join(", ");
    if (fromArray) return fromArray;
  }

  if (typeof data.message === "string" && data.message.trim()) {
    return data.message.trim();
  }

  if (typeof data.error?.message === "string" && data.error.message.trim()) {
    return data.error.message.trim();
  }

  return "";
}

/**
 * Extract a user-facing message from axios/API errors.
 */
export function getApiErrorMessage(error, fallback = DEFAULT_MESSAGE) {
  if (!error) return fallback;

  const fromBody = extractApiResponseMessage(error.response?.data);
  if (fromBody) return fromBody;

  if (typeof error.message === "string" && error.message.trim()) {
    if (error.message === "Network Error") {
      return "Unable to reach server. Please check your connection and try again.";
    }
    return error.message.trim();
  }

  return fallback;
}

export function isMobileNotFoundMessage(text) {
  if (!text || typeof text !== "string") return false;
  const lower = text.toLowerCase();
  return (
    lower.includes("does not exist") ||
    lower.includes("not registered") ||
    lower.includes("user not found") ||
    lower.includes("mobile not found") ||
    lower.includes("mobile number not found") ||
    lower.includes("no user found") ||
    lower.includes("not found with this mobile")
  );
}

export function isNoActiveSessionMessage(text) {
  if (!text || typeof text !== "string") return false;
  const lower = text.toLowerCase();
  return lower.includes("no active login session") || lower.includes("please login first");
}

export function isPinRequiredMessage(text) {
  if (!text || typeof text !== "string") return false;
  const lower = text.toLowerCase();
  return (
    lower.includes("provide pin") ||
    lower.includes("pin is required") ||
    lower.includes("pin required")
  );
}
