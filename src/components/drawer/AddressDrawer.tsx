import React, { useState, useMemo } from 'react';
import { styled, useTheme } from '@mui/material/styles';
import {
    Avatar,
    Drawer,
    IconButton,
    TextField,
    List,
    ListItem,
    ListItemAvatar,
    ListItemText,
    Box,
    Typography,
    Divider,
    InputAdornment,
    Paper,
    useMediaQuery
} from '@mui/material';
import { AddressDetails } from '../../types/qortal';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import { fetchNamesByAddress, generateThumbnailUrl, DynamicAmount, fetchRoles } from '../../services/api';
import { useQuery, useQueries } from '@tanstack/react-query';

const DRAWER_WIDTH = 400;

interface AddressDrawerProps {
    open: boolean;
    onClose: () => void;
    addresses: DynamicAmount[];
    onAddressHover: (address: string | null) => void;
    onAddressClick: (address: string) => void;
}

const DrawerHeader = styled('div')(({ theme }) => ({
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(0, 1),
    justifyContent: 'flex-start',
    minHeight: '64px'
}));

export const AddressDrawer: React.FC<AddressDrawerProps> = ({
    open,
    onClose,
    addresses,
    onAddressHover,
    onAddressClick
}) => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const drawerWidth = isMobile ? '100%' : DRAWER_WIDTH;
    const [searchTerm, setSearchTerm] = useState('');
    const [isMouseInDrawer, setIsMouseInDrawer] = useState(false);

    // Fetch names for all addresses — shares cache with App.tsx queries (same query keys)
    const nameQueries = useQueries({
        queries: addresses.map(addr => ({
            queryKey: ['names', addr.address],
            queryFn: () => fetchNamesByAddress(addr.address),
            staleTime: Infinity,
            retry: 3,
            retryDelay: (attempt: number) => Math.min(500 * 2 ** attempt, 8000),
        })),
    });

    const addressDetails = useMemo<Record<string, AddressDetails>>(() => {
        return addresses.reduce((acc, addr, i) => {
            const names = nameQueries[i]?.data ?? [];
            const firstName = names[0]?.name ?? null;
            acc[addr.address] = {
                name: firstName,
                thumbnail: firstName ? generateThumbnailUrl(firstName) : null,
            };
            return acc;
        }, {} as Record<string, AddressDetails>);
    }, [addresses, nameQueries]);

    // Fetch group roles once — shares cache with any other component using ['roles']
    const { data: roles } = useQuery({
        queryKey: ['roles'],
        queryFn: fetchRoles,
        staleTime: Infinity,
    });

    const sortedAddresses = useMemo(() =>
        [...addresses].sort((a, b) =>
            parseFloat(b.amount) - parseFloat(a.amount)
        ), [addresses]
    );

    const filteredAddresses = useMemo(() => {
        return sortedAddresses.filter((addr) => {
            const addressMatch = addr.address.toLowerCase().includes(searchTerm.toLowerCase());
            const amountMatch = addr.amount.toString().includes(searchTerm);
            const nameMatch =
                addressDetails[addr.address]?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false;
            return addressMatch || amountMatch || nameMatch;
        });
    }, [sortedAddresses, searchTerm, addressDetails]);

    const { devAdminCount, minterCount, minterAdminCount, unknownCount } = useMemo(() => {
        if (!roles) return { devAdminCount: 0, minterCount: 0, minterAdminCount: 0, unknownCount: 0 };
        return {
            devAdminCount: filteredAddresses.filter(a => roles.devAdmins.has(a.address)).length,
            minterCount: filteredAddresses.filter(a => roles.minters.has(a.address)).length,
            minterAdminCount: filteredAddresses.filter(a => roles.minterAdmins.has(a.address)).length,
            unknownCount: filteredAddresses.filter(a =>
                !roles.devAdmins.has(a.address) && !roles.minters.has(a.address)
            ).length,
        };
    }, [filteredAddresses, roles]);

    return (
        <Drawer
            sx={{
                width: drawerWidth,
                flexShrink: 0,
                ...(isMobile && { zIndex: 1400 }),
                '& .MuiDrawer-paper': {
                    width: drawerWidth,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'auto',
                }
            }}
            variant={isMobile ? 'temporary' : 'persistent'}
            anchor="right"
            open={open}
            onClose={onClose}
            onMouseEnter={() => setIsMouseInDrawer(true)}
            onMouseLeave={() => {
                setIsMouseInDrawer(false);
                onAddressHover(null);
            }}
        >
            <DrawerHeader>
                <IconButton onClick={onClose}>
                    <ChevronRightIcon />
                </IconButton>
                <Typography variant="h6" sx={{ ml: 2 }}>
                    Addresses ({filteredAddresses.length})
                </Typography>
            </DrawerHeader>

            <Divider />

            <Box sx={{ px: 2, py: 1, backgroundColor: 'action.hover' }}>
                <Typography variant="body2" color="text.secondary">
                    {`${devAdminCount} Dev Admin${devAdminCount !== 1 ? 's' : ''}, 
                      ${minterCount} Minter${minterCount !== 1 ? 's' : ''} 
                      (including ${minterAdminCount} Minter Admin${minterAdminCount !== 1 ? 's' : ''}), 
                      and ${unknownCount} Legacy QORA address${unknownCount !== 1 ? 'es' : ''}`}
                </Typography>
            </Box>

            <Box sx={{ p: 2 }}>
                <TextField
                    fullWidth
                    placeholder="Search by address or amount"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    variant="outlined"
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon />
                            </InputAdornment>
                        ),
                        endAdornment: searchTerm && (
                            <InputAdornment position="end">
                                <IconButton
                                    size="small"
                                    onClick={() => setSearchTerm('')}
                                >
                                    <ClearIcon />
                                </IconButton>
                            </InputAdornment>
                        )
                    }}
                />
            </Box>

            <Paper
                sx={{
                    flex: 1,
                    maxHeight: 'calc(100vh - 128px)',
                    overflow: 'scroll',
                    '&::-webkit-scrollbar': {
                        width: '8px',
                    },
                    '&::-webkit-scrollbar-thumb': {
                        borderRadius: '4px',
                    },
                }}
                elevation={0}
            >
                <List disablePadding>
                    {filteredAddresses.map((addr) => (
                        <ListItem
                            key={addr.address}
                            divider
                            onMouseEnter={() => {
                                if (isMouseInDrawer) {
                                    onAddressHover(addr.address);
                                }
                            }}
                            onClick={() => onAddressClick(addr.address)}
                            sx={{
                                cursor: 'pointer',
                                '&:hover': {
                                    backgroundColor: 'action.hover'
                                }
                            }}
                        >
                            <ListItemAvatar>
                                <Avatar
                                    src={addressDetails[addr.address]?.thumbnail || undefined}
                                    sx={{ bgcolor: theme.palette.custom.avatar }} />
                            </ListItemAvatar>
                            <ListItemText
                                primary={
                                    <Typography sx={{ fontFamily: 'monospace', fontSize: '14px' }}>
                                        {addr.address}
                                    </Typography>
                                }
                                secondary={
                                    <Typography variant="body2">
                                        {addressDetails[addr.address]?.name || 'Unknown Name'} ({parseFloat(addr.amount).toLocaleString(undefined, { minimumFractionDigits: 8, maximumFractionDigits: 8 })} QORT)
                                    </Typography>
                                }
                            />
                        </ListItem>
                    ))}
                </List>

            </Paper>
        </Drawer>
    );
};
