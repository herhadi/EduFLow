const API_URL = process.env.NEXT_PUBLIC_API_URL;

export function getApiUrl() {
  if (!API_URL) {
    throw new Error('NEXT_PUBLIC_API_URL belum dikonfigurasi.');
  }

  return API_URL;
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const accessToken =
    typeof window === 'undefined' ? undefined : localStorage.getItem('accessToken');
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...init?.headers,
    },
  });

  if (response.status === 401) {
    clearSessionAndRedirect();
    throw new Error('Session berakhir. Silakan login ulang.');
  }

  if (!response.ok) {
    let message = `API request failed: ${response.status}`;

    try {
      const body = (await response.json()) as { message?: string | string[] };
      const responseMessage = Array.isArray(body.message)
        ? body.message.join(', ')
        : body.message;

      if (responseMessage) {
        message = responseMessage;
      }
    } catch {
      // Biarkan fallback status dipakai jika response bukan JSON.
    }

    throw new Error(message);
  }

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
  const accessToken =
    typeof window === 'undefined' ? undefined : localStorage.getItem('accessToken');

  const response = await fetch(`${getApiUrl()}${path}`, {
    method: 'POST',
    body: formData,
    headers: {
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
  });

  if (response.status === 401) {
    clearSessionAndRedirect();
    throw new Error('Session berakhir. Silakan login ulang.');
  }

  if (!response.ok) {
    let message = `API upload failed: ${response.status}`;

    try {
      const body = (await response.json()) as { message?: string | string[] };
      const responseMessage = Array.isArray(body.message)
        ? body.message.join(', ')
        : body.message;

      if (responseMessage) {
        message = responseMessage;
      }
    } catch {
      // Biarkan fallback status dipakai jika response bukan JSON.
    }

    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export async function uploadBlob(path: string, file: File): Promise<Blob> {
  const formData = new FormData();
  formData.append('file', file);
  const token = typeof window === 'undefined' ? undefined : localStorage.getItem('accessToken');
  const response = await fetch(`${getApiUrl()}${path}`, {
    method: 'POST',
    body: formData,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (response.status === 401) {
    clearSessionAndRedirect();
    throw new Error('Session berakhir. Silakan login ulang.');
  }
  if (!response.ok) {
    let message = `Pratinjau gagal: ${response.status}`;
    try {
      const body = (await response.json()) as { message?: string | string[] };
      const detail = Array.isArray(body.message) ? body.message.join(', ') : body.message;
      if (detail) message = detail;
    } catch { /* gunakan pesan fallback */ }
    throw new Error(message);
  }
  return response.blob();
}

export async function requestBlob(path: string): Promise<Blob> {
  const token = typeof window === 'undefined' ? undefined : localStorage.getItem('accessToken');
  const response = await fetch(`${getApiUrl()}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (response.status === 401) {
    clearSessionAndRedirect();
    throw new Error('Session berakhir. Silakan login ulang.');
  }
  if (!response.ok) {
    let message = `Pratinjau gagal: ${response.status}`;
    try {
      const body = (await response.json()) as { message?: string | string[] };
      const detail = Array.isArray(body.message) ? body.message.join(', ') : body.message;
      if (detail) message = detail;
    } catch { /* gunakan pesan fallback */ }
    throw new Error(message);
  }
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
  const token = typeof window === 'undefined' ? undefined : localStorage.getItem('accessToken');

  const headers: HeadersInit = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${getApiUrl()}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401) {
    clearSessionAndRedirect();
    throw new Error('Session berakhir. Silakan login ulang.');
  }

  if (!response.ok) {
    let message = `Download gagal: ${response.status}`;
    try {
      const errorBody = (await response.json()) as { message?: string | string[] };
      const responseMessage = Array.isArray(errorBody.message)
        ? errorBody.message.join(', ')
        : errorBody.message;
      if (responseMessage) {
        message = responseMessage;
      }
    } catch {
      // Fallback ke pesan status jika response bukan JSON
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  const filename =
    response.headers.get('content-disposition')?.match(/filename="?([^";]+)"?/)?.[1] ??
    fallbackFilename;

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = decodeURIComponent(filename);
  document.body.appendChild(link); // Diperlukan untuk kompatibilitas Firefox
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}

// --- Legacy Exports (menggunakan helper terpusat) ---
export async function download(path: string) {
  return downloadResource(path, { method: 'POST', fallbackFilename: 'eduflow-backup.dump' });
}

export async function downloadPost(path: string, body: unknown, fallbackFilename: string) {
  return downloadResource(path, { method: 'POST', body, fallbackFilename });
}

export async function downloadFile(path: string, fallbackFilename: string) {
  return downloadResource(path, { method: 'GET', fallbackFilename });
}
// ---------------------------------

export async function restoreBackup<T>(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('confirmation', 'RESTORE');
  const token = localStorage.getItem('accessToken');
  const response = await fetch(`${getApiUrl()}/operations/backups/daily/restore`, {
    method: 'POST',
    body: formData,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) throw new Error('Restore gagal.');

  return response.json() as Promise<T>;
}

function clearSessionAndRedirect() {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('sessionExpiresAt');
  localStorage.removeItem('currentUser');

  if (window.location.pathname !== '/login') {
    window.location.href = '/login?reason=session-expired';
  }
}
