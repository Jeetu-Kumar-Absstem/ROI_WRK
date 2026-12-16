import { resolveApiUrl } from './shared/formatters.js';

export function initAuth(app, onAuthenticated) {
    const loginScreen = app.querySelector('[data-auth-screen="login"]');
    const recoveryScreen = app.querySelector('[data-auth-screen="recovery"]');
    const workspaceShell = app.querySelector('[data-workspace-shell]');
    const footerEl = app.querySelector('.roi-php-app__footer');
    const logoutBtn = app.querySelector('[data-auth-logout]');

    if (!loginScreen || !workspaceShell) return;

    const titleEl = loginScreen.querySelector('[data-auth-title]');
    const descEl = loginScreen.querySelector('[data-auth-desc]');
    const successEl = loginScreen.querySelector('[data-auth-success]');
    const errorEl = loginScreen.querySelector('[data-auth-error]');
    const modeButtons = Array.from(loginScreen.querySelectorAll('[data-auth-mode-btn]'));
    const loginForm = loginScreen.querySelector('[data-auth-form="login"]');
    const signupForm = loginScreen.querySelector('[data-auth-form="signup"]');
    const loginSubmitBtn = loginScreen.querySelector('[data-auth-login-submit]');
    const signupSubmitBtn = loginScreen.querySelector('[data-auth-signup-submit]');
    const forgotBtn = loginScreen.querySelector('[data-auth-forgot]');

    const resetMessages = () => {
        if (successEl) {
            successEl.textContent = '';
            successEl.hidden = true;
        }
        if (errorEl) {
            errorEl.textContent = '';
            errorEl.hidden = true;
        }
    };

    const showSuccess = (msg) => {
        resetMessages();
        if (successEl && msg) {
            successEl.textContent = msg;
            successEl.hidden = false;
        }
    };

    const showError = (msg) => {
        resetMessages();
        if (errorEl && msg) {
            errorEl.textContent = msg;
            errorEl.hidden = false;
        }
    };

    const switchMode = (nextMode) => {
        const isLogin = nextMode === 'login';
        modeButtons.forEach((btn) => {
            const active = btn.getAttribute('data-auth-mode-btn') === nextMode;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        if (loginForm) loginForm.hidden = !isLogin;
        if (signupForm) signupForm.hidden = isLogin;
        if (titleEl) {
            titleEl.textContent = isLogin ? 'Access ROI Calculators' : 'Create Your Account';
        }
        if (descEl) {
            descEl.textContent = isLogin
                ? 'Sign in to continue with the Absstem ROI calculator suite.'
                : 'Register with your work details to access all ROI calculators.';
        }
        resetMessages();
    };

    const showScreen = (screenName) => {
        const isWorkspace = screenName === 'workspace';
        const isRecovery = screenName === 'recovery';
        loginScreen.hidden = screenName !== 'login';
        if (recoveryScreen) recoveryScreen.hidden = !isRecovery;
        workspaceShell.hidden = !isWorkspace;
        if (footerEl) footerEl.hidden = !isWorkspace;
        if (isWorkspace && typeof onAuthenticated === 'function') {
            onAuthenticated();
        }
    };

    modeButtons.forEach((btn) => {
        btn.addEventListener('click', () => switchMode(btn.getAttribute('data-auth-mode-btn')));
    });

    app.querySelectorAll('[data-password-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-password-toggle');
            const input = targetId ? app.querySelector(`#${targetId}`) : null;
            if (!input) return;
            const visible = input.type === 'text';
            input.type = visible ? 'password' : 'text';
            btn.setAttribute('aria-label', visible ? 'Show password' : 'Hide password');
            const eyeOpen = btn.querySelector('[data-eye-open]');
            const eyeClosed = btn.querySelector('[data-eye-closed]');
            if (eyeOpen) eyeOpen.hidden = !visible;
            if (eyeClosed) eyeClosed.hidden = visible;
        });
    });

    const postAuth = async (payload) => {
        const res = await fetch(resolveApiUrl(app, 'auth.php'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const json = await res.json();
        return { ok: res.ok && json.ok, status: res.status, data: json };
    };

    loginForm?.addEventListener('submit', async (event) => {
        event.preventDefault();
        resetMessages();
        const email = loginForm.elements.email?.value?.trim() || '';
        const password = loginForm.elements.password?.value || '';

        if (!email || !password) {
            showError('Email and password are required.');
            return;
        }

        if (loginSubmitBtn) {
            loginSubmitBtn.disabled = true;
            loginSubmitBtn.textContent = 'Signing In...';
        }
        if (forgotBtn) forgotBtn.disabled = true;

        try {
            const res = await postAuth({ action: 'login', email, password });
            if (!res.ok) {
                showError(res.data.error || 'Unable to sign in right now. Please check your connection and try again.');
            } else {
                showScreen('workspace');
            }
        } catch {
            showError('Unable to sign in right now. Please check your connection and try again.');
        } finally {
            if (loginSubmitBtn) {
                loginSubmitBtn.disabled = false;
                loginSubmitBtn.textContent = 'Sign In';
            }
            if (forgotBtn) forgotBtn.disabled = false;
        }
    });

    forgotBtn?.addEventListener('click', async () => {
        resetMessages();
        const email = loginForm?.elements.email?.value?.trim() || '';
        if (!email) {
            showError('Enter your email address first, then click Forgot password.');
            return;
        }

        forgotBtn.disabled = true;
        forgotBtn.textContent = 'Sending reset link...';
        if (loginSubmitBtn) loginSubmitBtn.disabled = true;

        try {
            const redirectTo = `${window.location.origin}${window.location.pathname}?mode=recovery`;
            const res = await postAuth({ action: 'recover', email, redirectTo });
            if (!res.ok) {
                showError(res.data.error || 'Unable to send a password reset email right now. Please try again.');
            } else {
                showSuccess(res.data.message || 'Password reset email sent. Open the recovery link in your inbox to set a new password.');
            }
        } catch {
            showError('Unable to send a password reset email right now. Please try again.');
        } finally {
            forgotBtn.disabled = false;
            forgotBtn.textContent = 'Forgot password?';
            if (loginSubmitBtn) loginSubmitBtn.disabled = false;
        }
    });

    signupForm?.addEventListener('submit', async (event) => {
        event.preventDefault();
        resetMessages();

        const formData = {
            name: signupForm.elements.name?.value?.trim() || '',
            company_name: signupForm.elements.company_name?.value?.trim() || '',
            country: signupForm.elements.country?.value || '',
            email: signupForm.elements.email?.value?.trim() || '',
            phone: signupForm.elements.phone?.value?.trim() || '',
            engineer_reference: signupForm.elements.engineer_reference?.value?.trim() || '',
            password: signupForm.elements.password?.value || '',
            confirmPassword: signupForm.elements.confirmPassword?.value || '',
        };

        if (!formData.name || !formData.country || !formData.email || !formData.phone) {
            showError('Please fill in all required registration fields.');
            return;
        }
        if (formData.password !== formData.confirmPassword) {
            showError('Password and confirm password must match.');
            return;
        }
        if (formData.password.length < 6) {
            showError('Password must be at least 6 characters long.');
            return;
        }

        if (signupSubmitBtn) {
            signupSubmitBtn.disabled = true;
            signupSubmitBtn.textContent = 'Creating Account...';
        }

        try {
            const redirectTo = `${window.location.origin}${window.location.pathname}`;
            const res = await postAuth({ action: 'signup', redirectTo, ...formData });
            if (!res.ok) {
                showError(res.data.error || 'Unable to create your account right now. Please check your connection and try again.');
                return;
            }
            if (res.data.needsVerification) {
                const registeredEmail = formData.email;
                signupForm.reset();
                switchMode('login');
                if (loginForm?.elements.email) loginForm.elements.email.value = registeredEmail;
                if (loginForm?.elements.password) loginForm.elements.password.value = '';
                showSuccess(res.data.message || 'Account created. Please verify your email, then sign in to continue.');
            } else {
                showSuccess(res.data.message || 'Account created successfully. Redirecting you into the calculators...');
                window.setTimeout(() => showScreen('workspace'), 600);
            }
        } catch {
            showError('Unable to create your account right now. Please check your connection and try again.');
        } finally {
            if (signupSubmitBtn) {
                signupSubmitBtn.disabled = false;
                signupSubmitBtn.textContent = 'Complete Registration';
            }
        }
    });

    logoutBtn?.addEventListener('click', async () => {
        try {
            await postAuth({ action: 'logout' });
        } finally {
            switchMode('login');
            showScreen('login');
        }
    });

    // Password recovery & Supabase hash handling
    if (recoveryScreen) {
        const recForm = recoveryScreen.querySelector('[data-auth-form="recovery"]');
        const recSubmit = recoveryScreen.querySelector('[data-recovery-submit]');
        const recBack = recoveryScreen.querySelector('[data-recovery-back]');
        const recVerifying = recoveryScreen.querySelector('[data-recovery-verifying]');
        const recSuccess = recoveryScreen.querySelector('[data-recovery-success]');
        const recError = recoveryScreen.querySelector('[data-recovery-error]');
        let recoveryToken = '';

        const setRecError = (msg) => {
            if (recVerifying) recVerifying.hidden = true;
            if (recSuccess) recSuccess.hidden = true;
            if (recError) {
                recError.textContent = msg;
                recError.hidden = false;
            }
        };

        const setRecSuccess = (msg) => {
            if (recVerifying) recVerifying.hidden = true;
            if (recError) recError.hidden = true;
            if (recSuccess) {
                recSuccess.textContent = msg;
                recSuccess.hidden = false;
            }
        };

        const exitRecovery = () => {
            const basePath = window.location.pathname.replace(/\/reset-password\/?$/i, '/') || '/';
            const cleanUrl = `${window.location.origin}${basePath}`;
            window.history.replaceState({}, '', cleanUrl);
            showScreen('login');
        };

        recBack?.addEventListener('click', exitRecovery);

        recForm?.addEventListener('submit', async (event) => {
            event.preventDefault();
            if (recError) recError.hidden = true;
            if (recSuccess) recSuccess.hidden = true;

            const password = recForm.elements.password?.value || '';
            const confirmPassword = recForm.elements.confirmPassword?.value || '';

            if (password !== confirmPassword) {
                setRecError('Password and confirm password must match.');
                return;
            }
            if (password.length < 6) {
                setRecError('Password must be at least 6 characters long.');
                return;
            }

            if (recSubmit) {
                recSubmit.disabled = true;
                recSubmit.textContent = 'Updating Password...';
            }

            try {
                const res = await postAuth({
                    action: 'update_password',
                    password,
                    confirmPassword,
                    access_token: recoveryToken,
                });
                if (!res.ok) {
                    setRecError(res.data.error || 'Unable to update the password right now. Please try again.');
                    return;
                }
                recForm.reset();
                setRecSuccess(res.data.message || 'Password updated successfully. Redirecting you back to the calculators...');
                window.setTimeout(exitRecovery, 2000);
            } catch {
                setRecError('Unable to update the password right now. Please try again.');
            } finally {
                if (recSubmit) {
                    recSubmit.disabled = false;
                    recSubmit.textContent = 'Update Password';
                }
            }
        });

        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const searchParams = new URLSearchParams(window.location.search);
        const accessToken = hashParams.get('access_token') || '';
        const refreshToken = hashParams.get('refresh_token') || '';
        const tokenType = hashParams.get('type') || '';
        const isRecoveryUrl = searchParams.get('mode') === 'recovery' || tokenType === 'recovery' || /\/reset-password\/?$/i.test(window.location.pathname);

        if (accessToken) {
            if (isRecoveryUrl) {
                showScreen('recovery');
                if (recVerifying) recVerifying.hidden = false;
            }
            postAuth({
                action: 'exchange_hash',
                access_token: accessToken,
                refresh_token: refreshToken,
                type: tokenType || (isRecoveryUrl ? 'recovery' : ''),
            }).then((res) => {
                if (res.ok && res.data.mode === 'recovery') {
                    recoveryToken = accessToken;
                    if (recVerifying) recVerifying.hidden = true;
                    if (recSubmit) recSubmit.disabled = false;
                } else if (res.ok && res.data.mode === 'authenticated') {
                    window.history.replaceState({}, '', window.location.pathname);
                    showScreen('workspace');
                } else if (isRecoveryUrl) {
                    setRecError(res.data.error || 'Invalid or expired recovery link. Please request a new one.');
                }
            }).catch(() => {
                if (isRecoveryUrl) setRecError('Unable to verify the recovery link. Please request a new one.');
            });
        } else if (isRecoveryUrl) {
            showScreen('recovery');
            setRecError('Invalid or expired recovery link. Please request a new one.');
        }
    }
}
