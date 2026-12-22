/**
 * ProfileCard (Vanilla JS)
 * Adaptado fielmente do componente ProfileCard (React Bits) com física de mola,
 * efeito holográfico, glare, grain, parallax, temas dark/light e botão de contato.
 */
(function () {
    'use strict';

    const THEMES = {
        dark: {
            '--pc-frame': 'rgba(38, 35, 46, 0.66)',
            '--pc-frame-edge': 'rgba(255, 255, 255, 0.08)',
            '--pc-frame-highlight': 'rgba(255, 255, 255, 0.07)',
            '--pc-frame-shadow': '0 22px 44px -20px rgba(0, 0, 0, 0.8), 0 6px 16px -8px rgba(0, 0, 0, 0.5)',
            '--pc-tile': 'linear-gradient(180deg, #3a3644 0%, #27242f 100%)',
            '--pc-tile-edge': 'rgba(255, 255, 255, 0.07)',
            '--pc-tile-highlight': 'rgba(255, 255, 255, 0.12)',
            '--pc-tile-shadow': '0 4px 10px -4px rgba(0, 0, 0, 0.7)',
            '--pc-ink': '#f4f4f5',
            '--pc-muted': 'rgba(244, 244, 245, 0.68)',
            '--pc-hover': 'brightness(1.12)',
            '--pc-press': 'brightness(0.8)',
            '--pc-shade': 'rgba(0, 0, 0, 0.4)'
        },
        light: {
            '--pc-frame': 'rgba(240, 240, 243, 0.86)',
            '--pc-frame-edge': 'rgba(24, 24, 27, 0.07)',
            '--pc-frame-highlight': 'rgba(255, 255, 255, 0.95)',
            '--pc-frame-shadow': '0 22px 44px -22px rgba(24, 24, 27, 0.3), 0 6px 16px -10px rgba(24, 24, 27, 0.16)',
            '--pc-tile': 'linear-gradient(180deg, #ffffff 0%, #f6f6f8 100%)',
            '--pc-tile-edge': 'rgba(24, 24, 27, 0.08)',
            '--pc-tile-highlight': 'rgba(255, 255, 255, 1)',
            '--pc-tile-shadow': '0 4px 10px -5px rgba(24, 24, 27, 0.25)',
            '--pc-ink': '#27272a',
            '--pc-muted': 'rgba(39, 39, 42, 0.65)',
            '--pc-hover': 'brightness(0.97)',
            '--pc-press': 'brightness(0.92)',
            '--pc-shade': 'rgba(24, 24, 27, 0.14)'
        }
    };

    const FOILS = {
        dark: {
            '--pc-blend': 'color-dodge',
            '--pc-holo-filter': 'hue-rotate(0deg)',
            '--pc-sheen': 'rgba(255, 255, 255, 0.16)'
        },
        light: {
            '--pc-blend': 'multiply',
            '--pc-holo-filter': 'invert(1) hue-rotate(180deg)',
            '--pc-sheen': 'rgba(255, 255, 255, 0)'
        }
    };

    const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
        "<svg xmlns='http://www.w3.org/2000/svg' width='500' height='500'><filter id='g' x='0' y='0' width='100%' height='100%' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0.55 0 0 0 -0.24 0.55 0 0 0 -0.24 0.55 0 0 0 -0.24 0 0 0 0 1'/></filter><rect width='100%' height='100%' filter='url(#g)'/></svg>"
    )}")`;

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    const isDarkColor = (color) => {
        const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(color).trim());
        if (!match) return null;
        const hex = match[1].length === 3 ? match[1].replace(/./g, digit => digit + digit) : match[1];
        const [r, g, b] = [0, 2, 4].map(index => parseInt(hex.slice(index, index + 2), 16) / 255);
        return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.5;
    };

    class ProfileCard {
        constructor(container, options = {}) {
            this.root = typeof container === 'string' ? document.querySelector(container) : container;
            if (!this.root) return;

            this.options = {
                avatarUrl: '',
                iconUrl: '',
                miniAvatarUrl: '',
                name: 'Wagner Pessoa',
                title: 'Desenvolvedor Front-End',
                handle: 'wagnerpessoadev',
                status: 'Online',
                statusColor: '#22c55e',
                contactText: 'Contato',
                showUserInfo: true,
                onContactClick: null,
                theme: 'auto',
                backdropColor: '',
                radius: 16,
                holo: 0.8,
                glare: 0.5,
                enableTilt: true,
                tiltStrength: 12,
                parallax: 8,
                enableMobileTilt: false,
                mobileTiltSensitivity: 5,
                intro: true,
                ...options
            };

            this.init();
        }

        getResolvedTheme() {
            if (this.options.theme === 'auto') {
                return document.body.classList.contains('light-mode') ? 'light' : 'dark';
            }
            return this.options.theme === 'light' ? 'light' : 'dark';
        }

        applyThemeVars() {
            const palette = this.getResolvedTheme();
            const { backdropColor, radius, holo, glare, parallax, statusColor, iconUrl } = this.options;
            const foil = backdropColor
                ? ((isDarkColor(backdropColor) ?? palette === 'dark') ? 'dark' : 'light')
                : palette;
            const backdrop = backdropColor
                ? `linear-gradient(180deg, color-mix(in srgb, ${backdropColor}, #ffffff 12%) 0%, color-mix(in srgb, ${backdropColor}, #000000 18%) 100%)`
                : 'var(--pc-tile)';

            const vars = {
                ...THEMES[palette],
                ...FOILS[foil],
                '--pc-radius': `${Math.max(0, radius)}px`,
                '--pc-backdrop': backdrop,
                '--pc-holo': clamp(holo, 0, 1),
                '--pc-glare': clamp(glare, 0, 1),
                '--pc-parallax': `${Math.max(0, parallax)}px`,
                '--pc-status': statusColor,
                '--pc-grain': GRAIN,
                '--pc-pattern': iconUrl ? `url("${iconUrl}")` : 'linear-gradient(#000, #000)',
                '--pc-pattern-size': iconUrl ? '180% auto' : '100% 100%',
                '--pc-holo-gain': iconUrl ? 1.25 : 0.75,
                '--pc-holo-detail': iconUrl && foil === 'dark' ? 1 : 0
            };

            Object.entries(vars).forEach(([key, value]) => {
                this.root.style.setProperty(key, String(value));
            });
            this.root.dataset.pcTheme = palette;
        }

        render() {
            const { avatarUrl, miniAvatarUrl, name, title, handle, status, contactText, showUserInfo } = this.options;

            this.root.classList.add('profile-card');
            this.root.innerHTML = `
                <div class="profile-card__body">
                    <div class="profile-card__tile">
                        <span class="profile-card__sheen" aria-hidden="true"></span>
                        <span class="profile-card__holo" aria-hidden="true">
                            <span class="profile-card__holo-glow"></span>
                            <span class="profile-card__holo-shift"></span>
                        </span>
                        ${avatarUrl ? `<img class="profile-card__photo" src="${avatarUrl}" alt="${name || ''}" loading="lazy" draggable="false">` : ''}
                        ${(name || title) ? `
                            <span class="profile-card__scrim" aria-hidden="true"></span>
                            <div class="profile-card__info">
                                ${name ? `<h3 class="profile-card__name">${name}</h3>` : ''}
                                ${title ? `<p class="profile-card__title">${title}</p>` : ''}
                            </div>
                        ` : ''}
                        <span class="profile-card__tile-rim" aria-hidden="true"></span>
                    </div>

                    ${showUserInfo ? `
                        <div class="profile-card__footer">
                            ${miniAvatarUrl ? `
                                <span class="profile-card__avatar">
                                    <img src="${miniAvatarUrl}" alt="" loading="lazy" draggable="false">
                                </span>
                            ` : ''}
                            <div class="profile-card__meta">
                                ${handle ? `<span class="profile-card__handle">@${handle}</span>` : ''}
                                ${status ? `<span class="profile-card__status">${status}</span>` : ''}
                            </div>
                            ${contactText ? `
                                <button type="button" class="profile-card__contact" aria-label="${name ? `${contactText} ${name}` : contactText}">
                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <rect x="2" y="4" width="20" height="16" rx="3"/>
                                        <path d="M2 7l10 6 10-6"/>
                                    </svg>
                                    ${contactText}
                                </button>
                            ` : ''}
                        </div>
                    ` : ''}

                    <span class="profile-card__glare" aria-hidden="true"></span>
                    <span class="profile-card__shade" aria-hidden="true"></span>
                    <span class="profile-card__rim" aria-hidden="true"></span>
                </div>
            `;

            const contactBtn = this.root.querySelector('.profile-card__contact');
            if (contactBtn && typeof this.options.onContactClick === 'function') {
                contactBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.options.onContactClick(e);
                });
            }
        }

        init() {
            this.render();
            this.applyThemeVars();

            const root = this.root;
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const size = { width: root.offsetWidth || 340, height: root.offsetHeight || 470 };
            const x = { p: 0, v: 0, target: 0 };
            const y = { p: 0, v: 0, target: 0 };
            const light = { p: 0, target: 0 };
            let raf = 0;
            let last = 0;
            let slowUntil = 0;
            let touchId = null;

            const write = () => {
                const angle = this.options.enableTilt && !reduced ? this.options.tiltStrength : 0;
                const depth = reduced ? 0 : this.options.parallax;
                const tilt = Math.min(1, Math.hypot(x.p, y.p));
                const style = root.style;
                style.setProperty('--pc-light-x', `${((x.p + 1) * 0.5 * size.width).toFixed(1)}px`);
                style.setProperty('--pc-light-y', `${((y.p + 1) * 0.5 * size.height).toFixed(1)}px`);
                style.setProperty('--pc-pointer-x', `${((x.p + 1) * 50).toFixed(2)}%`);
                style.setProperty('--pc-pointer-y', `${((y.p + 1) * 50).toFixed(2)}%`);
                style.setProperty('--pc-band-x', `${(50 + x.p * 15).toFixed(2)}%`);
                style.setProperty('--pc-band-y', `${(50 + y.p * 15).toFixed(2)}%`);
                style.setProperty('--pc-rotate-x', `${(y.p * angle).toFixed(3)}deg`);
                style.setProperty('--pc-rotate-y', `${(-x.p * angle).toFixed(3)}deg`);
                style.setProperty('--pc-shift-x', `${(x.p * depth).toFixed(2)}px`);
                style.setProperty('--pc-shift-y', `${(y.p * depth).toFixed(2)}px`);
                style.setProperty('--pc-reach', tilt.toFixed(4));
                style.setProperty('--pc-tilt', (tilt * light.p).toFixed(4));
                style.setProperty('--pc-active', light.p.toFixed(4));
            };

            const frame = (now) => {
                const dt = Math.min(0.05, (now - last) / 1000 || 0);
                last = now;
                const slow = now < slowUntil;
                const stiffness = slow ? 24 : 120;
                const damping = slow ? 9 : 16;
                const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
                const h = dt / steps;

                for (let i = 0; i < steps; i++) {
                    for (const axis of [x, y]) {
                        axis.v += (stiffness * (axis.target - axis.p) - damping * axis.v) * h;
                        axis.p += axis.v * h;
                    }
                }

                const tau = light.target > light.p ? 0.18 : slow ? 0.9 : 0.45;
                light.p += (light.target - light.p) * (1 - Math.exp(-dt / tau));
                write();

                const moving =
                    Math.abs(x.target - x.p) > 0.0005 ||
                    Math.abs(y.target - y.p) > 0.0005 ||
                    Math.abs(x.v) > 0.0005 ||
                    Math.abs(y.v) > 0.0005 ||
                    Math.abs(light.target - light.p) > 0.002;

                if (moving) {
                    raf = requestAnimationFrame(frame);
                } else {
                    x.p = x.target;
                    y.p = y.target;
                    light.p = light.target;
                    write();
                    raf = 0;
                }
            };

            const wake = () => {
                if (raf) return;
                last = performance.now();
                raf = requestAnimationFrame(frame);
            };

            const aim = (nx, ny, on = true) => {
                x.target = clamp(nx, -1, 1);
                y.target = clamp(ny, -1, 1);
                light.target = on ? 1 : 0;
                slowUntil = 0;
                wake();
            };

            const aimAt = (event) => {
                const rect = root.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                aim(((event.clientX - rect.left) / rect.width) * 2 - 1, ((event.clientY - rect.top) / rect.height) * 2 - 1);
            };

            const release = () => aim(0, 0, false);

            root.addEventListener('pointerenter', (e) => {
                if (e.pointerType === 'mouse') aimAt(e);
            });
            root.addEventListener('pointermove', (e) => {
                if (e.pointerType === 'mouse' || e.pointerId === touchId) aimAt(e);
            });
            root.addEventListener('pointerleave', (e) => {
                if (e.pointerType === 'mouse') release();
            });
            root.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'mouse') return;
                touchId = e.pointerId;
                aimAt(e);
            });
            root.addEventListener('pointerup', (e) => {
                if (e.pointerId !== touchId) return;
                touchId = null;
                release();
            });
            root.addEventListener('pointercancel', (e) => {
                if (e.pointerId !== touchId) return;
                touchId = null;
                release();
            });

            if (typeof ResizeObserver !== 'undefined') {
                const resizeObserver = new ResizeObserver(() => {
                    size.width = root.offsetWidth || 340;
                    size.height = root.offsetHeight || 470;
                    write();
                });
                resizeObserver.observe(root);
            }

            // Sincroniza automaticamente com o tema dark/light do site
            if (this.options.theme === 'auto') {
                const themeObserver = new MutationObserver(() => this.applyThemeVars());
                themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
            }

            // Intro animada ao entrar na seção Sobre
            const startIntro = () => {
                if (this.options.intro && !reduced) {
                    x.p = 0.62;
                    y.p = -0.55;
                    light.p = 1;
                    slowUntil = performance.now() + 1400;
                    write();
                    wake();
                } else {
                    write();
                }
            };

            if ('IntersectionObserver' in window) {
                const introObserver = new IntersectionObserver((entries) => {
                    if (entries.some(entry => entry.isIntersecting)) {
                        startIntro();
                        introObserver.disconnect();
                    }
                }, { threshold: 0.2 });
                introObserver.observe(root);
            } else {
                startIntro();
            }
        }
    }

    window.ProfileCard = ProfileCard;
})();
