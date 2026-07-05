import type { Request, Response, NextFunction } from 'express';

export function rbacGuard(roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    // For now, we'll mock authentication and authorization.
    // In a real application, this would involve checking user roles from a session or token.
    const isAuthenticated = true; // Mock authenticated user
    const userRoles = ['admin']; // Mock user roles

    if (isAuthenticated && roles.some(role => userRoles.includes(role))) {
      next();
    } else {
      res.status(403).json({ message: 'Forbidden' });
    }
  };
}