export const api = async (path, { body, ...options } = {}) => {
  const multipart = body instanceof FormData;
  const response = await fetch(`/api${path}`, {
    credentials: 'same-origin', ...options,
    headers: { ...(body && !multipart ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    body: body ? multipart ? body : JSON.stringify(body) : undefined
  });
  let result;
  try { result = await response.json(); }
  catch { throw Object.assign(new Error('Máy chủ trả về dữ liệu không hợp lệ. Vui lòng thử lại.'), { status: response.status }); }
  if (!response.ok) throw Object.assign(new Error(result.message || 'Không thể kết nối máy chủ.'), { status: response.status });
  return result;
};
