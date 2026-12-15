import * as authService from "./auth.service.js";

function handleAuthError(res, error) {
  const status = error?.statusCode || 500;
  return res.status(status).json({
    success: false,
    message: status >= 500 && !error.expose ? "Request failed. Please retry." : error?.message || "Authentication error",
  });
}

export async function register(req, res) {
  try {
    const result = await authService.registerUser(req.body ?? {});
    return res.status(202).json({
      success: true,
      data: result,
      message: "Verification code sent",
    });
  } catch (error) {
    return handleAuthError(res, error);
  }
}

export async function login(req, res) {
  try {
    const result = await authService.loginUser(req.body ?? {});
    return res.status(result.otpRequired ? 202 : 200).json({
      success: true,
      data: result,
      message: result.otpRequired ? "Verification code sent" : "Signed in successfully",
    });
  } catch (error) {
    return handleAuthError(res, error);
  }
}

export async function logout(req, res) {
  const result = await authService.logoutUser(req.user?.id);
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
