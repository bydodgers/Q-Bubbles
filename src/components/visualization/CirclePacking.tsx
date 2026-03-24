import { useEffect, useLayoutEffect, useState, useRef, useCallback } from "react";
import { useTheme } from "@mui/material/styles";
import { Box, Button, IconButton, Paper, Tooltip } from "@mui/material";
import ZoomInIcon from "@mui/icons-material/ZoomIn";
import ZoomOutIcon from "@mui/icons-material/ZoomOut";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import * as d3 from "d3";
import { QortalNode, AddressDetails } from '../../types/qortal';
import { LIGHT_COLORS, DARK_COLORS } from "../../utils/balanceCategories";
import { hexToRgb } from '../../utils/colorUtils';
import { AddressBalance } from "../../services/api";
import { NodeDetailsCard } from "../details/NodeDetailsCard";

interface CirclePackingProps {
    width: number;
    height: number;
    data: QortalNode[];
    onToggleDrawer?: () => void;
    hoveredAddress?: string | null;
    selectedNode: QortalNode | null;
    setSelectedNode: (node: QortalNode | null) => void;
    handleNodeClick: (address: string, node?: QortalNode) => void;
    nodeDetails: AddressBalance | null;
    setNodeDetails: (details: AddressBalance | null) => void;
    addressDetails: Record<string, AddressDetails>;
}

const PADDING = 10;

const roleScaling: Record<string, number> = {
    'Dev Admin': 3,
    'Minter Admin': 2,
    'Minter': 1,
    'Legacy QORA': 1,
    'none': 1,
};

const calculateCircleSize = (node: QortalNode): number => {
    const balanceScale = Math.sqrt(node.balance);
    const roleBonus = roleScaling[node.role] ?? 1;
    const baseSize = 20;
    const scaleFactor = 10;
    return Math.max((balanceScale * scaleFactor) + (roleBonus * baseSize), baseSize);
};

