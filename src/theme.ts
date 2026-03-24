import { createTheme } from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface Palette {
      custom: {
          avatar: string;
      };
  }
  interface PaletteOptions {
      custom?: {
          avatar?: string;
      };
  }
}

export const lightTheme = createTheme({
  palette: {
    mode: 'light',
    background: {
      default: 'rgba(237, 236, 229, 1)',
      paper: '#ffffff',
    },
    primary: {
      main: '#4a4847',
    },
    secondary: {
      main: '#ff4081',
    },
    custom: {
      avatar: '#ffffff',
    },
  },
  typography: {
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif",
  },
});

export const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    background: {
      default: '#121212',
      paper: '#1d1d1d',
    },
    primary: {
      main: '#90caf9',
    },
    secondary: {
      main: '#f48fb1',
    },
    custom: {
      avatar: '#424242',
    },
  },
  typography: {
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif",
  },
});

export const getTheme = (mode: 'light' | 'dark') =>
  createTheme(mode === 'light' ? lightTheme : darkTheme);