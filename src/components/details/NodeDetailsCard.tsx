import React from 'react';
import {
    Avatar,
    Card,
    CardContent,
    CardHeader,
    IconButton,
    List,
    ListItem,
    ListItemAvatar,
    ListItemText,
    Typography,
} from '@mui/material';
import { AddressDetails, QortalNode } from '../../types/qortal';
import { AddressBalance } from '../../services/api';
import CloseIcon from '@mui/icons-material/Close';

interface NodeDetailsCardProps {
    selectedNode: QortalNode;
    nodeDetails: AddressBalance | null;
    addressDetails: Record<string, AddressDetails>;
    setSelectedNode: (node: QortalNode | null) => void;
    setNodeDetails: (details: AddressBalance | null) => void;
}

export const NodeDetailsCard: React.FC<NodeDetailsCardProps> = ({
    selectedNode,
    nodeDetails,
    addressDetails,
    setSelectedNode,
    setNodeDetails,
}) => {
    const currentDetails = addressDetails[selectedNode.address] || {};

    return (
        <Card sx={{
            opacity: 0.8
        }}>
            <CardHeader
                title={
                    <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                        Address Details
                    </Typography>
                }
                action={
                    <IconButton
                        aria-label="close"
                        onClick={() => {
                            setSelectedNode(null);
                            setNodeDetails(null);
                        }}
                    >
                        <CloseIcon />
                    </IconButton>
                }
            />
            <CardContent>
                <List disablePadding>
                    <ListItem
                        sx={{
                            alignItems: 'center',
                            paddingLeft: 0,
                        }}
                    >
                        <ListItemAvatar
                            sx={{
                                minWidth: 'auto',
                                marginRight: 1.5,
                            }}
                        >
                            <Avatar src={currentDetails.thumbnail || undefined} />
                        </ListItemAvatar>
                        <ListItemText
                            primary={
                                <Typography
                                    sx={{ fontFamily: 'monospace', fontSize: '14px', wordBreak: 'break-word' }}
                                >
                                    {selectedNode.address}
                                </Typography>
                            }
                            secondary={currentDetails.name || 'Unknown Name'}
                            sx={{
                                margin: 0,
                            }}
                        />
                    </ListItem>
                </List>
                {nodeDetails ? (
                    <>
                        <Typography variant="body2" sx={{ mb: 1 }}>
                            <strong>Level:</strong> {selectedNode.level} (Tier {selectedNode.tier})
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 1 }}>
                            <strong>Reward Amount:</strong>{' '}
                            {selectedNode.balance.toLocaleString(undefined, { minimumFractionDigits: 8, maximumFractionDigits: 8 })} QORT
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 1 }}>
                            <strong>Current Balance:</strong>{' '}
                            {parseFloat(nodeDetails.balance).toLocaleString(undefined, { minimumFractionDigits: 8, maximumFractionDigits: 8 })} {nodeDetails.assetName}
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 1 }}>
                            <strong>Asset ID:</strong> {nodeDetails.assetId}
                        </Typography>
                        {nodeDetails.height && (
                            <Typography variant="body2">
                                <strong>Height:</strong> {nodeDetails.height}
                            </Typography>
                        )}
                    </>
                ) : (
                    <Typography variant="body2">Loading address details...</Typography>
                )}
            </CardContent>
        </Card>
    );
};
