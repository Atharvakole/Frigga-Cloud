module.exports = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.statusCode ||
    (error.name === 'ValidationError' || error.name === 'CastError' ? 400 : 0) ||
    (error.code === 11000 ? 409 : 500);
  const message = status === 500 ? 'An unexpected server error occurred' : error.message;
  res.status(status).json({ success: false, message });
};
