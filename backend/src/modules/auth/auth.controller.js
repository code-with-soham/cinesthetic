import * as authService from "./auth.service.js";
import { extractBearerToken } from "../../middleware/auth.middleware.js";

function handleAuthError(res, error) {
  const status = error?.statusCode || 500;
  return res.status(status).json({
    success: false,
    message: error?.message || "Authentication error",
  });
}

export async function register(req, res) {
  try {
    const result = await authService.registerUser(req.body ?? {});
    return res.status(201).json({
      success: true,
      data: result,
      message: "Account created successfully",
    });
  } catch (error) {
    return handleAuthError(res, error);
  }
}

export async function login(req, res) {
  try {
    const result = await authService.loginUser(req.body ?? {});
    return res.status(200).json({
      success: true,
      data: result,
      message: "Signed in successfully",
    });
  } catch (error) {
    return handleAuthError(res, error);
  }
}

export async function logout(req, res) {
  const token = req.authToken || extractBearerToken(req);
  const result = authService.logoutUser(token);
  return res.status(200).json({
    success: true,
    data: result,
    message: "Signed out successfully",
  });
}

export async function getMe(req, res) {
  try {
    const user = await authService.getCurrentUser(req.user.id);
    return res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    return handleAuthError(res, error);
  }
}

export async function toggleSaved(req, res) {
  try {
    const savedItemIds = await authService.toggleSavedItem(req.user.id, req.params.itemId);
    return res.status(200).json({
      success: true,
      data: { savedItemIds },
    });
  } catch (error) {
    return handleAuthError(res, error);
  }
}

export async function getUsers(_req, res) {
  try {
    const users = await authService.listAllUsers();
    return res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    return handleAuthError(res, error);
  }
}

export async function changeRole(req, res) {
  try {
    const user = await authService.updateUserRole(req.params.id, req.body?.role);
    return res.status(200).json({
      success: true,
      data: user,
      message: "User role updated",
    });
  } catch (error) {
    return handleAuthError(res, error);
  }
}
