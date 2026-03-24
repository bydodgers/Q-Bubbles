import React, { useState } from 'react';
import {
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions,
    Button,
    Typography,
    Paper,
    Tooltip
} from "@mui/material";
import HelpIcon from '@mui/icons-material/Help';

export const HelpInfo: React.FC = () => {
    const [infoOpen, setInfoOpen] = useState(false);

    return (
        <>
            <Tooltip title="WTF?" arrow>
                <IconButton
                    onClick={() => setInfoOpen(true)}
                    // size="small"
                    sx={{
                        // position: 'fixed',
                        // top: 16,
                        // left: 16,
                        // zIndex: 1300,
                    }}
                >
                    <HelpIcon />
                </IconButton>
            </Tooltip>

            <Dialog
                open={infoOpen}
                onClose={() => setInfoOpen(false)}
                maxWidth="md"
            >
                <DialogTitle>
                    WTF is Q-Bubbles? 🤔
                </DialogTitle>
                <DialogContent>
                    {/* Introduction */}
                    <DialogContentText sx={{ mb: 3 }}>
                        Q-Bubbles visualizes QORT reward distributions by tracking balance changes during distribution periods.
                    </DialogContentText>

                    {/* Requirements Section */}
                    <Typography variant="h6" sx={{ mb: 2 }}>
                        Requirements
                    </Typography>
                    <DialogContentText sx={{ mb: 3 }}>
                        To see reward distributions, you need:
                        <ul>
                            <li>Qortal build version 5e145de or c71f5fa (or newer with balance recorder)</li>
                            <li>
                                Balance recorder enabled in your settings.json:
                                <Paper
                                    elevation={0}
                                    sx={{
                                        p: 2,
                                        borderRadius: 1,
                                        mt: 1,
                                        bgcolor: 'action.hover'
                                    }}
                                >
                                    {'"balanceRecorderEnabled": true'}
                                </Paper>
                            </li>
                        </ul>
                    </DialogContentText>

                    {/* Limitations Section */}
                    <Typography variant="h6" sx={{ mb: 2 }}>
                        Current Limitations
                    </Typography>
                    <DialogContentText sx={{ mb: 3 }}>
                        Please note that balance recordings are currently stored in memory only. This means:
                        <ul>
                            <li>Recordings will be lost if the core is restarted for any reason (including updates)</li>
                            <li>You&apos;ll need to build up new recordings after each restart</li>
                            <li>Future updates may include permanent storage of recordings</li>
                        </ul>
                    </DialogContentText>

                    {/* How it Works Section */}
                    <Typography variant="h6" sx={{ mb: 2 }}>
                        How it Works
                    </Typography>
                    <DialogContentText sx={{ mb: 3 }}>
                        When QORT rewards are distributed, balances simply increase without any blockchain record of the distribution. The balance recorder tracks these changes, allowing you to see who received rewards and how much during each distribution period.
                    </DialogContentText>

                    {/* Timeline Usage Section */}
                    <Typography variant="h6" sx={{ mb: 2 }}>
                        Using the Timeline
                    </Typography>
                    <DialogContentText sx={{ mb: 2 }}>
                        The timeline shows block ranges where balance changes were recorded. Taller markers indicate reward distribution blocks (every 1000 blocks).
                    </DialogContentText>
                    <DialogContentText sx={{ mb: 3 }}>
                        <ul>
                            <li>Click any point in the timeline to view that block range</li>
                            <li>Use left/right arrow keys to navigate between ranges</li>
                            <li>Hover over circles to see address and reward amount</li>
                            <li>Click a circle for detailed information</li>
                            <li>Use zoom controls to adjust the view</li>
                        </ul>
                    </DialogContentText>

                    {/* Note about empty ranges */}
                    <Paper
                        elevation={0}
                        sx={{
                            p: 2,
                            borderRadius: 1,
                            bgcolor: 'action.hover'
                        }}
                    >
                        <DialogContentText sx={{ m: 0 }}>
                            Note: &quot;No balance changes&quot; means either no rewards were distributed during that period, or the balance recorder wasn&apos;t active.
                        </DialogContentText>
                    </Paper>
                </DialogContent>
                <DialogActions sx={{ justifyContent: 'space-between', px: 3, py: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                        Made by Dodgers
                    </Typography>
                    <Button onClick={() => setInfoOpen(false)}>Close</Button>
                </DialogActions>
            </Dialog>
        </>
    );
};