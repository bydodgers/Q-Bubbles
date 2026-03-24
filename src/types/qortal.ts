import { SimulationNodeDatum } from 'd3-force';

export interface QortalNode extends SimulationNodeDatum {
  id: string;
  address: string;
  balance: number;
  value: number;
  tier: number;
  level: number;
  group: ColorCategory;
  flags: number;
  x?: number;
  y?: number;
  fx?: number | null;
  fy?: number | null;
  role: GroupRole;
}

export interface QortalLink {
  source: QortalNode;
  target: QortalNode;
  value: number;
}

export interface AddressDetails {
  name?: string | null;
  thumbnail?: string | null;
}

export type ColorCategory =
  | 'whale'
  | 'large'
  | 'medium'
  | 'small'
  | 'tiny'
  | 'minimal'
  | 'micro';


export const GROUPS = {
  DEV_ADMIN: 1,
  MINTER: 694
} as const;

export type GroupRole = 'Dev Admin' | 'Minter Admin' | 'Minter' | 'Legacy QORA' | 'none';