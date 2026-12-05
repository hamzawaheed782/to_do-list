import { Router } from "express";
import {
  authenticate,
  forgotPassword,
  login,
  logout,
  me,
  register,
  resendPasswordResetOtp,
  resendVerification,
  resetPassword,
  verify,
} from "./authentication.js";
import { addTask, deleteTask, getTasks, updateTask } from "./to_do.js";

const routes = Router();

routes.get("/health", (_req, res) => res.json({ status: "ok" }));

routes.post("/register", register);
routes.post("/login/register", register);
routes.post("/verify", verify);
//routes.post("/register/verify", verify);
routes.post("/register/resend", resendVerification);
routes.post("/login", login);
routes.post("/forgot-password", forgotPassword);
routes.post("/reset-password", resetPassword);
routes.post("/password-reset/resend", resendPasswordResetOtp);
routes.post("/logout", logout);
routes.get("/auth/me", authenticate, me);

routes.get("/auth/me/to_do", authenticate, getTasks);
routes.post("/auth/me/to_do", authenticate, addTask);
routes.put("/auth/me/to_do/:id", authenticate, updateTask);
routes.delete("/auth/me/to_do/:id", authenticate, deleteTask);

routes.put("/auth/me/update/:id", authenticate, updateTask);
routes.delete("/auth/me/delete/:id", authenticate, deleteTask);

export default routes;