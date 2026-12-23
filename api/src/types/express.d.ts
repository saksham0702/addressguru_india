import "express";

export interface AuthUser {
  id: number;
  email?: string | null | undefined;
  name?: string | null | undefined;
  roles: string[];
  permissions: string[];
  isImpersonating?: boolean | undefined;
  originalAdminId?: number | undefined;
}

declare global {
  namespace Express {
    interface Request {
      id?: string;
      user?: AuthUser;
    }
  }
}

export {};
