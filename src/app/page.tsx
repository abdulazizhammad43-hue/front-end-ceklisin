'use client';

import { useEffect, useState } from 'react';

import {
  Box,
  Button,
  Checkbox,
  Divider,
  FormControlLabel,
  Link,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import { useRouter } from 'next/navigation';
import { apiLogin, apiLogout, getAuthToken } from '../lib/api';

const featureCards = [
  {
    number: '01',
    description: 'Secure workspace tailored for your team',
  },
  {
    number: '02',
    description: 'Smart analytics to guide each release',
  },
  {
    number: '03',
    description: '24/7 support from product specialists',
  },
];

export default function Home() {
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const hasToken = !!getAuthToken();
    setAuthed(hasToken);
  }, []);

  const handleLogin: React.FormEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault();
    setAuthError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);
    const email = (formData.get('email') || '').toString();
    const password = (formData.get('password') || '').toString();
    if (!email || !password) {
      setAuthError('Email dan password wajib diisi');
      return;
    }
    try {
      await apiLogin(email, password);
      setAuthed(true);
      router.refresh();
    } catch (err) {
      console.error(err);
      setAuthError('Login gagal, periksa kredensial');
    }
  };

  const handleLogout = async () => {
    await apiLogout();
    setAuthed(false);
    router.refresh();
  };
  return (
    <Box
      component="main"
      sx={{
        minHeight: '100vh',
        bgcolor: 'background.default',
        backgroundImage:
          'radial-gradient(circle at 20% 20%, rgba(148, 163, 184, 0.15) 0, transparent 45%), radial-gradient(circle at 80% 0%, rgba(56, 189, 248, 0.12) 0, transparent 40%)',
        px: { xs: 3, sm: 6 },
        py: { xs: 8, md: 12 },
        display: 'flex',
        alignItems: 'center',
      }}
    >
      <Box sx={{ width: '100%', maxWidth: 1200, mx: 'auto' }}>
        <Grid container spacing={{ xs: 6, lg: 10 }} alignItems="stretch" justifyContent="center">
          <Grid size={{ xs: 12, sm: 10, md: 8, lg: 6 }}>
            <Paper
              elevation={12}
              sx={{
                p: { xs: 4, sm: 5 },
                borderRadius: 2,
                backgroundColor: 'rgba(255,255,255,0.96)',
                boxShadow: '0 40px 80px rgba(15, 23, 42, 0.25)',
              }}
            >
              <Typography
                variant="overline"
                sx={{
                  letterSpacing: '0.4em',
                  color: 'text.secondary',
                  fontWeight: 600,
                }}
              >
                Welcome back
              </Typography>
              <Typography
                variant="h4"
                sx={{ mt: 1.5, fontWeight: 700, color: 'text.primary' }}
              >
                Login to your account
              </Typography>
              <Typography
                variant="body2"
                sx={{ mt: 1, color: 'text.secondary' }}
              >
                Enter your credentials to continue building with Abdul Studio.
              </Typography>

              {!authed ? (
                <Box
                  component="form"
                  onSubmit={handleLogin}
                  sx={{ mt: 5, display: 'grid', gap: 3 }}
                >
                <Stack spacing={1}>
                  <Typography
                    variant="subtitle2"
                    component="label"
                    htmlFor="email"
                    sx={{ fontWeight: 600 }}
                  >
                    Email address
                  </Typography>
                  <TextField
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                    fullWidth
                  />
                </Stack>

                <Stack spacing={1}>
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    <Typography
                      variant="subtitle2"
                      component="label"
                      htmlFor="password"
                      sx={{ fontWeight: 600 }}
                    >
                      Password
                    </Typography>
                    <Link
                      href="#"
                      underline="hover"
                      variant="caption"
                      sx={{ fontWeight: 600, color: 'text.secondary' }}
                    >
                      Forgot password?
                    </Link>
                  </Stack>
                  <TextField
                    id="password"
                    name="password"
                    type="password"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    fullWidth
                  />
                </Stack>

                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  justifyContent="space-between"
                  spacing={1}
                >
                  <FormControlLabel
                    control={
                      <Checkbox
                        id="remember"
                        name="remember"
                        sx={{ color: 'text.secondary' }}
                      />
                    }
                    label="Remember me"
                    sx={{ m: 0 }}
                  />
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    Two-factor authentication enabled
                  </Typography>
                </Stack>

                {authError && (
                  <Typography variant="body2" color="error">
                    {authError}
                  </Typography>
                )}

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  sx={{
                    py: 1.5,
                    fontWeight: 600,
                    textTransform: 'none',
                    borderRadius: 3,
                  }}
                >
                  Sign in
                </Button>

                {/* Social logins removed per admin-only flow */}
                </Box>
              ) : (
                <Stack spacing={2} sx={{ mt: 5 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>You are logged in</Typography>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                    <Button href="/data-table" variant="contained" sx={{ textTransform: 'none' }}>Go to Dashboard</Button>
                    <Button onClick={handleLogout} variant="outlined" sx={{ textTransform: 'none' }}>Logout</Button>
                  </Stack>
                </Stack>
              )}

              <Typography
                variant="body2"
                align="center"
                sx={{ mt: 5, color: 'text.secondary' }}
              >
                Don&apos;t have an account?
                <Link
                  href="#"
                  underline="hover"
                  sx={{ ml: 0.5, fontWeight: 600, color: 'text.primary' }}
                >
                  Create one now
                </Link>
              </Typography>
            </Paper>
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
}
