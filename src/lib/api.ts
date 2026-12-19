export type ApiResult<T = any> = T & { ok: boolean; error?: string };

export async function api<T = any>(path: string, options: { method?: string; body?: any } = {}): Promise<ApiResult<T>> {
  const res = await fetch(path, {
    method: options.method || "GET",
    headers: options.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    credentials: "include",
  });
  let data: any = {};
  try {
    data = await res.json();
  } catch {
    data = { ok: false, error: "پاسخ نامعتبر از سرور" };
  }
  if (!res.ok && data.ok !== false) data = { ok: false, error: data.error || "خطا" };
  return data as ApiResult<T>;
}

export async function uploadImage(file: File): Promise<{ ok: boolean; url?: string; error?: string }> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd, credentials: "include" });
  return res.json();
}
