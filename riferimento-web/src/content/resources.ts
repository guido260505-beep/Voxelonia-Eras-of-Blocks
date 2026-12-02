import type { NodeKind, ResourceKind, Stock } from '../sim/types';

export const RESOURCE_KINDS: ResourceKind[] = ['wood', 'stone', 'food'];

export const RESOURCES: Record<ResourceKind, { name: string }> = {
  wood: { name: 'Wood' },
  stone: { name: 'Stone' },
  food: { name: 'Food' },
};

export interface NodeSpec {
  name: string;
  resource: ResourceKind;
  /** Units of resource in a fresh node. */
  amount: number;
}

export const NODES: Record<NodeKind, NodeSpec> = {
  tree: { name: 'Fir', resource: 'wood', amount: 40 },
  rock: { name: 'Rock', resource: 'stone', amount: 60 },
  bush: { name: 'Berry bush', resource: 'food', amount: 25 },
};

export function emptyStock(): Stock {
  return { wood: 0, stone: 0, food: 0 };
}
