import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useQuery, useQueries, useQueryClient } from '@tanstack/react-query';
import { useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { HelpInfo } from './components/common/HelpInfo';
import { ThemeToggle } from './components/common/ThemeToggle';
import { VersionDisplay } from './components/common/Changelog';
import { CirclePacking } from './components/visualization/CirclePacking';
import { TimelineControls } from './components/controls/TimelineControls';
import { AddressDrawer } from './components/drawer/AddressDrawer';
import { QortalNode, AddressDetails } from './types/qortal';
import { determineGroup } from './utils/balanceCategories';
import {
  fetchDynamicRanges,
  fetchDynamicAmounts,
  fetchNodeDetails,
  fetchNamesByAddress,
  fetchAddressInfo,
  fetchRoles,
  generateThumbnailUrl,
  DynamicRange,
  levelToTier,
  AddressBalance,
} from './services/api';
import { useWindowSize } from './hooks/useWindowSize';
import { Box, CircularProgress, LinearProgress, Paper, Typography } from '@mui/material';

interface AppProps {
  themeMode: 'light' | 'dark';
  toggleTheme: () => void;
}

const App = ({ themeMode, toggleTheme }: AppProps) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { width: windowWidth, height: windowHeight } = useWindowSize();
  const queryClient = useQueryClient();

  const [currentRange, setCurrentRange] = useState<DynamicRange | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hoveredAddress, setHoveredAddress] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<QortalNode | null>(null);
  const [nodeDetails, setNodeDetails] = useState<AddressBalance | null>(null);

  // Fetch available block ranges once
  const { data: ranges = [], isLoading } = useQuery({
    queryKey: ['ranges'],
    queryFn: () => fetchDynamicRanges({ limit: 100 }),
    staleTime: Infinity,
  });

  // Auto-select the first range when ranges load
  useEffect(() => {
    if (ranges.length > 0 && !currentRange) {
      setCurrentRange(ranges[0]);
    }
  }, [ranges, currentRange]);

  // Fetch reward data for the selected range
  const { data: rewardData = [], isFetching: dataLoading } = useQuery({
    queryKey: ['amounts', currentRange?.begin, currentRange?.end],
    queryFn: () => fetchDynamicAmounts(currentRange!.begin, currentRange!.end),
    enabled: !!currentRange,
    staleTime: Infinity,
  });

  // Fetch registered names for every address in the current range
  const nameQueries = useQueries({
    queries: rewardData.map(addr => ({
      queryKey: ['names', addr.address],
      queryFn: () => fetchNamesByAddress(addr.address),
      staleTime: Infinity,
      retry: 3,
      retryDelay: (attempt: number) => Math.min(500 * 2 ** attempt, 8000),
    })),
  });

  // Fetch group roles once (shared cache key with AddressDrawer)
  const { data: roles } = useQuery({
    queryKey: ['roles'],
    queryFn: fetchRoles,
    staleTime: Infinity,
  });

  // Fetch address info (level / flags) for every address in the current range
  const addressInfoQueries = useQueries({
    queries: rewardData.map(addr => ({
      queryKey: ['addressInfo', addr.address],
      queryFn: () => fetchAddressInfo(addr.address),
      staleTime: Infinity,
      retry: 3,
      retryDelay: (attempt: number) => Math.min(500 * 2 ** attempt, 8000),
    })),
  });

  // Derive addressDetails (name + thumbnail) from nameQueries
  const addressDetails = useMemo<Record<string, AddressDetails>>(() => {
    return rewardData.reduce((acc, addr, i) => {
      const names = nameQueries[i]?.data ?? [];
      const firstName = names[0]?.name ?? null;
      acc[addr.address] = {
        name: firstName,
        thumbnail: firstName ? generateThumbnailUrl(firstName) : null,
      };
      return acc;
    }, {} as Record<string, AddressDetails>);
  }, [rewardData, nameQueries]);

  // True once every addressInfo query has settled AND roles are loaded.
  // Gating nodes on this gives CirclePacking one stable update with complete data,
  // rather than a stream of partial updates (which caused O(n²) re-fetching).
  const allInfoSettled = addressInfoQueries.length > 0 &&
    addressInfoQueries.every(q => q.isSuccess || q.isError) &&
    !!roles;

  // Keep a ref to the latest addressInfoQueries so the nodes memo doesn't depend
  // on the array reference (useQueries returns a new array on every render).
  // This prevents the simulation from restarting on unrelated state changes
  // (e.g. opening the drawer, clicking a node, setNodeDetails).
  const addressInfoQueriesRef = useRef(addressInfoQueries);
  addressInfoQueriesRef.current = addressInfoQueries;

  // Derive D3 nodes — only recomputes when data actually changes (range switch,
  // initial load settling, roles arriving). Unrelated re-renders are ignored.
  const nodes = useMemo<QortalNode[]>(() => {
    if (!allInfoSettled || !roles) return [];
    return rewardData.map((item, i) => {
      const info = addressInfoQueriesRef.current[i]?.data;
      const level = info?.level ?? 0;
      const tier = levelToTier(level);
      const addr = item.address;
      const role = roles.devAdmins.has(addr)
        ? 'Dev Admin'
        : roles.minterAdmins.has(addr)
          ? 'Minter Admin'
          : roles.minters.has(addr)
            ? 'Minter'
            : 'Legacy QORA';
      return {
        id: addr,
        address: addr,
        balance: parseFloat(item.amount),
        value: tier,
        tier,
        level,
        flags: info?.flags ?? 0,
        group: determineGroup(tier),
        role,
        x: undefined,
        y: undefined,
        fx: null,
        fy: null,
      } as QortalNode;
    });
  }, [allInfoSettled, roles, rewardData]); // addressInfoQueriesRef.current accessed via ref

  // useCallback keeps the reference stable across re-renders so the auto-select
  // useEffect in TimelineControls doesn't fire on every App re-render.
  const handleRangeSelect = useCallback((range: DynamicRange) => {
    setCurrentRange(range);
    setSelectedNode(null);
    setNodeDetails(null);
  }, []);

  const handleNodeClick = async (address: string, node?: QortalNode) => {
    try {
      const details = await queryClient.fetchQuery({
        queryKey: ['nodeDetails', address],
        queryFn: () => fetchNodeDetails(address),
        staleTime: 30_000,
      });
      setNodeDetails(details);

      if (node) {
        setSelectedNode(node);
      } else {
        const foundNode = nodes.find(n => n.address === address);
        if (foundNode) setSelectedNode(foundNode);
      }
    } catch (error) {
      console.error('Error fetching node details:', error);
    }
  };

  if (isLoading) {
    return (
      <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" height="100vh">
        <CircularProgress />
        <Box mt={2}>Loading block ranges...</Box>
      </Box>
    );
  }

  return (
    <Paper
      elevation={0}
      sx={{
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        position: 'relative',
        bgcolor: 'background.default',
      }}
    >
      <Box
        sx={{
          position: 'fixed',
          top: isMobile ? 8 : 16,
          left: isMobile ? 8 : 16,
          display: 'flex',
          alignItems: 'center',
          gap: isMobile ? 0.5 : 1,
          zIndex: 1300,
        }}
      >
        <HelpInfo />
        <ThemeToggle currentTheme={themeMode} onToggleTheme={toggleTheme} />
        <VersionDisplay />
      </Box>

      {/* Loading overlay — sits on top of CirclePacking so the component stays
          mounted across range changes and preserves its zoom/pan state. */}
      {(dataLoading || (rewardData.length > 0 && !allInfoSettled)) && (
        <Box
          display="flex" flexDirection="column" alignItems="center"
          justifyContent="center" gap={2}
          sx={{
            position: 'absolute', inset: 0, zIndex: 5,
            bgcolor: 'background.default',
          }}
        >
          <CircularProgress />
          {dataLoading ? (
            <Typography variant="body2" color="text.secondary">Fetching reward data...</Typography>
          ) : (() => {
            const settled = addressInfoQueriesRef.current.filter(q => q.isSuccess || q.isError).length;
            const total = addressInfoQueriesRef.current.length;
            const pct = total > 0 ? Math.round((settled / total) * 100) : 0;
            return (
              <Box width={300} display="flex" flexDirection="column" gap={1}>
                <Typography variant="body2" color="text.secondary" textAlign="center">
                  Loading address data ({settled} / {total})
                </Typography>
                <LinearProgress variant="determinate" value={pct} sx={{ borderRadius: 1 }} />
              </Box>
            );
          })()}
        </Box>
      )}

      {/* Empty range message */}
      {!dataLoading && allInfoSettled && rewardData.length === 0 && (
        <Box
          display="flex" flexDirection="column" alignItems="center"
          justifyContent="center" height="80vh" bgcolor="background.default"
        >
          <Typography variant="h6">No balance changes in this block range</Typography>
          {currentRange && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              Range: {currentRange.begin.toLocaleString()} - {currentRange.end.toLocaleString()}
            </Typography>
          )}
        </Box>
      )}

      {/* CirclePacking stays mounted after initial load so zoom/pan is preserved
          across range changes. data=[] during loading stops the simulation cleanly. */}
      <CirclePacking
        width={windowWidth - (drawerOpen && !isMobile ? 400 : 0)}
        height={windowHeight}
        data={nodes}
        onToggleDrawer={() => setDrawerOpen(true)}
        hoveredAddress={hoveredAddress}
        selectedNode={selectedNode}
        setSelectedNode={setSelectedNode}
        handleNodeClick={handleNodeClick}
        nodeDetails={nodeDetails}
        setNodeDetails={setNodeDetails}
        addressDetails={addressDetails}
      />

      {ranges.length > 0 && (
        <TimelineControls
          ranges={ranges}
          onRangeSelect={handleRangeSelect}
          currentRange={currentRange}
          isLoading={dataLoading}
        />
      )}

      <AddressDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        addresses={rewardData}
        onAddressHover={setHoveredAddress}
        onAddressClick={(address) => {
          const node = nodes.find(n => n.address === address);
          if (node) handleNodeClick(address, node);
        }}
      />
    </Paper>
  );
};

export default App;
