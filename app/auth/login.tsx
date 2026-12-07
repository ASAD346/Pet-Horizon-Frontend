import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useDebouncedRouter } from '@/hooks/useDebounce';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  LoginBranding,
  LoginFooterBar,
  LoginFormSection,
  LoginHeaderDecor,
  SocialLoginButtons,
} from '@/components/auth/login';
import { AnimatedStackItem } from '@/components/ui/AnimatedStackItem';
import { useAuthEntryRedirect } from '@/components/auth/AuthEntryRedirect';
import { getAuthLoginErrorMessage } from '@/lib/auth/authErrors';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { ApiError } from '@/lib/api/errors';
import { API_BASE_URL, API_ENDPOINTS } from '@/constants/api';
import { log } from '@/lib/log';
import { Spacing } from '@/constants/theme';
import { useGoogleAuth } from '@/hooks/useGoogleAuth';


export default function LoginScreen() {
  const router = useDebouncedRouter();
  const params = useLocalSearchParams<{ verified?: string; message?: string; redirect?: string }>();
  const { login, isAuthenticated, isBootstrapping } = useAuth();
  const { showToast } = useToast();
  const { handleGoogleSignIn, googleLoading } = useGoogleAuth();

  useAuthEntryRedirect(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showVerifyAction, setShowVerifyAction] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const loginInFlightRef = useRef(false);

  React.useEffect(() => {
    const verified = params.verified === '1' || params.verified === 'true';
    const message = Array.isArray(params.message) ? params.message[0] : params.message;
    if (verified && message) {
      showToast(message);
    }
  }, [params.message, params.verified, showToast]);

  const clearErrors = useCallback(() => {
    setShowVerifyAction(false);
    setFieldErrors({});
  }, []);

  const handleEmailChange = useCallback(
    (text: string) => {
      setEmail(text);
      clearErrors();
    },
    [clearErrors],
  );

  const handlePasswordChange = useCallback(
    (text: string) => {
      setPassword(text);
      clearErrors();
    },
    [clearErrors],
  );

  const redirectPath = Array.isArray(params.redirect) ? params.redirect[0] : params.redirect;

  const navigateAfterLogin = useCallback(
    (activePetId?: string | null) => {
      if (router.canDismiss()) {
        router.dismissAll();
      }
      if (redirectPath) {
        router.replace(redirectPath as Parameters<typeof router.replace>[0]);
        return;
      }
      if (activePetId) {
        router.replace('/(tabs)');
      } else {
        router.replace('/pet/register');
      }
    },
    [redirectPath, router],
  );

  const handleLogin = useCallback(async () => {
    if (loginInFlightRef.current) return;

    Keyboard.dismiss();
    clearErrors();

    if (!email.trim()) {
      setFieldErrors({ email: 'Email address is required.' });
      return;
    }
    if (!password) {
      setFieldErrors({ password: 'Password is required.' });
      return;
    }

    loginInFlightRef.current = true;
    setLoading(true);

    const targetUrl = `${API_BASE_URL}${API_ENDPOINTS.auth.login}`;
    console.log(`[Login Submit] Hitting API endpoint URL: ${targetUrl}`);

    try {
      const session = await login(email, password);

      log.ok('Login', 'UI success — routing', {
        activePetId: session.user.activePetId ?? null,
      });
      navigateAfterLogin(session.user.activePetId);
    } catch (error) {
      const message = getAuthLoginErrorMessage(error);
      log.fail('Login', 'UI error', message);
      
      if (error instanceof ApiError && error.isUnauthorized) {
        setFieldErrors({ password: "Incorrect password or email. Please try again." });
      } else {
        showToast(message);
      }

      if (error instanceof ApiError && error.isForbidden) {
        setShowVerifyAction(true);
      }
    } finally {
      loginInFlightRef.current = false;
      setLoading(false);
    }
  }, [clearErrors, email, login, navigateAfterLogin, password, showToast]);

  const handleVerifyEmail = useCallback(() => {
    router.push({
      pathname: '/auth/signup',
      params: { email: email.trim().toLowerCase(), verify: '1' },
    });
  }, [email, router]);

  if (isBootstrapping) {
    return null;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <LoginHeaderDecor />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : -200}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.contentWrapper}>
            <AnimatedStackItem index={0} direction="down" distance={16} staggerMs={70}>
              <LoginBranding compact={true} />
            </AnimatedStackItem>

            <View style={styles.formWrapper}>
              <AnimatedStackItem index={1} direction="up" distance={20} staggerMs={70}>
                <LoginFormSection
                  email={email}
                  password={password}
                  loading={loading || googleLoading}
                  showVerifyAction={showVerifyAction}
                  onEmailChange={handleEmailChange}
                  onPasswordChange={handlePasswordChange}
                  onLogin={handleLogin}
                  onForgotPassword={() =>
                    router.push({
                      pathname: '/auth/forgot-password',
                      params: email.trim() ? { email: email.trim().toLowerCase() } : undefined,
                    })
                  }
                  onSignup={() => router.push('/auth/signup')}
                  onVerifyEmail={handleVerifyEmail}
                  fieldErrors={fieldErrors}
                />
              </AnimatedStackItem>

              <AnimatedStackItem index={2} direction="up" distance={20} staggerMs={70}>
                <SocialLoginButtons
                  compact={false}
                  googleLoading={googleLoading}
                  onGooglePress={() => {
                    clearErrors();
                    void handleGoogleSignIn(showToast);
                  }}
                  onApplePress={() => {}}
                />
              </AnimatedStackItem>
            </View>
          </View>
        </ScrollView>
        <AnimatedStackItem index={3} direction="up" distance={10} staggerMs={70}>
          <LoginFooterBar />
        </AnimatedStackItem>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#EDF2EA',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    paddingBottom: 40,
  },
  contentWrapper: {
    width: '100%',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
    justifyContent: 'center',
  },
  formWrapper: {
    width: '100%',
    maxWidth: 340, // Standard elegant phone input width bounds
    alignSelf: 'center',
    marginTop: Spacing.xs,
  },
});
