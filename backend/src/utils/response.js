// Every response uses the same shape the frontend expects: { success, message, data }
export const sendOk = (res, data = {}, message = "OK", status = 200) =>
  res.status(status).json({ success: true, message, data });