export interface GoScanResult {
  id: string;
  target: string;
  startTime: Date;
  endTime?: Date;
  duration?: number;
  hosts: GoScanHost[];
  status: 'running' | 'completed' | 'stopped' | 'error';
  progress: number;
  error?: string;
}

export interface GoScanHost {
  ip: string;
  hostname?: string;
  ports: GoScanPort[];
  os?: string;
  timestamp: Date;
}

export interface GoScanPort {
  port: number;
  state: 'open' | 'closed' | 'filtered';
  service?: string;
  version?: string;
  banner?: string;
}

export interface GoScanOptions {
  target: string;
  ports?: string;
  threads?: number;
  timeout?: number;
  ping?: boolean;
  serviceDetection?: boolean;
  osDetection?: boolean;
  verbose?: boolean;
}

