import {
  CROCHET_GRAPH_VERSION,
  CrochetGraphSchema,
  CrochetTopologyError,
  validateGraph,
  type CrochetGraph,
} from './graph.js';

/**
 * Versioned JSON serialisation and deserialisation with Zod validation
 * and full topology invariant verification.
 */

export function toJSON(graph: CrochetGraph): string {
  validateGraph(graph);
  return JSON.stringify(graph);
}

export function fromJSON(json: string): CrochetGraph {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new CrochetTopologyError('Invalid JSON string.');
  }

  if (typeof raw !== 'object' || raw === null || !('version' in raw)) {
    throw new CrochetTopologyError('Serialized graph is missing required "version" field.');
  }

  const version = (raw as { version: unknown }).version;
  if (version !== CROCHET_GRAPH_VERSION) {
    throw new CrochetTopologyError(
      `Unsupported CrochetGraph version "${String(version)}". Expected ${CROCHET_GRAPH_VERSION}.`,
    );
  }

  const parsed = CrochetGraphSchema.safeParse(raw);
  if (!parsed.success) {
    throw new CrochetTopologyError(
      `Invalid CrochetGraph JSON: ${parsed.error.issues.map((i) => i.message).join('; ')}`,
    );
  }

  validateGraph(parsed.data);
  return parsed.data;
}
