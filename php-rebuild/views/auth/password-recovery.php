<?php
declare(strict_types=1);

$eyeIconSvg = '<svg data-eye-open viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>';
$eyeOffIconSvg = '<svg data-eye-closed hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/></svg>';
?>
<div class="roi-auth" data-auth-screen="recovery" hidden>
    <div class="roi-auth__grid-bg" aria-hidden="true"></div>
    <div class="roi-auth__container">
        <section class="roi-auth-card roi-auth-card--recovery" aria-label="Password Recovery">
            <div class="roi-auth-recovery-badge">
                Password Recovery
            </div>

            <h1 class="roi-auth-card__title" style="margin-top: 1.25rem;">
                Set a new password
            </h1>

            <p class="roi-auth-card__desc">
                Your recovery link has been verified. Create a new password to regain access to the ROI calculators.
            </p>

            <p class="roi-auth-card__desc" style="margin-top: 1.5rem; color: #64748b;" data-recovery-verifying hidden>
                Verifying your recovery link...
            </p>

            <div class="roi-auth-alert roi-auth-alert--success" data-recovery-success hidden></div>
            <div class="roi-auth-alert roi-auth-alert--error" data-recovery-error hidden></div>

            <form class="roi-auth-form" data-auth-form="recovery" novalidate>
                <input type="text" name="username" autocomplete="username" value="" hidden aria-hidden="true" tabindex="-1">
                <div>
                    <label for="recovery-password" class="roi-auth-label" style="font-weight: 500;">
                        New password
                    </label>
                    <div class="roi-auth-input-wrap">
                        <input
                            id="recovery-password"
                            name="password"
                            class="roi-auth-input"
                            type="password"
                            placeholder="Create a new password"
                            autocomplete="new-password"
                            required
                        >
                        <button
                            type="button"
                            class="roi-auth-eye"
                            data-password-toggle="recovery-password"
                            aria-label="Show password"
                        >
                            <?= $eyeIconSvg . $eyeOffIconSvg ?>
                        </button>
                    </div>
                </div>

                <div>
                    <label for="recovery-confirm-password" class="roi-auth-label" style="font-weight: 500;">
                        Confirm new password
                    </label>
                    <div class="roi-auth-input-wrap">
                        <input
                            id="recovery-confirm-password"
                            name="confirmPassword"
                            class="roi-auth-input"
                            type="password"
                            placeholder="Repeat your new password"
                            autocomplete="new-password"
                            required
                        >
                        <button
                            type="button"
                            class="roi-auth-eye"
                            data-password-toggle="recovery-confirm-password"
                            aria-label="Show password"
                        >
                            <?= $eyeIconSvg . $eyeOffIconSvg ?>
                        </button>
                    </div>
                </div>

                <div class="roi-auth-recovery-actions">
                    <button type="submit" class="roi-auth-submit" data-recovery-submit disabled>
                        Update Password
                    </button>
                    <button type="button" class="roi-auth-back-btn" data-recovery-back>
                        Back
                    </button>
                </div>
            </form>
        </section>
    </div>
</div>
