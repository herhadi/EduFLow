const API_URL = process.env.NEXT_PUBLIC_API_URL;
const SESSION_EXPIRED_MESSAGE = 'Session berakhir. Silakan login ulang.';

export function getApiUrl() {
  if (!API_URL) {
    throw new Error('NEXT_PUBLIC_API_URL belum dikonfigurasi.');
  }

  return API_URL;
}

function getAccessToken() {
  return typeof window === 'undefined' ? undefined : localStorage.getItem('accessToken') ?? undefined;
}

function getAuthHeaders(): Record<string, string> {
  const token = getAccessToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function ensureSuccessfulResponse(response: Response, fallbackMessage: string): Promise<void> {
  if (response.status === 401) {
    clearSessionAndRedirect();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }

  if (response.ok) return;

  let message = `${fallbackMessage}: ${response.status}`;
  try {
    const body = (await response.json()) as { message?: string | string[] };
    const detail = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    if (detail) message = detail;
  } catch {
    // Gunakan pesan fallback jika response bukan JSON atau tidak memiliki body.
  }

  throw new Error(message);
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...init?.headers,
    },
  });

  await ensureSuccessfulResponse(response, 'API request failed');
  return response.json() as Promise<T>;
}

export async function upload<T>(
  path: string,
  file: File,
  fields?: Record<string, string | number | boolean | null | undefined>,
): Promise<T> {
  const formData = new FormData();
  formData.append('file', file);
  Object.entries(fields ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      formData.append(key, String(value));
    }
  });

  const response = await fetch(`${getApiUrl()}${path}`, {
    method: 'POST',
    body: formData,
    headers: getAuthHeaders(),
  });

  await ensureSuccessfulResponse(response, 'API upload failed');
  return response.json() as Promise<T>;
}

export async function uploadBlob(path: string, file: File): Promise<Blob> {
  const formData = new FormData();
  formData.append('file', file);
  const response = await fetch(`${getApiUrl()}${path}`, {
    method: 'POST',
    body: formData,
    headers: getAuthHeaders(),
  });

  await ensureSuccessfulResponse(response, 'Pratinjau gagal');
  return response.blob();
}

export async function requestBlob(path: string): Promise<Blob> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    headers: getAuthHeaders(),
  });

  await ensureSuccessfulResponse(response, 'Pratinjau gagal');
  return response.blob();
}

// --- Unified Download Helper ---
type DownloadOptions = {
  method?: 'GET' | 'POST';
  body?: unknown;
  fallbackFilename: string;
};

async function downloadResource(path: string, options: DownloadOptions) {
  const { method = 'GET', body, fallbackFilename } = options;
  const headers = new Headers(getAuthHeaders());

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${getApiUrl()}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  await ensureSuccessfulResponse(response, 'Download gagal');

  const blob = await response.blob();
  const filename =
    response.headers.get('content-disposition')?.match(/filename="?([^";]+)"?/)?.[1] ??
    fallbackFilename;

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = decodeURIComponent(filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Beri browser kesempatan memulai unduhan sebelum URL dicabut.
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

// --- Download API ---
export async function download(path: string) {
  return downloadResource(path, { method: 'POST', fallbackFilename: 'eduflow-backup.dump' });
}

export async function downloadPost(path: string, body: unknown, fallbackFilename: string) {
  return downloadResource(path, { method: 'POST', body, fallbackFilename });
}

export async function downloadFile(path: string, fallbackFilename: string) {
  return downloadResource(path, { method: 'GET', fallbackFilename });
}

export async function restoreBackup<T>(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('confirmation', 'RESTORE');
  const response = await fetch(`${getApiUrl()}/operations/backups/daily/restore`, {
    method: 'POST',
    body: formData,
    headers: getAuthHeaders(),
  });

  await ensureSuccessfulResponse(response, 'Restore gagal');
  return response.json() as Promise<T>;
}

function clearSessionAndRedirect() {
  if (typeof window === 'undefined') return;

  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('sessionExpiresAt');
  localStorage.removeItem('currentUser');

  if (window.location.pathname !== '/login') {
    window.location.href = '/login?reason=session-expired';
  }
}
