export type OperatingMode = 'balanced' | 'quota_survival' | 'dev_focus';

export type AutoDetectedContext = 'Coding' | 'Meeting' | 'Gaming' | 'Balanced';

export type ProcessStatus = 'Active' | 'Frozen' | 'EcoQoS' | 'Protected' | 'Background';

export type VideoQualityCap = '360p' | '480p' | '720p';

export interface ProcessEntry {
  pid: number;
  name: string;
  ramMb: number;
  cpuPercent: number;
  netKbps: number;
  status: ProcessStatus;
  isProtected: boolean;
  isActive: boolean;
  isFrozen: boolean;
  isEcoQos: boolean;
}

export interface SilentHogAlert {
  pid: number;
  name: string;
  ramMb: number;
  netKbps: number;
  reason: 'ram' | 'network' | 'both';
}

export interface BlockedDnsEntry {
  id: string;
  domain: string;
  target: string;
  timestamp: string;
  source: string;
}

export interface RamMetrics {
  usedGb: number;
  totalGb: number;
  reclaimedMb: number;
  ecoQosCount: number;
  frozenCount: number;
  autoTrim: boolean;
  breakdownGb: {
    active: number;
    ecoQos: number;
    frozen: number;
    system: number;
  };
}

export interface QuotaMetrics {
  usedMonthGb: number;
  monthlyQuotaGb: number;
  usedTodayMb: number;
  dailyBudgetRemainingGb: number;
  renewalDay: number;
  autoSwitchSurvival: boolean;
  rxKbps: number;
  txKbps: number;
  onBudget: boolean;
  daysUntilRenewal: number;
}

export interface DnsMetrics {
  enabled: boolean;
  totalSavedMb: number;
  dnsSavedMb: number;
  blockedQueries: number;
  cachedHits: number;
  mv3SavedMb: number;
  mv3BlockedElements: number;
  customBlocklist: string[];
  blockedFeed: BlockedDnsEntry[];
}

export interface DiskMetrics {
  drive: string;
  freeGb: number;
  totalGb: number;
  freePercent: number;
  slcCacheWarning: boolean;
  lastCleanedMb: number | null;
}

export interface Mv3ExtensionState {
  connected: boolean;
  estimatedSavedMb: number;
  saveDataHeader: boolean;
  blockAutoplay: boolean;
  videoQualityCap: VideoQualityCap;
  blockedElementsToday: number;
}

export interface TelemetryHistory {
  ramPct: number[];
  rxKbps: number[];
  txKbps: number[];
}

export interface DaemonSnapshot {
  version: string;
  daemonOnline: boolean;
  context: AutoDetectedContext;
  activeProcessName: string;
  mode: OperatingMode;
  ram: RamMetrics;
  quota: QuotaMetrics;
  dns: DnsMetrics;
  disk: DiskMetrics;
  silentHogs: SilentHogAlert[];
  processes: ProcessEntry[];
  mv3: Mv3ExtensionState;
  history: TelemetryHistory;
}

// --- Backend API Request Payloads ---

export interface SetModeRequest {
  mode: OperatingMode;
}

export interface SetAutoTrimRequest {
  enabled: boolean;
}

export interface ProcessPidRequest {
  pid: number;
}

export interface SetEcoQosRequest {
  pid: number;
  enabled?: boolean;
}

export interface ToggleDnsRequest {
  enabled: boolean;
}

export interface BlockDomainRequest {
  domain: string;
}

export interface SaveQuotaConfigRequest {
  monthlyQuotaGb: number;
  renewalDay: number;
  autoSwitchSurvival: boolean;
}

export interface UpdateMv3ConfigRequest {
  saveDataHeader?: boolean;
  blockAutoplay?: boolean;
  videoQualityCap?: VideoQualityCap;
}

// --- Backend API Response Schemas ---

export interface ApiMutationBase {
  ok: boolean;
  message?: string;
  snapshot?: DaemonSnapshot;
}

export interface SetModeResponse extends ApiMutationBase {
  mode: OperatingMode;
}

export interface SetAutoTrimResponse extends ApiMutationBase {
  autoTrim: boolean;
}

export interface TrimProcessResponse extends ApiMutationBase {
  pid: number;
  name: string;
  freedMb: number;
}

export interface SetEcoQosResponse extends ApiMutationBase {
  pid: number;
  name: string;
  isEcoQos: boolean;
}

export interface FreezeProcessResponse extends ApiMutationBase {
  pid: number;
  name: string;
  freedMb?: number;
}

export interface ResumeProcessResponse extends ApiMutationBase {
  pid: number;
  name: string;
}

export interface ToggleDnsResponse extends ApiMutationBase {
  enabled: boolean;
}

export interface BlockDomainResponse extends ApiMutationBase {
  domain: string;
}

export interface CleanTempResponse extends ApiMutationBase {
  freedMb: number;
  freeGb?: number;
  freePercent?: number;
}

export type SaveQuotaConfigResponse = ApiMutationBase;

export type UpdateMv3ConfigResponse = ApiMutationBase;

// --- UI Feedback & Async State Types ---

export type AsyncStatus = 'loading' | 'ready' | 'error';

export interface PendingActionsState {
  mode: boolean;
  autoTrim: boolean;
  dnsToggle: boolean;
  busyPid: number | null;
  cleaningTemp: boolean;
  savingQuota: boolean;
  blockingDomain: boolean;
  mv3: boolean;
}

export type ToastTone = 'cyan' | 'emerald' | 'violet' | 'rose';

export interface ToastItem {
  id: string;
  title: string;
  detail?: string;
  tone: ToastTone;
}
