export const CHANGELOG = `# Changelog
All notable changes to this project will be documented in this file.

## [2.1.0] - 2026-03-24
### Added
- Circle labels for Dev Admins (DA) and Minter Admins (MA)

### Changed
- Addresses outside of the Dev Admin and Minter groups are now identified as Legacy QORA — these addresses receive payouts from a pre-Qortal QORA balance and are labelled Q on their circle
- Address drawer summary updated to show Legacy QORA address count

## [2.0.0] - 2026-03-23
### Changed
- **D3/React separation**: D3 is now used exclusively for force simulation physics; React renders all SVG elements declaratively — no more D3 DOM manipulation
- CirclePacking no longer makes its own API calls; all data (roles, levels, flags) is resolved upstream in App and passed in via props, eliminating duplicate requests
- Hover highlight and tooltip are now React state — no more D3 selections for visual updates
- Drag implemented via pointer events with coordinate inversion through the zoom transform
- Dark mode is now the default theme on first load

### Fixed
- ERR_INSUFFICIENT_RESOURCES errors causing incorrect circle colours: split concurrency limiter into two priority lanes — addressInfo (20 concurrent, high priority) and names (5 concurrent)
- Slow initial load: allInfoSettled gate ensures CirclePacking receives one stable data update only after all address queries have settled, rather than incremental updates during query settling
- Progress bar with address count (n / total) shown while address data loads
- Arrow key timeline navigation: stale closure in keydown handler replaced with refs pattern so keys step one range at a time correctly; also fixed double-step when the slider has keyboard focus

### Removed
- Module-level addressInfoCache and rolesCache from api.ts — TanStack Query is the single source of truth for all cached data

## [1.3.0] - 2026-03-23
### Changed
- Migrated all data fetching to TanStack Query (React Query)
- Address names, address info, block ranges, and reward amounts are now managed by a shared query cache — no redundant network requests between components
- AddressDrawer role counts and name lookups are now fully reactive (no manual useState/useEffect)
- Removed manual namesCache from API layer — TanStack Query handles this
- handleNodeClick simplified: names are pre-fetched in parallel during range loading, so they are usually available by the time a node is clicked

### Performance
- useQueries for per-address fetching runs requests in parallel and deduplicates automatically
- Switching back to a previously viewed block range is now instant (staleTime: Infinity on historical data)
- Role counts recompute synchronously via useMemo instead of triggering async re-fetches on every filter change

## [1.2.6] - 2026-03-23
### Changed
- Removed react-router-dom dependency (was unused — no routes in the app)
- Visualization width and height now respond to window resize via a useWindowSize hook
- Eliminated all \`any\` types: selectedNode, nodeDetails, and CirclePacking props are now fully typed

## [1.2.5] - 2026-03-23
### Added
- Mobile responsiveness: address drawer opens as a full-screen overlay on small screens
- Mobile responsiveness: timeline controls adapt to narrow viewports with reduced padding and fewer labels
- Mobile responsiveness: header controls use tighter spacing on small screens

### Changed
- Address drawer uses MUI temporary variant on mobile (tap outside to dismiss)
- Timeline marks calculation is now memoized for better render performance
- Sorted ranges in timeline also memoized

### Performance
- API response caching for address names, address info/tier, and group roles — eliminates redundant network calls across components and filter interactions

## [1.2.4] - 2025-05-07
### Changed
- Enhanced timeline control to reduce label overlap with many recordings
- Improved timeline readability with adaptive labels and spacing
- Added hover tooltips for precise block range identification
- Optimized timeline markers for better visibility

## [1.2.3] - 2025-01-27
### Added
- Reward recipient breakdown in address drawer showing distribution across Dev Admins, Minters, Minter Admins, and Unknown addresses
- Dynamic updating of recipient breakdown when filtering addresses

## [1.2.2] - 2025-01-27
### Added
- "?" label on circles for addresses not in Dev Admin or Minter groups
### Changed
- Updated role system to identify addresses outside expected groups

## [1.2.1] - 2025-01-27
### Added
- Changelog feature accessible via version number
- Interactive version display with tooltip

## [1.2.0] - 2025-01-26
### Added
- Founder identification with "F" label on circles for founder addresses
- Address flags data integration

### Changed
- Updated node data structure to include founder status
- Modified circle text display logic

### Removed
- Unused fetchAddressTier import

## [1.1.4] - 2025-01-26
### Added
- Version number display in the interface
- Enhanced tooltip with:
    - Registered names display
    - Group role information
    - Improved opacity for better readability

### Changed
- Refined calculate circle size function for better visual scaling
- Improved UI component transparency:
    - Applied consistent opacity to tooltip, timeline, and node details card
    - Updated circle color palette for better contrast

## [1.1.3] - 2025-01-21
### Added
- Interactive node selection:
    - Added pulsing highlight effect on circles when hovering over corresponding addresses in drawer
    - Synchronized node selection behavior between drawer addresses and circle clicks
- Enhanced Node Details card:
    - Improved display of names and thumbnails
    - Added distinction between "Current Balance" (total QORT) and "Reward Amount" (QORT per 1000 blocks)
- Improved tooltip clarity:
    - Renamed "Balance" to "Reward" for better accuracy in hover tooltip

## [1.1.2] - 2025-01-21

## [1.1.1] - 2025-01-13

## [1.1.0] - 2025-01-13

`;