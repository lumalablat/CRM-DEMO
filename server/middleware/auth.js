import jwt from 'jsonwebtoken';

export function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'No autenticado' });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token inválido o expirado' });
  }
}

export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'No autenticado' });
    if (allowedRoles.length === 0) return next();
    const userRoles = Array.isArray(req.user.roles) ? req.user.roles : [];
    const allowed = userRoles.some((r) => allowedRoles.includes(r));
    if (!allowed) return res.status(403).json({ message: 'No autorizado' });
    next();
  };
}
