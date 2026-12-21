/**
 * CardSwap (Vanilla JS)
 * Adaptado do componente CardSwap (React Bits) para HTML/CSS/JS puro.
 * Suporta pilha 3D, autoplay, pauseOnHover, parallax, hoverSpread, dim, bounce e draggable.
 */
class CardSwap {
    constructor(container, options = {}) {
        this.root = typeof container === 'string' ? document.querySelector(container) : container;
        if (!this.root) return;

        this.options = {
            width: 460,
            height: 390,
            cardDistance: 60,
            verticalDistance: 70,
            depth: 90,
            skewAmount: 6,
            visibleCards: 4,
            cardRadius: 18,
            delay: 4000,
            speed: 1,
            bounce: 0.35,
            parallax: 0.5,
            hoverSpread: 0.12,
            dim: 0.5,
            autoplay: true,
            pauseOnHover: true,
            draggable: true,
            onCardClick: null,
            onChange: null,
            ...options
        };

        this.stage = this.root.querySelector('.card-swap-stage') || this.root;
        this.cards = Array.from(this.stage.querySelectorAll('.card-swap-card'));
        if (this.cards.length === 0) return;

        this.order = this.cards.map((_, idx) => idx);
        this.isHovered = false;
        this.isAnimating = false;
        this.isDragging = false;
        this.isPausedExternal = false;
        this.autoplayTimer = null;
        this.dropTimer = null;

        this.pointerX = 0;
        this.pointerY = 0;
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.dragDeltaX = 0;
        this.dragDeltaY = 0;
        this.dragMoved = false;
        this.activePointerId = null;

        this.prevBtn = this.root.querySelector('[data-cardswap-prev]');
        this.nextBtn = this.root.querySelector('[data-cardswap-next]');
        this.dotsContainer = this.root.querySelector('[data-cardswap-dots]');
        this.counterEl = this.root.querySelector('[data-cardswap-counter]');
        this.activeTitleEl = this.root.querySelector('[data-cardswap-active-title]');
        this.dots = [];

        this.init();
    }

    getResponsiveMetrics() {
        const vw = window.innerWidth;
        const containerWidth = this.stage.clientWidth || vw;
        const maxCardW = Math.max(260, containerWidth - 36);

        let scale = 1;
        if (vw <= 560) {
            scale = 0.55;
        } else if (vw <= 768) {
            scale = 0.72;
        } else if (vw <= 1024) {
            scale = 0.85;
        }

        const width = Math.min(this.options.width, maxCardW);
        const height = vw <= 560 ? Math.min(this.options.height, 360) : this.options.height;

        return {
            width,
            height,
            cardDistance: Math.round(this.options.cardDistance * scale),
            verticalDistance: Math.round(this.options.verticalDistance * scale),
            depth: Math.round(this.options.depth * scale),
            visibleCards: Math.min(this.options.visibleCards, this.cards.length)
        };
    }

    getEasing() {
        // Mapeia bounce (ex: 0.35) para uma curva com overshoot suave
        const overshoot = 1 + Math.max(0, Math.min(0.8, this.options.bounce)) * 1.45;
        return `cubic-bezier(0.22, ${overshoot.toFixed(2)}, 0.36, 1)`;
    }

    getDurationMs() {
        const speed = Math.max(0.2, this.options.speed || 1);
        return Math.round(680 / speed);
    }

    init() {
        this.stage.style.perspective = '1200px';
        this.cards.forEach((card, idx) => {
            card.dataset.cardIndex = String(idx);
            card.style.borderRadius = `${this.options.cardRadius}px`;
        });

        this.buildDots();
        this.bindEvents();
        this.layout(false);
        this.notifyChange();
        this.startAutoplay();
    }

    buildDots() {
        if (!this.dotsContainer) return;
        this.dotsContainer.innerHTML = '';
        this.dots = this.cards.map((card, idx) => {
            const title = card.querySelector('h3')?.textContent?.trim() || `Projeto ${idx + 1}`;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'card-swap-dot';
            btn.setAttribute('aria-label', `Ver projeto: ${title}`);
            btn.title = title;
            btn.addEventListener('click', () => this.goToOriginalIndex(idx));
            this.dotsContainer.appendChild(btn);
            return btn;
        });
    }

