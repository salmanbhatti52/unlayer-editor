export type UnlayerDesign = Record<string, any>;

export interface UnlayerInitOptions {
  id?: string;                // container id
  projectId?: number;         // unlayer project id (if used)
  displayMode?: 'email' | 'popup';
  locale?: string;
  // ...allow any additional official options
  [key: string]: any;
}

export interface ToolFilters {
  whitelist?: string[];
  blacklist?: string[];
}

export interface ExportPayload {
  html: string;
  design: UnlayerDesign;
}