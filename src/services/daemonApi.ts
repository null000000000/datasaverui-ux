import type {
  BlockDomainRequest,
  BlockDomainResponse,
  CleanTempResponse,
  DaemonSnapshot,
  FreezeProcessResponse,
  ProcessPidRequest,
  ResumeProcessResponse,
  SaveQuotaConfigRequest,
  SaveQuotaConfigResponse,
  SetAutoTrimRequest,
  SetAutoTrimResponse,
  SetEcoQosRequest,
  SetEcoQosResponse,
  SetModeRequest,
  SetModeResponse,
  ToggleDnsRequest,
  ToggleDnsResponse,
  TrimProcessResponse,
  UpdateMv3ConfigRequest,
  UpdateMv3ConfigResponse,
} from '../types';

export const DAEMON_ENDPOINTS = {
  status: { method: 'GET', path: '/api/status' },
  setMode: { method: 'POST', path: '/api/mode' },
  setAutoTrim: { method: 'POST', path: '/api/ram/auto-trim' },
  trimProcess: { method: 'POST', path: '/api/ram/trim' },
  setEcoQos: { method: 'POST', path: '/api/ram/eco-qos' },
  freezeProcess: { method: 'POST', path: '/api/ram/freeze' },
  resumeProcess: { method: 'POST', path: '/api/ram/resume' },
  toggleDns: { method: 'POST', path: '/api/dns/toggle' },
  blockDomain: { method: 'POST', path: '/api/dns/block' },
  cleanTemp: { method: 'POST', path: '/api/disk/clean-temp' },
  saveQuotaConfig: { method: 'POST', path: '/api/quota/config' },
  updateMv3Config: { method: 'POST', path: '/api/mv3/config' },
} as const;

const REQUEST_TIMEOUT_MS = 6000;

function normalizeBaseUrl(raw: string | undefined): string {
  return (raw ?? '').trim().replace(/\/+$/, '');
}

let configuredBaseUrl = normalizeBaseUrl(import.meta.env.VITE_DAEMON_URL);

export function getDaemonBaseUrl(): string {
  return configuredBaseUrl;
}

export function setDaemonBaseUrl(url: string): void {
  configuredBaseUrl = normalizeBaseUrl(url);
}

export function getPollIntervalMs(): number {
  const parsed = Number(import.meta.env.VITE_POLL_INTERVAL_MS);
  if (Number.isFinite(parsed) && parsed >= 1000) {
    return Math.round(parsed);
  }
  return 2500;
}

export class DaemonApiError extends Error {
  readonly status: number | null;
  readonly endpoint: string;
  readonly isTimeout: boolean;
  readonly isNetworkError: boolean;

