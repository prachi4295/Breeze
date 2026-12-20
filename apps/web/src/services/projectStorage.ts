import {
  chooseStorageHint,
  CURRENT_SIMULATOR_DOC_VERSION,
  fromJSON,
  migrateSimulatorDocument,
  toJSON,
  type CrochetGraph,
} from '@crochet-studio/shared';
import { apiRequest } from './httpClient';

/**
 * Storage interface for saving/loading 3D Crochet Simulator documents.
 * - Demo mode (VITE_DEMO_MODE=true): LocalStorageProjectStorage.
 * - AWS mode: AwsProjectStorage (routes large graphs > 300 KB to S3 via presigned URL;
 *   small graphs inline in DynamoDB).
 */

export interface ProjectStorage {
  readonly mode: 'demo_local' | 'aws';
  save(key: string, graph: CrochetGraph): Promise<void>;
  load(key: string): Promise<CrochetGraph | null>;
  clear(key: string): Promise<void>;
}

const PREFIX = 'crochet-studio:sim:';

export class LocalStorageProjectStorage implements ProjectStorage {
  readonly mode = 'demo_local' as const;

  async save(key: string, graph: CrochetGraph): Promise<void> {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(`${PREFIX}${key}`, toJSON(graph));
  }

  async load(key: string): Promise<CrochetGraph | null> {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(`${PREFIX}${key}`);
    if (!raw) return null;
    return fromJSON(raw);
  }

  async clear(key: string): Promise<void> {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(`${PREFIX}${key}`);
  }
}

export class AwsProjectStorage implements ProjectStorage {
  readonly mode = 'aws' as const;

  async save(key: string, graph: CrochetGraph): Promise<void> {
    const storageHint = chooseStorageHint({ graph });
    await apiRequest(`/projects/${encodeURIComponent(key)}/simulator`, {
      method: 'PUT',
      body: {
        docVersion: CURRENT_SIMULATOR_DOC_VERSION,
        projectId: key,
        storageHint,
        graph,
      },
    });
  }

  async load(key: string): Promise<CrochetGraph | null> {
    const raw = await apiRequest<unknown>(`/projects/${encodeURIComponent(key)}/simulator`, {
      method: 'GET',
    });
    if (!raw) return null;
    return migrateSimulatorDocument(raw, key).graph;
  }

  async clear(key: string): Promise<void> {
    await apiRequest(`/projects/${encodeURIComponent(key)}/simulator`, {
      method: 'DELETE',
    });
  }
}

export function createProjectStorage(demoMode: boolean): ProjectStorage {
  return demoMode ? new LocalStorageProjectStorage() : new AwsProjectStorage();
}
