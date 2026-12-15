<?php
declare(strict_types=1);

$countryOptions = [
    'India',
    'United States',
    'United Kingdom',
    'United Arab Emirates',
    'Saudi Arabia',
    'Qatar',
    'Oman',
    'Kuwait',
    'Bangladesh',
    'Nepal',
    'Sri Lanka',
    'Singapore',
    'Malaysia',
    'Indonesia',
    'Thailand',
    'Vietnam',
    'Australia',
    'Canada',
    'Germany',
    'France',
    'South Africa',
    'Other',
];

$eyeIconSvg = '<svg data-eye-open viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>';
$eyeOffIconSvg = '<svg data-eye-closed hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/></svg>';
?>
<div class="roi-auth" data-auth-screen="login"<?= !empty($isAuthenticated) ? ' hidden' : '' ?>>
    <div class="roi-auth__grid-bg" aria-hidden="true"></div>
    <div class="roi-auth__container">
        <div class="roi-auth__layout">
            <section class="roi-auth-hero">
                <div class="roi-auth-hero__badge">
                    Absstem ROI Calculators
                </div>
                <h1 class="roi-auth-hero__title">
                    Secure access for industrial ROI planning.
                </h1>
                <p class="roi-auth-hero__desc">
                    Sign in or create an account to access all ROI calculators, generate reports.
                </p>
                <div class="roi-auth-hero__features">
                    <div class="roi-auth-hero__feature">
                        <p class="roi-auth-hero__feature-title">Savings against Liquid Nitrogen</p>
                        <p class="roi-auth-hero__feature-text">
                            Calculate potential cost savings by replacing liquid nitrogen systems with more efficient alternatives.
                        </p>
                    </div>
                    <div class="roi-auth-hero__feature">
                        <p class="roi-auth-hero__feature-title">Savings Against any PSA</p>
                        <p class="roi-auth-hero__feature-text">
                            Evaluate cost benefits of upgrading from Pressure Swing Adsorption (PSA) systems to determine optimal gas generation solutions.
                        </p>
                    </div>
                    <div class="roi-auth-hero__feature">
                        <p class="roi-auth-hero__feature-title">Savings against Cylinders</p>
                        <p class="roi-auth-hero__feature-text">
                            Assess potential savings from replacing traditional pneumatic cylinder systems with our advanced alternatives.
                        </p>
                    </div>
                </div>
            </section>

            <section class="roi-auth-card" aria-label="Authentication">
                <div class="roi-auth-tabs" role="tablist" aria-label="Authentication mode">
                    <button
                        type="button"
                        role="tab"
                        aria-selected="true"
                        class="roi-auth-tabs__btn is-active"
                        data-auth-mode-btn="login"
                    >
                        Sign In
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected="false"
                        class="roi-auth-tabs__btn"
                        data-auth-mode-btn="signup"
                    >
                        Create Account
                    </button>
                </div>

                <h2 class="roi-auth-card__title" data-auth-title>Access ROI Calculators</h2>
                <p class="roi-auth-card__desc" data-auth-desc>
                    Sign in to continue with the Absstem ROI calculator suite.
                </p>

                <div class="roi-auth-alert roi-auth-alert--success" data-auth-success hidden></div>
                <div class="roi-auth-alert roi-auth-alert--error" data-auth-error hidden></div>

                <form class="roi-auth-form" data-auth-form="login" novalidate>
                    <div>
                        <label for="email" class="roi-auth-label">Email address</label>
                        <input
                            id="email"
                            name="email"
                            class="roi-auth-input"
                            type="email"
                            placeholder="Enter your email"
                            autocomplete="email"
                            required
                        >
                    </div>
                    <div>
                        <label for="password" class="roi-auth-label">Password</label>
                        <div class="roi-auth-input-wrap">
                            <input
                                id="password"
                                name="password"
                                class="roi-auth-input"
                                type="password"
                                placeholder="Enter your password"
                                autocomplete="current-password"
                                required
                            >
                            <button
                                type="button"
                                class="roi-auth-eye"
                                data-password-toggle="password"
                                aria-label="Show password"
                            >
                                <?= $eyeIconSvg . $eyeOffIconSvg ?>
                            </button>
                        </div>
                    </div>
                    <div class="roi-auth-forgot-row">
                        <button type="button" class="roi-auth-forgot-btn" data-auth-forgot>
                            Forgot password?
                        </button>
                    </div>
                    <button type="submit" class="roi-auth-submit" data-auth-login-submit>
                        Sign In
                    </button>
                </form>

                <form class="roi-auth-form roi-auth-form--signup" data-auth-form="signup" hidden novalidate>
                    <div>
                        <label for="name" class="roi-auth-label">Full name</label>
                        <input
                            id="name"
                            name="name"
                            class="roi-auth-input"
                            type="text"
                            placeholder="Your full name"
                            autocomplete="name"
                            required
                        >
                    </div>
                    <div>
                        <label for="company_name" class="roi-auth-label">Company name</label>
                        <input
                            id="company_name"
                            name="company_name"
                            class="roi-auth-input"
                            type="text"
                            placeholder="Your company"
                            autocomplete="organization"
                        >
                    </div>
                    <div class="roi-auth-span-2">
                        <label for="country" class="roi-auth-label">Country</label>
                        <select id="country" name="country" class="roi-auth-input" required>
                            <option value="">Select your country</option>
                            <?php foreach ($countryOptions as $country): ?>
                                <option value="<?= htmlspecialchars($country, ENT_QUOTES, 'UTF-8') ?>">
                                    <?= htmlspecialchars($country, ENT_QUOTES, 'UTF-8') ?>
                                </option>
                            <?php endforeach; ?>
                        </select>
                    </div>
                    <div class="roi-auth-span-2">
                        <label for="signup_email" class="roi-auth-label">Email address</label>
                        <input
                            id="signup_email"
                            name="email"
                            class="roi-auth-input"
                            type="email"
                            placeholder="Enter your email"
                            autocomplete="email"
                            required
                        >
                    </div>
                    <div>
                        <label for="phone" class="roi-auth-label">Phone number</label>
                        <input
                            id="phone"
                            name="phone"
                            class="roi-auth-input"
                            type="tel"
                            placeholder="+91 98765 43210"
                            autocomplete="tel"
                            required
                        >
                    </div>
                    <div>
                        <label for="engineer_reference" class="roi-auth-label">Engineer reference</label>
                        <input
                            id="engineer_reference"
                            name="engineer_reference"
                            class="roi-auth-input"
                            type="text"
                            placeholder="Optional"
                        >
                    </div>
                    <div>
                        <label for="signup_password" class="roi-auth-label">Password</label>
                        <div class="roi-auth-input-wrap">
                            <input
                                id="signup_password"
                                name="password"
                                class="roi-auth-input"
                                type="password"
                                placeholder="Create a password"
                                autocomplete="new-password"
                                required
                            >
                            <button
                                type="button"
                                class="roi-auth-eye"
                                data-password-toggle="signup_password"
                                aria-label="Show password"
                            >
                                <?= $eyeIconSvg . $eyeOffIconSvg ?>
                            </button>
                        </div>
                    </div>
                    <div>
                        <label for="confirmPassword" class="roi-auth-label">Confirm password</label>
                        <div class="roi-auth-input-wrap">
                            <input
                                id="confirmPassword"
                                name="confirmPassword"
                                class="roi-auth-input"
                                type="password"
                                placeholder="Repeat your password"
                                autocomplete="new-password"
                                required
                            >
                            <button
                                type="button"
                                class="roi-auth-eye"
                                data-password-toggle="confirmPassword"
                                aria-label="Show password"
                            >
                                <?= $eyeIconSvg . $eyeOffIconSvg ?>
                            </button>
                        </div>
                    </div>
                    <div class="roi-auth-span-2">
                        <button type="submit" class="roi-auth-submit" data-auth-signup-submit>
                            Complete Registration
                        </button>
                    </div>
                </form>
            </section>
        </div>
    </div>
</div>
