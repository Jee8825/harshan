export function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.status = 404;
  next(error);
}

export function errorHandler(error, _req, res, _next) {
  const status = error.status || 500;
  const message = error.message || "Server error.";

  if (status >= 500) {
    console.error(error);
  }

  res.status(status).json({ message });
}