    bindEvents() {
        this._onResize = () => this.layout(false);
        window.addEventListener('resize', this._onResize, { passive: true });

        if (this.prevBtn) {
            this.prevBtn.addEventListener('click', () => this.prev());
        }
        if (this.nextBtn) {
            this.nextBtn.addEventListener('click', () => this.next());
        }

        this.stage.addEventListener('mouseenter', () => {
            this.isHovered = true;
            if (this.options.pauseOnHover) this.stopAutoplay();
            this.layout(true);
        });

        this.stage.addEventListener('mouseleave', () => {
            this.isHovered = false;
            this.pointerX = 0;
            this.pointerY = 0;
            if (this.options.pauseOnHover && !this.isPausedExternal) {
                this.startAutoplay();
            }
            this.layout(true);
        });

        this.stage.addEventListener('mousemove', (e) => {
            if (!this.options.parallax || this.isDragging) return;
            const rect = this.stage.getBoundingClientRect();
            const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
            this.pointerX = Math.max(-1, Math.min(1, nx));
            this.pointerY = Math.max(-1, Math.min(1, ny));
            this.layout(false);
        });

        this.cards.forEach((card) => {
            card.addEventListener('click', (e) => {
                if (this.dragMoved) {
                    this.dragMoved = false;
                    e.preventDefault();
                    return;
                }
                const origIdx = Number(card.dataset.cardIndex);
                const slot = this.order.indexOf(origIdx);
                if (slot === 0) {
                    if (typeof this.options.onCardClick === 'function') {
                        this.options.onCardClick(card, true);
                    }
                } else if (slot > 0) {
                    this.goToOriginalIndex(origIdx);
                }
            });
        });

        if (this.options.draggable) {
            this.stage.addEventListener('pointerdown', (e) => this.onPointerDown(e));
            window.addEventListener('pointermove', (e) => this.onPointerMove(e));
            window.addEventListener('pointerup', (e) => this.onPointerUp(e));
            window.addEventListener('pointercancel', (e) => this.onPointerUp(e));
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.stopAutoplay();
            } else if (!this.isHovered && !this.isPausedExternal) {
                this.startAutoplay();
            }
        });
    }

    onPointerDown(e) {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        const frontCard = this.cards[this.order[0]];
        if (!frontCard || !frontCard.contains(e.target)) return;
        if (this.isAnimating) return;

        this.isDragging = true;
        this.dragMoved = false;
        this.activePointerId = e.pointerId;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.dragDeltaX = 0;
        this.dragDeltaY = 0;
        this.stopAutoplay();
        frontCard.style.transition = 'none';
        frontCard.classList.add('is-dragging');
    }

    onPointerMove(e) {
        if (!this.isDragging || e.pointerId !== this.activePointerId) return;
        this.dragDeltaX = e.clientX - this.dragStartX;
        this.dragDeltaY = e.clientY - this.dragStartY;

        if (Math.hypot(this.dragDeltaX, this.dragDeltaY) > 7) {
            this.dragMoved = true;
        }
        if (!this.dragMoved) return;

        const frontCard = this.cards[this.order[0]];
        const metrics = this.getResponsiveMetrics();
        const basePos = this.computeSlotTransform(0, metrics);
        const rotateZ = Math.max(-14, Math.min(14, this.dragDeltaX * 0.06));

        frontCard.style.transform =
            `translate3d(${basePos.x + this.dragDeltaX}px, ${basePos.y + this.dragDeltaY * 0.45}px, ${basePos.z}px) ` +
            `skewY(${basePos.skewY}deg) rotateZ(${rotateZ}deg)`;
    }

    onPointerUp(e) {
        if (!this.isDragging || e.pointerId !== this.activePointerId) return;
        this.isDragging = false;
        this.activePointerId = null;

        const frontCard = this.cards[this.order[0]];
        if (frontCard) {
            frontCard.classList.remove('is-dragging');
        }

        const threshold = 65;
        if (this.dragMoved && Math.abs(this.dragDeltaX) > threshold) {
            if (this.dragDeltaX < 0) {
                this.next();
            } else {
                this.prev();
            }
        } else if (this.dragMoved && this.dragDeltaY > threshold) {
            this.next();
        } else {
            this.layout(true);
        }

        if (this.dragMoved) {
            setTimeout(() => {
                this.dragMoved = false;
            }, 60);
        }

        if ((!this.options.pauseOnHover || !this.isHovered) && !this.isPausedExternal) {
            this.startAutoplay();
        }
    }

    computeSlotTransform(slot, metrics) {
        const spread = this.isHovered ? 1 + this.options.hoverSpread : 1;
        const maxVisible = Math.max(1, metrics.visibleCards - 1);

        // Centraliza o conjunto visual (frente + cards empilhados acima/direita) dentro do palco
        const stackSpanX = maxVisible * metrics.cardDistance;
        const stackSpanY = maxVisible * metrics.verticalDistance;
        const originX = -(metrics.width / 2) - stackSpanX * 0.42;
        const originY = -(metrics.height / 2) + stackSpanY * 0.46;

        const effectiveSlot = Math.min(slot, metrics.visibleCards);
        const px = this.pointerX * 14 * this.options.parallax * (1 + slot * 0.18);
        const py = this.pointerY * 10 * this.options.parallax * (1 + slot * 0.18);

        const x = originX + effectiveSlot * metrics.cardDistance * spread + px;
        const y = originY - effectiveSlot * metrics.verticalDistance * spread + py;
        const z = -effectiveSlot * metrics.depth;
        const skewY = this.options.skewAmount;

        return { x, y, z, skewY };
    }

    layout(animate = true, droppingIndex = -1) {
        const metrics = this.getResponsiveMetrics();
        const duration = this.getDurationMs();
        const easing = this.getEasing();
        const total = this.cards.length;

        this.order.forEach((cardIdx, slot) => {
            const card = this.cards[cardIdx];
            card.style.width = `${metrics.width}px`;
            card.style.height = `${metrics.height}px`;
            card.style.borderRadius = `${this.options.cardRadius}px`;

            const isVisible = slot < metrics.visibleCards;
            card.classList.toggle('is-front', slot === 0);
            card.classList.toggle('is-hidden-slot', !isVisible);
            card.setAttribute('aria-hidden', slot === 0 ? 'false' : 'true');

            if (cardIdx === droppingIndex) {
                // Card saindo pela frente com efeito drop
                const frontPos = this.computeSlotTransform(0, metrics);
                card.style.transition = `transform ${Math.round(duration * 0.72)}ms cubic-bezier(0.4, 0, 0.2, 1), opacity ${Math.round(duration * 0.55)}ms ease`;
                card.style.zIndex = String(total + 5);
                card.style.opacity = '0';
                card.style.filter = 'brightness(1)';
                card.style.transform =
                    `translate3d(${frontPos.x}px, ${frontPos.y + 140}px, ${frontPos.z + 40}px) ` +
                    `skewY(${frontPos.skewY}deg) rotateZ(-4deg) scale(0.95)`;
                return;
            }

            const pos = this.computeSlotTransform(slot, metrics);
            const dimStep = metrics.visibleCards > 1 ? this.options.dim / (metrics.visibleCards - 1) : 0;
            const brightness = Math.max(0.35, 1 - slot * dimStep);
            const opacity = isVisible ? Math.max(0.35, 1 - slot * (this.options.dim * 0.35)) : 0;

            card.style.transition = animate
                ? `transform ${duration}ms ${easing}, opacity ${Math.round(duration * 0.8)}ms ease, filter ${Math.round(duration * 0.8)}ms ease`
                : 'none';
            card.style.zIndex = String(total - slot);
            card.style.opacity = String(opacity);
            card.style.filter = `brightness(${brightness.toFixed(2)})`;
            card.style.pointerEvents = isVisible ? 'auto' : 'none';
            card.style.transform = `translate3d(${pos.x}px, ${pos.y}px, ${pos.z}px) skewY(${pos.skewY}deg)`;
        });
    }

    next() {
        if (this.isAnimating || this.cards.length < 2) return;
        this.isAnimating = true;
        clearTimeout(this.dropTimer);

        const frontIdx = this.order[0];
        this.layout(true, frontIdx);

        const dropWait = Math.round(this.getDurationMs() * 0.42);
        this.dropTimer = setTimeout(() => {
            const moved = this.order.shift();
            this.order.push(moved);

            // Reposiciona o card que saiu no fundo sem flash
            const backCard = this.cards[moved];
            backCard.style.transition = 'none';
            this.layout(false);
            void backCard.offsetWidth;

            this.layout(true);
            this.notifyChange();

            setTimeout(() => {
                this.isAnimating = false;
            }, Math.round(this.getDurationMs() * 0.45));
        }, dropWait);

        this.resetAutoplay();
    }

    prev() {
        if (this.isAnimating || this.cards.length < 2) return;
        this.isAnimating = true;

        const lastIdx = this.order.pop();
        this.order.unshift(lastIdx);

        const incomingCard = this.cards[lastIdx];
        const metrics = this.getResponsiveMetrics();
        const frontPos = this.computeSlotTransform(0, metrics);

        incomingCard.style.transition = 'none';
        incomingCard.style.opacity = '0';
        incomingCard.style.zIndex = String(this.cards.length + 5);
        incomingCard.style.transform =
            `translate3d(${frontPos.x}px, ${frontPos.y + 120}px, ${frontPos.z + 30}px) ` +
            `skewY(${frontPos.skewY}deg) scale(0.96)`;
        void incomingCard.offsetWidth;

        this.layout(true);
        this.notifyChange();

        setTimeout(() => {
            this.isAnimating = false;
        }, this.getDurationMs());

        this.resetAutoplay();
    }

    goToOriginalIndex(targetIdx) {
        const pos = this.order.indexOf(targetIdx);
        if (pos <= 0 || this.isAnimating) return;

        const head = this.order.splice(0, pos);
        this.order.push(...head);
        this.layout(true);
        this.notifyChange();
        this.resetAutoplay();
    }

    notifyChange() {
        const frontIdx = this.order[0];
        const frontCard = this.cards[frontIdx];
        const title = frontCard?.querySelector('h3')?.textContent?.trim() || '';

        if (this.counterEl) {
            this.counterEl.textContent = `${frontIdx + 1} / ${this.cards.length}`;
        }
        if (this.activeTitleEl) {
            this.activeTitleEl.textContent = title;
        }
        this.dots.forEach((dot, idx) => {
            dot.classList.toggle('active', idx === frontIdx);
        });

        if (typeof this.options.onChange === 'function') {
            this.options.onChange(frontCard, frontIdx);
        }
    }

    startAutoplay() {
        if (!this.options.autoplay || this.cards.length < 2 || this.isPausedExternal) return;
        this.stopAutoplay();
        this.autoplayTimer = setInterval(() => {
            if (!this.isDragging && !document.hidden) {
                this.next();
            }
        }, this.options.delay);
    }

    stopAutoplay() {
        if (this.autoplayTimer) {
            clearInterval(this.autoplayTimer);
            this.autoplayTimer = null;
        }
    }

    resetAutoplay() {
        if (!this.options.autoplay || this.isPausedExternal) return;
        if (this.options.pauseOnHover && this.isHovered) return;
        this.startAutoplay();
    }

    pause() {
        this.isPausedExternal = true;
        this.stopAutoplay();
    }

    resume() {
        this.isPausedExternal = false;
        if (!this.options.pauseOnHover || !this.isHovered) {
            this.startAutoplay();
        }
    }
}
