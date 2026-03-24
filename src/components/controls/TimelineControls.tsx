import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Box, Slider, Typography, Paper, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { DynamicRange } from '../../services/api';

interface TimelineControlsProps {
    ranges: DynamicRange[];
    onRangeSelect: (range: DynamicRange) => void;
    currentRange: DynamicRange | null;
    isLoading: boolean;
}

export const TimelineControls: React.FC<TimelineControlsProps> = ({
    ranges,
    onRangeSelect,
    currentRange,
    isLoading
}) => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const sortedRanges = useMemo(() => [...ranges].sort((a, b) => a.begin - b.begin), [ranges]);
    const sliderRef = useRef<HTMLDivElement>(null);
    const [sliderValue, setSliderValue] = useState(0);
    const [tooltipContent, setTooltipContent] = useState<string>('');
    const [tooltipPosition, setTooltipPosition] = useState<{left: number, top: number} | null>(null);

    useEffect(() => {
        const index = currentRange
            ? sortedRanges.findIndex(r => r.begin === currentRange.begin && r.end === currentRange.end)
            : 0;
        setSliderValue(index >= 0 ? index : 0);
    }, [currentRange, sortedRanges]);

    useEffect(() => {
        if (sortedRanges.length > 0 && !currentRange) {
            onRangeSelect(sortedRanges[0]);
        }
    }, [sortedRanges, currentRange, onRangeSelect]);

    const handleSliderChange = (_event: Event, newValue: number | number[]) => {
        const value = Array.isArray(newValue) ? newValue[0] : newValue;
        if (sortedRanges[value] && !isLoading) {
            setSliderValue(value);
            onRangeSelect(sortedRanges[value]);
        }
    };

    // Keep latest values in refs so the keydown listener never captures stale state
    const sliderValueRef = useRef(sliderValue);
    sliderValueRef.current = sliderValue;
    const sortedRangesRef = useRef(sortedRanges);
    sortedRangesRef.current = sortedRanges;
    const isLoadingRef = useRef(isLoading);
    isLoadingRef.current = isLoading;
    const onRangeSelectRef = useRef(onRangeSelect);
    onRangeSelectRef.current = onRangeSelect;

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            // If the event originated from inside the slider container (e.g. the
            // MUI Slider thumb or its hidden <input>), MUI already handles arrow
            // key navigation — bail out to prevent double-stepping.
            if (sliderRef.current?.contains(event.target as Node)) return;
            if (isLoadingRef.current) return;
            const current = sliderValueRef.current;
            let newValue = current;

            if (event.key === 'ArrowLeft') {
                newValue = Math.max(0, current - 1);
            } else if (event.key === 'ArrowRight') {
                newValue = Math.min(sortedRangesRef.current.length - 1, current + 1);
            } else {
                return;
            }

            if (newValue !== current) {
                setSliderValue(newValue);
                onRangeSelectRef.current(sortedRangesRef.current[newValue]);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []); // Registered once — refs keep values current

    // Calculate which marks to display based on available space
    const marks = useMemo(() => {
        const maxMarks = Math.min(isMobile ? 5 : 10, sortedRanges.length);

        if (sortedRanges.length <= maxMarks) {
            return sortedRanges.map((range, index) => {
                const startThousand = Math.floor(range.begin / 1000) * 1000;
                const endThousand = Math.floor(range.end / 1000) * 1000;
                const hasThousandBlock = startThousand !== endThousand || range.begin === startThousand;
                return {
                    value: index,
                    label: hasThousandBlock ? endThousand.toLocaleString() : '',
                    isMilestone: hasThousandBlock
                };
            });
        }

        const stepSize = Math.ceil(sortedRanges.length / maxMarks);

        return sortedRanges.map((range, index) => {
            const startThousand = Math.floor(range.begin / 1000) * 1000;
            const endThousand = Math.floor(range.end / 1000) * 1000;
            const hasThousandBlock = startThousand !== endThousand || range.begin === startThousand;
            const shouldShowLabel =
                index === 0 ||
                index === sortedRanges.length - 1 ||
                index % stepSize === 0;
            return {
                value: index,
                label: (shouldShowLabel && hasThousandBlock) ? endThousand.toLocaleString() : '',
                isMilestone: hasThousandBlock
            };
        });
    }, [sortedRanges, isMobile]);

    // Handle hover over timeline
    const handleSliderHover = (event: React.MouseEvent) => {
        const sliderElement = sliderRef.current;
        if (!sliderElement) return;
        
        const rect = sliderElement.getBoundingClientRect();
        const relativeX = event.clientX - rect.left;
        const percentage = Math.min(Math.max(relativeX / rect.width, 0), 1);
        const index = Math.round(percentage * (sortedRanges.length - 1));
        
        if (sortedRanges[index]) {
            const range = sortedRanges[index];
            setTooltipContent(`${range.begin.toLocaleString()} - ${range.end.toLocaleString()}`);
            setTooltipPosition({
                left: event.clientX,
                top: event.clientY - 40
            });
        }
    };

    const handleSliderLeave = () => {
        setTooltipPosition(null);
    };

    return (
        <Paper
            elevation={1}
            sx={{
                position: 'absolute',
                bottom: isMobile ? 8 : 20,
                left: '50%',
                opacity: 0.8,
                transform: 'translateX(-50%)',
                width: isMobile ? 'calc(100% - 16px)' : '80%',
                maxWidth: 800,
                py: isMobile ? 1 : 2,
                px: isMobile ? 5 : 6,
                borderRadius: 2
            }}
        >
            <Typography sx={{ mb: 1, fontSize: isMobile ? '0.75rem' : undefined }}>
                {isLoading ? (
                    "Loading..."
                ) : currentRange ? (
                    `Block Range: ${currentRange.begin.toLocaleString()} - ${currentRange.end.toLocaleString()}`
                ) : (
                    'Select a block range'
                )}
            </Typography>

            <Box sx={{ 
                position: 'relative', 
                height: '64px', 
                display: 'flex', 
                flexDirection: 'column', 
                justifyContent: 'flex-start' 
            }}
            onMouseMove={handleSliderHover}
            onMouseLeave={handleSliderLeave}
            >
                <div ref={sliderRef}>
                    <Slider
                        value={sliderValue}
                        marks={marks}
                        min={0}
                        max={sortedRanges.length - 1}
                        step={null}
                        disabled={isLoading}
                        onChange={handleSliderChange}
                        valueLabelDisplay="auto"
                        valueLabelFormat={(index) => {
                            const range = sortedRanges[index];
                            return range ? `${range.begin.toLocaleString()} - ${range.end.toLocaleString()}` : '';
                        }}
                        sx={{
                            '& .MuiSlider-markLabel': {
                                marginTop: '20px',
                                fontSize: '0.625rem',
                                fontWeight: 'bold',
                                whiteSpace: 'nowrap',
                                userSelect: 'none',
                            }
                        }}
                    />
                </div>

                {marks.map((mark, index) => {
                    const position = (index / (marks.length - 1)) * 100;
                    return (
                        <Box
                            key={index}
                            sx={{
                                position: 'absolute',
                                left: `${position}%`,
                                top: '20px',
                                width: '2px',
                                height: mark.isMilestone ? '24px' : '8px',
                                bgcolor: 'primary.main',
                                opacity: 0.7,
                                transform: 'translateX(-50%)',
                                zIndex: 1
                            }}
                        />
                    );
                })}
                
                {tooltipPosition && (
                    <div
                        style={{
                            position: 'fixed',
                            left: tooltipPosition.left,
                            top: tooltipPosition.top,
                            backgroundColor: 'rgba(0, 0, 0, 0.8)',
                            color: 'white',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px',
                            pointerEvents: 'none',
                            zIndex: 1500,
                            transform: 'translateX(-50%)',
                        }}
                    >
                        {tooltipContent}
                    </div>
                )}
            </Box>
        </Paper>
    );
};