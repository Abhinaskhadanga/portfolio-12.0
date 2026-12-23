type Session = { owner: boolean; expires: number; salt: string | null };
export const session = () => request("/api/owner") as Promise<Session>;
export const post = (path: string, body: unknown) => request(path, body);
export const api = (path: string, body?: unknown) => request("/api/admin/" + path, body);
async function request(url: string, body?: unknown) {
  const response = await fetch(url, {
    cache: "no-store",
    credentials: "same-origin",
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Portfolio-Action": "edit" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (response.status === 403 && url.startsWith("/api/admin/"))
    window.dispatchEvent(new Event("studio:locked"));
  const data = await response.json<any>().catch(() => ({ error: "Unable to reach the studio." }));
  if (!response.ok) throw Error(data.error || "Unable to continue.");
  return data;
}
