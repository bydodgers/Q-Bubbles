import { GROUPS } from '../types/qortal';
import { createConcurrencyLimiter } from '../utils/concurrencyLimiter';

// Two separate limiters so name lookups never block address info fetches.
// addressInfo determines circle colours — high priority, more concurrency.
// names are secondary (tooltips / drawer labels) — lower concurrency.
const addressInfoLimit = createConcurrencyLimiter(20);
const namesLimit = createConcurrencyLimiter(5);


export interface AddressBalance {
  address: string;
  assetId: number;
  balance: string;
  height?: number;
  assetName: string;
}

export interface DynamicRange {
  begin: number;
  end: number;
}

export interface DynamicAmount {
  address: string;
  amount: string;
}

export interface NameRecord {
  name: string;
  owner: string;
}

interface FetchOptions {
  limit?: number;
  offset?: number;
}

// Fetch names owned by an address
export const fetchNamesByAddress = async (address: string): Promise<NameRecord[]> => {
  return namesLimit(async () => {
    const response = await fetch(`/names/address/${address}?limit=0`);
    if (!response.ok) {
      throw new Error(`Failed to fetch names for address ${address}: ${response.status}`);
    }
    return response.json();
  });
};

// Generate thumbnail URL for a name
export const generateThumbnailUrl = (name: string): string => {
  return `/arbitrary/THUMBNAIL/${name}/qortal_avatar`;
};

// Fetch all recorded ranges
export const fetchDynamicRanges = async ({ limit = 100, offset = 0 }: FetchOptions = {}): Promise<DynamicRange[]> => {
  try {
    const response = await fetch(
      `/assets/balancedynamicranges?offset=${offset}&limit=${limit}&reverse=true`
    );
    if (!response.ok) {
      throw new Error(`Failed to fetch dynamic ranges: ${response.status}`);
    }
    const data: DynamicRange[] = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching dynamic ranges:', error);
    return [];
  }
};

// Fetch balance changes for a specific range
export const fetchDynamicAmounts = async (
  begin: number,
  end: number,
  { limit = 500, offset = 0 }: FetchOptions = {}
): Promise<DynamicAmount[]> => {
  try {
    const response = await fetch(
      `/assets/balancedynamicamounts/${begin}/${end}?offset=${offset}&limit=${limit}`
    );
    if (!response.ok) {
      throw new Error(`Failed to fetch dynamic amounts: ${response.status}`);
    }
    const data: DynamicAmount[] = await response.json();
    return data;
  } catch (error) {
    console.error(`Error fetching dynamic amounts for range ${begin}-${end}:`, error);
    return [];
  }
};

// Original node details fetching function
export const fetchNodeDetails = async (address: string): Promise<AddressBalance | null> => {
  try {
    const response = await fetch(
      `/assets/balances?address=${address}&assetid=0&limit=1`
    );
    if (!response.ok) {
      throw new Error(`Failed to fetch details for address: ${response.status}`);
    }
    const data: AddressBalance[] = await response.json();
    return data.length > 0 ? data[0] : null;
  } catch (error) {
    console.error(`Error fetching details for address: ${address}`, error);
    return null;
  }
};

export interface AddressInfo {
  address: string;
  level: number;
  blocksMinted: number;
  blocksMintedAdjustment: number;
  flags: number;
}

export const fetchAddressInfo = async (address: string): Promise<AddressInfo | null> => {
  return addressInfoLimit(async () => {
    const response = await fetch(`/addresses/${address}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch info for address ${address}: ${response.status}`);
    }
    return response.json() as Promise<AddressInfo>;
  });
};

// Helper function to convert level to tier
export const levelToTier = (level: number): number => {
  if (level === 0) return 0;
  if (level <= 2) return 1;
  if (level <= 4) return 2;
  if (level <= 6) return 3;
  if (level <= 8) return 4;
  return 5;
};


interface GroupMember {
  member: string;
  joined: number;
  isAdmin: boolean;
}

interface GroupMembers {
  memberCount: number;
  adminCount: number;
  members: GroupMember[];
}

const fetchGroupMembers = async (groupId: number): Promise<GroupMembers> => {
  try {
    const response = await fetch(`/groups/members/${groupId}?limit=0`);
    if (!response.ok) {
      throw new Error(`Failed to fetch group ${groupId} members: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error(`Error fetching group ${groupId} members:`, error);
    return { memberCount: 0, adminCount: 0, members: [] };
  }
};

export const fetchRoles = async () => {
  const [devAdmins, allMinters] = await Promise.all([
    fetchGroupMembers(GROUPS.DEV_ADMIN),
    fetchGroupMembers(GROUPS.MINTER),
  ]);

  const minterAdmins = new Set(
    allMinters.members
      .filter(m => m.isAdmin)
      .map(m => m.member)
  );

  return {
    devAdmins: new Set(devAdmins.members.map(m => m.member)),
    minters: new Set(allMinters.members.map(m => m.member)),
    minterAdmins,
  };
};