export const CirclePacking = ({
    width,
    height,
    data,
    onToggleDrawer,
    hoveredAddress,
    selectedNode,
    setSelectedNode,
    handleNodeClick,
    nodeDetails,
    setNodeDetails,
    addressDetails,
}: CirclePackingProps) => {
    const theme = useTheme();
    const COLORS = theme.palette.mode === "light" ? LIGHT_COLORS : DARK_COLORS;

    const svgRef = useRef<SVGSVGElement>(null);
    const simRef = useRef<d3.Simulation<QortalNode, undefined> | null>(null);
    const rafRef = useRef<number | null>(null);
    const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
    const transformRef = useRef<d3.ZoomTransform>(d3.zoomIdentity);
    const isDragging = useRef(false);
    const hasDraggedRef = useRef(false);
    const dragNodeId = useRef<string | null>(null);

    const [positions, setPositions] = useState<Map<string, { x: number; y: number }>>(new Map());
    const [transform, setTransform] = useState<d3.ZoomTransform>(d3.zoomIdentity);
    const [tooltip, setTooltip] = useState<{ node: QortalNode; x: number; y: number } | null>(null);

    // Add pulse keyframe to document head once
    useEffect(() => {
        const id = 'qbubbles-pulse-style';
        if (!document.getElementById(id)) {
            const style = document.createElement('style');
            style.id = id;
            style.textContent = `
                @keyframes pulseAnimation {
                    0%   { transform: scale(1);   opacity: 1;   }
                    50%  { transform: scale(1.2); opacity: 0.8; }
                    100% { transform: scale(1);   opacity: 1;   }
                }
            `;
            document.head.appendChild(style);
        }
        return () => {
            document.getElementById('qbubbles-pulse-style')?.remove();
        };
    }, []);

    // Set up D3 zoom — once on mount
    useEffect(() => {
        if (!svgRef.current) return;

        const zoomBehavior = d3.zoom<SVGSVGElement, unknown>()
            .scaleExtent([0.1, 10])
            .filter(event => !isDragging.current && (event.type === 'wheel' || event.button === 0))
            .on("zoom", event => {
                transformRef.current = event.transform;
                setTransform(event.transform);
            });

        const initial = d3.zoomIdentity.translate(width / 2, height / 2).scale(0.25);
        d3.select(svgRef.current)
            .call(zoomBehavior)
            .call(zoomBehavior.transform, initial);

        transformRef.current = initial;
        setTransform(initial);
        zoomRef.current = zoomBehavior;

        const svgEl = svgRef.current;
        return () => {
            if (svgEl) d3.select(svgEl).on('.zoom', null);
        };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // useLayoutEffect fires synchronously after DOM mutations, before the browser
    // paints. setPositions inside it is flushed before the first frame, so the
    // browser never renders a frame where all nodes are at (0, 0).
    useLayoutEffect(() => {
        if (data.length === 0) {
            simRef.current?.stop();
            simRef.current = null;
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            setPositions(new Map());
            return;
        }

        simRef.current?.stop();
        if (rafRef.current) cancelAnimationFrame(rafRef.current);

        // Stop immediately after construction so we can set initial positions
        // before the first tick fires.
        const sim = d3.forceSimulation<QortalNode>(data)
            .force("charge", d3.forceManyBody<QortalNode>().strength(-200))
            .force("collide", d3.forceCollide<QortalNode>()
                .radius(d => calculateCircleSize(d) + PADDING)
                .strength(1)
                .iterations(10))
            .force("center", d3.forceCenter<QortalNode>(0, 0).strength(0.05))
            .force("x", d3.forceX(0).strength(0.05))
            .force("y", d3.forceY(0).strength(0.05))
            .velocityDecay(0.3)
            .alpha(1)
            .alphaDecay(0.01)
            .stop();

        // Override D3's compact default phyllotaxis (radius ≈ 10√i) with a
        // wider spread (radius ≈ 30√i) so nodes start visibly distributed
        // across the viewport rather than clumped at the centre.
        const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
        sim.nodes().forEach((node, i) => {
            node.x = 30 * Math.sqrt(0.5 + i) * Math.cos(GOLDEN_ANGLE * i);
            node.y = 30 * Math.sqrt(0.5 + i) * Math.sin(GOLDEN_ANGLE * i);
        });

        // Publish spread positions before the first paint.
        const initialMap = new Map<string, { x: number; y: number }>();
        sim.nodes().forEach(n => initialMap.set(n.id, { x: n.x ?? 0, y: n.y ?? 0 }));
        setPositions(initialMap);

        sim.on("tick", () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            rafRef.current = requestAnimationFrame(() => {
                const map = new Map<string, { x: number; y: number }>();
                sim.nodes().forEach(n => map.set(n.id, { x: n.x ?? 0, y: n.y ?? 0 }));
                setPositions(map);
            });
        });

        sim.restart();
        simRef.current = sim;

        return () => {
            sim.stop();
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        };
    }, [data]);

    // Zoom controls
    const zoomIn = useCallback(() => {
        if (!svgRef.current || !zoomRef.current) return;
        d3.select(svgRef.current).transition().duration(750)
            .call(zoomRef.current.scaleBy, 1.25);
    }, []);

    const zoomOut = useCallback(() => {
        if (!svgRef.current || !zoomRef.current) return;
        d3.select(svgRef.current).transition().duration(750)
            .call(zoomRef.current.scaleBy, 0.75);
    }, []);

    const resetZoom = useCallback(() => {
        if (!svgRef.current || !zoomRef.current) return;
        const t = d3.zoomIdentity.translate(width / 2, height / 2).scale(0.25);
        d3.select(svgRef.current).transition().duration(750)
            .call(zoomRef.current.transform, t);
    }, [width, height]);

    // Drag via pointer events (pointer capture routes move events to the node group)
    const handlePointerDown = useCallback((event: React.PointerEvent<SVGGElement>, node: QortalNode) => {
        event.stopPropagation();
        (event.currentTarget as SVGGElement).setPointerCapture(event.pointerId);
        isDragging.current = true;
        hasDraggedRef.current = false;
        dragNodeId.current = node.id;

        const simNode = simRef.current?.nodes().find(n => n.id === node.id);
        if (simNode && simRef.current) {
            const [sx, sy] = transformRef.current.invert([event.clientX, event.clientY]);
            simNode.fx = sx;
            simNode.fy = sy;
            simRef.current
                .force("charge", d3.forceManyBody<QortalNode>().strength(-50))
                .force("center", d3.forceCenter<QortalNode>(0, 0).strength(0.03))
                .force("x", d3.forceX(0).strength(0.03))
                .force("y", d3.forceY(0).strength(0.03))
                .alphaTarget(0.3)
                .restart();
        }
    }, []);

    const handlePointerMove = useCallback((event: React.PointerEvent<SVGGElement>) => {
        if (!isDragging.current || !dragNodeId.current) return;
        hasDraggedRef.current = true;
        setTooltip(null);

        const simNode = simRef.current?.nodes().find(n => n.id === dragNodeId.current);
        if (simNode && simRef.current) {
            const [sx, sy] = transformRef.current.invert([event.clientX, event.clientY]);
            simNode.fx = sx;
            simNode.fy = sy;
            simRef.current.alpha(0.3).restart();
        }
    }, []);

    const handlePointerUp = useCallback((_event: React.PointerEvent<SVGGElement>, node: QortalNode) => {
        if (!isDragging.current) return;
        isDragging.current = false;
        dragNodeId.current = null;

        const simNode = simRef.current?.nodes().find(n => n.id === node.id);
        if (simNode && simRef.current) {
            simNode.fx = null;
            simNode.fy = null;
            simRef.current
                .force("charge", d3.forceManyBody<QortalNode>().strength(-200))
                .force("center", d3.forceCenter<QortalNode>(0, 0).strength(0.05))
                .force("x", d3.forceX(0).strength(0.05))
                .force("y", d3.forceY(0).strength(0.05))
                .alphaTarget(0)
                .restart();
        }
    }, []);

    const handleClick = useCallback((_event: React.MouseEvent<SVGGElement>, node: QortalNode) => {
        if (hasDraggedRef.current) {
            hasDraggedRef.current = false;
            return;
        }
        setSelectedNode(node);
        handleNodeClick(node.address, node);
    }, [setSelectedNode, handleNodeClick]);

    const handleMouseEnter = useCallback((event: React.MouseEvent<SVGGElement>, node: QortalNode) => {
        if (isDragging.current) return;
        setTooltip({ node, x: event.clientX, y: event.clientY });
    }, []);

    const handleMouseMove = useCallback((event: React.MouseEvent<SVGGElement>) => {
        if (isDragging.current) return;
        setTooltip(t => t ? { ...t, x: event.clientX, y: event.clientY } : null);
    }, []);

    const handleMouseLeave = useCallback(() => {
        setTooltip(null);
    }, []);

    const transformString = `translate(${transform.x},${transform.y}) scale(${transform.k})`;

    return (
        <Box width="100%" height="100%" bgcolor="background.default" position="relative">
            {selectedNode && (
                <Box sx={{ position: "absolute", top: 64, left: 16, maxWidth: 480, zIndex: 10 }}>
                    <NodeDetailsCard
                        selectedNode={selectedNode}
                        nodeDetails={nodeDetails}
                        addressDetails={addressDetails}
                        setSelectedNode={setSelectedNode}
                        setNodeDetails={setNodeDetails}
                    />
                </Box>
            )}

            <svg
                ref={svgRef}
                style={{ width: '100%', height: '100%', display: 'block', cursor: 'default' }}
            >
                <g transform={transformString}>
                    {data.map(node => {
                        const pos = positions.get(node.id) ?? { x: 0, y: 0 };
                        const r = calculateCircleSize(node);
                        const color = COLORS[node.group];
                        const isHovered = hoveredAddress === node.address;
                        const isSelected = selectedNode?.address === node.address;
                        const label = (node.flags & 1) === 1
                            ? 'F'
                            : node.role === 'Dev Admin'
                                ? 'DA'
                                : node.role === 'Minter Admin'
                                    ? 'MA'
                                    : node.role === 'Legacy QORA'
                                        ? 'Q'
                                        : '';

                        return (
                            <g
                                key={node.id}
                                transform={`translate(${pos.x},${pos.y})`}
                                cursor="pointer"
                                onPointerDown={e => handlePointerDown(e, node)}
                                onPointerMove={handlePointerMove}
                                onPointerUp={e => handlePointerUp(e, node)}
                                onClick={e => handleClick(e, node)}
                                onMouseEnter={e => handleMouseEnter(e, node)}
                                onMouseMove={handleMouseMove}
                                onMouseLeave={handleMouseLeave}
                            >
                                {isHovered && (
                                    <circle
                                        r={r + 15}
                                        fill="none"
                                        stroke={theme.palette.primary.main}
                                        strokeWidth={2}
                                        opacity={0.7}
                                        pointerEvents="none"
                                        style={{ animation: 'pulseAnimation 1.5s infinite' }}
                                    />
                                )}
                                <circle
                                    r={r}
                                    fill={`rgba(${hexToRgb(color)}, 0.5)`}
                                    stroke={isSelected ? theme.palette.primary.main : color}
                                    strokeWidth={isHovered ? 6 : 4}
                                    style={{
                                        filter: isHovered
                                            ? 'brightness(130%) drop-shadow(0 0 6px rgba(0,0,0,0.5))'
                                            : undefined,
                                        transition: 'stroke-width 150ms ease, filter 150ms ease',
                                    }}
                                />
                                {label && (
                                    <text
                                        dy=".35em"
                                        fill={theme.palette.text.primary}
                                        fontSize={40}
                                        textAnchor="middle"
                                        pointerEvents="none"
                                    >
                                        {label}
                                    </text>
                                )}
                            </g>
                        );
                    })}
                </g>
            </svg>

            {tooltip && (() => {
                const { node, x, y } = tooltip;
                const tipWidth = 280;
                const tipHeight = 90;
                const adjustedX = x + 10 + tipWidth > window.innerWidth ? x - tipWidth - 10 : x + 10;
                const adjustedY = y - 10 - tipHeight < 0 ? y + 10 : y - 10 - tipHeight;
                return (
                    <div
                        style={{
                            position: 'fixed',
                            left: adjustedX,
                            top: adjustedY,
                            backgroundColor: theme.palette.background.paper,
                            color: theme.palette.text.primary,
                            padding: '8px 12px',
                            borderRadius: theme.shape.borderRadius,
                            fontSize: 12,
                            lineHeight: 1.6,
                            pointerEvents: 'none',
                            zIndex: 1000,
                            boxShadow: theme.shadows[4],
                            opacity: 0.95,
                            maxWidth: tipWidth,
                        }}
                    >
                        {addressDetails[node.address]?.name && (
                            <div>Name: {addressDetails[node.address].name}</div>
                        )}
                        <div>Role: {node.role}</div>
                        <div style={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
                            {node.address}
                        </div>
                        <div>Level: {node.level} (Tier {node.tier})</div>
                        <div>
                            Reward: {node.balance.toLocaleString(undefined, {
                                minimumFractionDigits: 8,
                                maximumFractionDigits: 8,
                            })} QORT
                        </div>
                    </div>
                );
            })()}

            {data.length > 0 && (
                <>
                    <Paper
                        elevation={3}
                        sx={{
                            position: 'absolute',
                            top: 16,
                            right: 16,
                            display: 'flex',
                            alignItems: 'center',
                            p: 1,
                            '@media (max-width: 600px)': { top: 10, right: 10 },
                        }}
                    >
                        <Button
                            onClick={onToggleDrawer}
                            size="small"
                            startIcon={<FormatListBulletedIcon />}
                            sx={{
                                textTransform: 'none',
                                color: 'text.primary',
                                '& .MuiButton-startIcon': { color: 'text.primary' },
                            }}
                        >
                            Address List
                        </Button>
                    </Paper>
                    <Paper
                        elevation={3}
                        sx={{
                            position: 'absolute',
                            top: 76,
                            right: 16,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 1,
                            p: 1,
                            '@media (max-width: 600px)': { top: 70, right: 10 },
                        }}
                    >
                        <Tooltip title="Zoom In" placement="left" arrow>
                            <IconButton onClick={zoomIn} size="small">
                                <ZoomInIcon />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Zoom Out" placement="left" arrow>
                            <IconButton onClick={zoomOut} size="small">
                                <ZoomOutIcon />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Reset Zoom" placement="left" arrow>
                            <IconButton onClick={resetZoom} size="small">
                                <RestartAltIcon />
                            </IconButton>
                        </Tooltip>
                    </Paper>
                </>
            )}
        </Box>
    );
};
