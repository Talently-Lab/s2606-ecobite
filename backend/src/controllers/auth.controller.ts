import { NextFunction, Request, Response } from "express";
import { AuthService } from "../services/auth.service";

const authService = new AuthService();

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const registerEmailRegex =
  /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i;

const nameRegex =
  /^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u;

export class AuthController {
  getPublicUser(id: number) {
    return authService.getPublicUser(id);
  }

  async register(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      const { nombre, email, password } = req.body ?? {};

      if (
        typeof nombre !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string"
      ) {
        return res.status(400).json({
          error: {
            code: "INVALID_INPUT",
            message: "Nombre, correo y contraseña son obligatorios",
            fields: {},
          },
        });
      }

      const normalizedName = nombre.trim();
      const normalizedEmail = email.trim().toLowerCase();

      if (!normalizedName) {
        return res.status(400).json({
          error: {
            code: "INVALID_NAME",
            message: "El nombre es obligatorio",
            fields: {
              nombre: "El nombre no puede estar vacío",
            },
          },
        });
      }

      if (!nameRegex.test(normalizedName)) {
        return res.status(400).json({
          error: {
            code: "INVALID_NAME",
            message: "El nombre contiene caracteres no permitidos",
            fields: {
              nombre: "Utiliza solamente letras, espacios, guiones y apóstrofes",
            },
          },
        });
      }

      if (
          normalizedEmail.length > 254 ||
          !registerEmailRegex.test(normalizedEmail)
      )  {
        return res.status(400).json({
          error: {
            code: "INVALID_EMAIL",
            message: "El correo electrónico no es válido",
            fields: {
              email: "Ingresa un correo electrónico válido",
            },
          },
        });
      }

      if (password.length < 8) {
        return res.status(400).json({
          error: {
            code: "INVALID_PASSWORD",
            message: "La contraseña debe tener al menos 8 caracteres",
            fields: {
              password: "Mínimo 8 caracteres",
            },
          },
        });
      }

      if (Buffer.byteLength(password, "utf8") > 72) {
        return res.status(400).json({
          error: {
            code: "INVALID_PASSWORD",
            message: "La contraseña no puede superar los 72 bytes en UTF-8",
            fields: {
              password: "Máximo 72 bytes en UTF-8",
            },
          },
        });
      }

      const result = await authService.register({
        nombre: normalizedName,
        email: normalizedEmail,
        password,
      });

      return res.status(201).json({
        message: "Usuario registrado correctamente",
        ...result,
      });
    } catch (error) {
      if (
        (error instanceof Error &&
          error.message === "EMAIL_ALREADY_EXISTS") ||
        (typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === "P2002")
      ) {
        return res.status(409).json({
          error: {
            code: "EMAIL_ALREADY_EXISTS",
            message: "El correo electrónico ya está registrado",
            fields: {
              email: "Este correo ya está en uso",
            },
          },
        });
      }

      next(error);
      return;
    }
  }

  async login(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      const { email, password } = req.body ?? {};

      if (
        typeof email !== "string" ||
        typeof password !== "string"
      ) {
        return res.status(400).json({
          error: {
            code: "INVALID_INPUT",
            message: "Correo y contraseña son obligatorios",
            fields: {},
          },
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({
          error: {
            code: "INVALID_EMAIL",
            message: "El correo electrónico no es válido",
            fields: {
              email: "Ingresa un correo electrónico válido",
            },
          },
        });
      }

      if (!password) {
        return res.status(400).json({
          error: {
            code: "INVALID_PASSWORD",
            message: "La contraseña es obligatoria",
            fields: {
              password: "Ingresa tu contraseña",
            },
          },
        });
      }

      if (Buffer.byteLength(password, "utf8") > 72) {
        return res.status(400).json({
          error: {
            code: "INVALID_PASSWORD",
            message: "La contraseña no puede superar los 72 bytes en UTF-8",
            fields: {
              password: "Máximo 72 bytes en UTF-8",
            },
          },
        });
      }

      const result = await authService.login(normalizedEmail, password);

      return res.status(200).json({
        message: "Inicio de sesión exitoso",
        ...result,
      });
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "INVALID_CREDENTIALS"
      ) {
        return res.status(401).json({
          error: {
            code: "INVALID_CREDENTIALS",
            message: "Correo o contraseña incorrectos",
            fields: {},
          },
        });
      }

      next(error);
      return;
    }
  }
}
