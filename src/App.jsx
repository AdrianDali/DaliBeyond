import { CssBaseline, ThemeProvider } from '@mui/material';
import { Toaster } from 'react-hot-toast';
import { BrowserRouter } from 'react-router-dom';

import AppRoutes from './routes/AppRoutes';
import theme from './theme/theme';
import { palette } from './theme/tokens';

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
      <Toaster
        position="bottom-center"
        toastOptions={{
          style: { background: palette.surfaceAlt, color: palette.text, border: `1px solid ${palette.border}`,
            borderRadius: 14, fontFamily: 'Roboto, sans-serif' },
          success: { iconTheme: { primary: palette.mint, secondary: palette.ink } },
          error: { iconTheme: { primary: palette.red, secondary: palette.ink } },
        }}
      />
    </ThemeProvider>
  );
}