  constructor(params: {
    message: string;
    endpoint: string;
    status?: number | null;
    isTimeout?: boolean;
    isNetworkError?: boolean;
  }) {
    super(params.message);
    this.name = 'DaemonApiError';
    this.status = params.status ?? null;
    this.endpoint = params.endpoint;
    this.isTimeout = Boolean(params.isTimeout);
    this.isNetworkError = Boolean(params.isNetworkError);
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
}

async function requestJson<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal, timeoutMs = REQUEST_TIMEOUT_MS } = options;
  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      window.clearTimeout(timeoutId);
      throw new DaemonApiError({
        message: 'Request cancelled.',
        endpoint,
      });
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const res = await fetch(`${configuredBaseUrl}${endpoint}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const contentType = res.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');
    const data = isJson ? await res.json().catch(() => null) : null;

    if (!res.ok) {
      const serverMessage =
        data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
          ? data.error
          : `Request failed with status ${res.status}`;
      throw new DaemonApiError({
        message: serverMessage,
        endpoint,
        status: res.status,
      });
    }

    if (data === null) {
      throw new DaemonApiError({
        message: 'Backend returned an invalid or non-JSON response.',
        endpoint,
        status: res.status,
      });
    }

    return data as T;
  } catch (err) {
    if (err instanceof DaemonApiError) {
      throw err;
    }
    if (timedOut) {
      throw new DaemonApiError({
        message: `Daemon request timed out after ${timeoutMs / 1000}s.`,
        endpoint,
        isTimeout: true,
        isNetworkError: true,
      });
    }
    throw new DaemonApiError({
      message:
        err instanceof Error && err.message
          ? err.message
          : 'Unable to connect to the DataSaver daemon.',
      endpoint,
      isNetworkError: true,
    });
  } finally {
    window.clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export const daemonApi = {
  getStatus(signal?: AbortSignal): Promise<DaemonSnapshot> {
    return requestJson<DaemonSnapshot>(DAEMON_ENDPOINTS.status.path, {
      method: DAEMON_ENDPOINTS.status.method,
      signal,
    });
  },

  setMode(payload: SetModeRequest): Promise<SetModeResponse> {
    return requestJson<SetModeResponse>(DAEMON_ENDPOINTS.setMode.path, {
      method: DAEMON_ENDPOINTS.setMode.method,
      body: payload,
    });
  },

  setAutoTrim(payload: SetAutoTrimRequest): Promise<SetAutoTrimResponse> {
    return requestJson<SetAutoTrimResponse>(DAEMON_ENDPOINTS.setAutoTrim.path, {
      method: DAEMON_ENDPOINTS.setAutoTrim.method,
      body: payload,
    });
  },

  trimProcess(payload: ProcessPidRequest): Promise<TrimProcessResponse> {
    return requestJson<TrimProcessResponse>(DAEMON_ENDPOINTS.trimProcess.path, {
      method: DAEMON_ENDPOINTS.trimProcess.method,
      body: payload,
    });
  },

  toggleEcoQos(payload: SetEcoQosRequest): Promise<SetEcoQosResponse> {
    return requestJson<SetEcoQosResponse>(DAEMON_ENDPOINTS.setEcoQos.path, {
      method: DAEMON_ENDPOINTS.setEcoQos.method,
      body: payload,
    });
  },

  freezeProcess(payload: ProcessPidRequest): Promise<FreezeProcessResponse> {
    return requestJson<FreezeProcessResponse>(DAEMON_ENDPOINTS.freezeProcess.path, {
      method: DAEMON_ENDPOINTS.freezeProcess.method,
      body: payload,
    });
  },

  resumeProcess(payload: ProcessPidRequest): Promise<ResumeProcessResponse> {
    return requestJson<ResumeProcessResponse>(DAEMON_ENDPOINTS.resumeProcess.path, {
      method: DAEMON_ENDPOINTS.resumeProcess.method,
      body: payload,
    });
  },

  toggleDns(payload: ToggleDnsRequest): Promise<ToggleDnsResponse> {
    return requestJson<ToggleDnsResponse>(DAEMON_ENDPOINTS.toggleDns.path, {
      method: DAEMON_ENDPOINTS.toggleDns.method,
      body: payload,
    });
  },

  blockDomain(payload: BlockDomainRequest): Promise<BlockDomainResponse> {
    return requestJson<BlockDomainResponse>(DAEMON_ENDPOINTS.blockDomain.path, {
      method: DAEMON_ENDPOINTS.blockDomain.method,
      body: payload,
    });
  },

  cleanTemp(): Promise<CleanTempResponse> {
    return requestJson<CleanTempResponse>(DAEMON_ENDPOINTS.cleanTemp.path, {
      method: DAEMON_ENDPOINTS.cleanTemp.method,
      body: {},
    });
  },

  saveQuotaConfig(payload: SaveQuotaConfigRequest): Promise<SaveQuotaConfigResponse> {
    return requestJson<SaveQuotaConfigResponse>(DAEMON_ENDPOINTS.saveQuotaConfig.path, {
      method: DAEMON_ENDPOINTS.saveQuotaConfig.method,
      body: payload,
    });
  },

  updateMv3Config(payload: UpdateMv3ConfigRequest): Promise<UpdateMv3ConfigResponse> {
    return requestJson<UpdateMv3ConfigResponse>(DAEMON_ENDPOINTS.updateMv3Config.path, {
      method: DAEMON_ENDPOINTS.updateMv3Config.method,
      body: payload,
    });
  },
};
