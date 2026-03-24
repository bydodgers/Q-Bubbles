import React, { useState } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Box,
    Tooltip
} from "@mui/material";
import ChangeHistoryIcon from '@mui/icons-material/ChangeHistory';
import ReactMarkdown from 'react-markdown';
import { CHANGELOG } from '../../constants/changelog';

export const VersionDisplay: React.FC = () => {
    const [changelogOpen, setChangelogOpen] = useState(false);
    const currentVersion = "2.1.0";

    return (
        <>
            <Tooltip title="Click version to view changelog" arrow>
                <Button
                    onClick={() => setChangelogOpen(true)}
                    size="small"
                    sx={{
                        minWidth: 0,
                        padding: '4px',
                        color: 'text.primary',
                        opacity: 0.7,
                        '&:hover': {
                            opacity: 1,
                            backgroundColor: 'action.hover'
                        }
                    }}
                >
                    v{currentVersion}
                </Button>
            </Tooltip>

            <Dialog
                open={changelogOpen}
                onClose={() => setChangelogOpen(false)}
                scroll="paper"
                maxWidth="md"
                fullWidth
            >
                <DialogTitle>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <ChangeHistoryIcon />
                        Changelog
                    </Box>
                </DialogTitle>
                <DialogContent dividers>
                    <Box sx={{ 
                        '& h1': { mt: 0 },
                        '& h2': { mt: 3, mb: 2, color: 'primary.main' },
                        '& h3': { mt: 2, mb: 1, color: 'secondary.main' },
                        '& ul': { mt: 1, mb: 1 },
                        '& li': { mb: 0.5 },
                        '& a': { color: 'primary.main' }
                    }}>
                        <ReactMarkdown>{CHANGELOG}</ReactMarkdown>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setChangelogOpen(false)}>Close</Button>
                </DialogActions>
            </Dialog>
        </>
    );
};