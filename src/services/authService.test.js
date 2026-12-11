import axios from "axios";
import { AUTH_API_BASE, AUTH_APP_TYPE, V2_COMMON_BASE } from "../config";
import { authService } from "./authService";
import {
  extractApiResponseMessage,
  getApiErrorMessage,
  MOBILE_NOT_FOUND_MESSAGE,
} from "../utils/apiErrors";
import { getLogoutBody } from "../utils/apiClient";

jest.mock("axios", () => ({
  post: jest.fn(),
}));

describe("KDS v2.4 auth configuration and service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  test("AUTH_API_BASE points to /2.4.0/common while V2_COMMON_BASE points to /2.4.0/kds", () => {
    expect(V2_COMMON_BASE).toMatch(/\/2\.4\.0\/kds$/);
    expect(AUTH_API_BASE).toMatch(/\/2\.4\.0\/common$/);
  });

  test("checkMobile calls /2.4.0/common/login with owner role and succeeds for owner response", async () => {
    axios.post.mockResolvedValueOnce({
      status: 200,
      data: { role: "owner" },
    });

    const result = await authService.checkMobile("9359609894");

    expect(axios.post).toHaveBeenCalledWith(
      `${AUTH_API_BASE}/login`,
      expect.objectContaining({
        mobile: "9359609894",
        app_type: AUTH_APP_TYPE,
        role: expect.arrayContaining(["admin", "chef", "super_owner", "owner"]),
      })
    );
    expect(result).toEqual(
      expect.objectContaining({
        success: true,
        exists: true,
        has_pin: true,
        role: "owner",
      })
    );
  });

  test("checkMobile does not treat route 404 Not Found as missing mobile user", async () => {
    axios.post.mockRejectedValueOnce({
      response: {
        status: 404,
        data: {
          success: false,
          error: {
            code: "KDS_LOGIN_404_664d",
            status: 404,
            message: "Not Found",
          },
        },
      },
    });

    const result = await authService.checkMobile("9359609894");

    expect(result.success).toBe(false);
    expect(result.message).toBe("Not Found");
    expect(result.message).not.toBe(MOBILE_NOT_FOUND_MESSAGE);
  });

  test("checkMobile treats explicit user-not-found 404 as exists: false", async () => {
    axios.post.mockRejectedValueOnce({
      response: {
        status: 404,
        data: {
          success: false,
          error: {
            code: "COM_LOGIN_404_1234",
            status: 404,
            message: "User with this mobile number does not exist",
          },
        },
      },
    });

    const result = await authService.checkMobile("9999999999");

    expect(result).toEqual({
      success: true,
      exists: false,
      has_pin: false,
      locked: false,
      message: MOBILE_NOT_FOUND_MESSAGE,
    });
  });

  test("extractApiResponseMessage and getApiErrorMessage read v2.4 error.message", () => {
    const payload = {
      success: false,
      error: {
        code: "COM_VERIFY_PIN_400_9f3b",
        status: 400,
        message: "Invalid PIN",
      },
    };

    expect(extractApiResponseMessage(payload)).toBe("Invalid PIN");
    expect(getApiErrorMessage({ response: { data: payload } })).toBe("Invalid PIN");
  });

  test("refreshToken uses /refresh_token on remote v2.4 auth API", async () => {
    axios.post.mockResolvedValueOnce({
      data: {
        access_token: "new_access",
        refresh_token: "new_refresh",
      },
    });

    const result = await authService.refreshToken("old_refresh");

    expect(axios.post).toHaveBeenCalledWith(`${AUTH_API_BASE}/refresh_token`, {
      refresh_token: "old_refresh",
    });
    expect(result).toEqual({
      success: true,
      access_token: "new_access",
      refresh_token: "new_refresh",
    });
  });

  test("getLogoutBody sends AUTH_APP_TYPE instead of hardcoded admin", () => {
    localStorage.setItem("user_id", "42");
    localStorage.setItem("user_role", "owner");
    localStorage.setItem("device_id", "dev123");

    expect(getLogoutBody()).toEqual({
      user_id: "42",
      role: "owner",
      app: AUTH_APP_TYPE,
      app_type: AUTH_APP_TYPE,
      app_source: AUTH_APP_TYPE,
      device_token: "dev123",
      device_id: "dev123",
    });
  });
});
