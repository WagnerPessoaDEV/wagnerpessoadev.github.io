// --- 1. Efeito de Digitação (Typewriter) ---
const textElement = document.getElementById('typewriter');
const words = ["Front-End", "Web", "E-commerce"];
let wordIndex = 0;
let charIndex = 0;
let isDeleting = false;

function type() {
    // Palavra atualmente exibida na animação
    const currentWord = words[wordIndex];
    
    if (isDeleting) {
        textElement.textContent = currentWord.substring(0, charIndex - 1);
        charIndex--;
    } else {
        textElement.textContent = currentWord.substring(0, charIndex + 1);
        charIndex++;
    }

    let typeSpeed = isDeleting ? 50 : 150;

    if (!isDeleting && charIndex === currentWord.length) {
        typeSpeed = 2000; // Pausa no final da palavra
        isDeleting = true;
    } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        wordIndex = (wordIndex + 1) % words.length;
        typeSpeed = 500;
    }

    setTimeout(type, typeSpeed);
}

document.addEventListener('DOMContentLoaded', type);


// --- 1.5 TEMA DARK/LIGHT MODE ---
const themeToggle = document.getElementById('themeToggle');

function applyTheme(theme) {
    // O tema claro é aplicado via classe no body; o escuro é o padrão
    const isLightMode = theme === 'light';
    document.body.classList.toggle('light-mode', isLightMode);
    document.documentElement.setAttribute('data-theme', theme);

    if (themeToggle) {
        const isDarkMode = !isLightMode;
        themeToggle.checked = isDarkMode;
        themeToggle.setAttribute('aria-checked', String(isDarkMode));
    }
}

// Verifica preferência salva ou preferência do sistema
const savedTheme = localStorage.getItem('theme') ||
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

applyTheme(savedTheme);

// Toggle do tema
if (themeToggle) {
    themeToggle.addEventListener('change', () => {
        const newTheme = themeToggle.checked ? 'dark' : 'light';
        applyTheme(newTheme);
        localStorage.setItem('theme', newTheme);
    });
}

// --- 1.6 CONTROLE DA ANIMAÇÃO DE BACKGROUND ---
const bgAnimToggle = document.getElementById('bgAnimToggle');

function applyBgAnimationState(enabled) {
    document.body.classList.toggle('bg-animation-off', !enabled);
    if (bgAnimToggle) {
        bgAnimToggle.classList.toggle('is-off', !enabled);
        bgAnimToggle.setAttribute('aria-pressed', String(enabled));
        const label = enabled ? 'Desligar animação do background' : 'Ligar animação do background';
        bgAnimToggle.setAttribute('aria-label', label);
        bgAnimToggle.title = label;
    }
}

const savedBgAnimation = localStorage.getItem('bgAnimation');
applyBgAnimationState(savedBgAnimation !== 'off');

if (bgAnimToggle) {
    bgAnimToggle.addEventListener('click', () => {
        const isCurrentlyOff = document.body.classList.contains('bg-animation-off');
        const nextEnabled = isCurrentlyOff;
        applyBgAnimationState(nextEnabled);
        localStorage.setItem('bgAnimation', nextEnabled ? 'on' : 'off');
    });
}

// --- 2. Scroll Reveal (Elementos aparecem ao rolar) ---
const observerOptions = {
    threshold: 0.15
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        // Ativa a animação apenas quando o elemento entra na tela
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
        }
    });
}, observerOptions);

document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

// --- 2.5 Tabs do Sobre ---
const aboutTabs = document.querySelectorAll('.about-tab');
const aboutPanels = document.querySelectorAll('.about-panel');

function setActiveAboutTab(tab) {
    // Troca a aba ativa e sincroniza o painel correspondente
    const target = tab.dataset.tab;
    if (!target) return;

    aboutTabs.forEach(btn => {
        const isActive = btn === tab;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
        btn.setAttribute('tabindex', isActive ? '0' : '-1');
    });

    aboutPanels.forEach(panel => {
        panel.classList.toggle('active', panel.dataset.panel === target);
    });
}

if (aboutTabs.length && aboutPanels.length) {
    const initialTab = document.querySelector('.about-tab.active') || aboutTabs[0];
    if (initialTab) setActiveAboutTab(initialTab);
    aboutTabs.forEach(tab => {
        tab.addEventListener('click', () => setActiveAboutTab(tab));
    });
}


// --- 3. Efeito 3D Tilt nos Cards e Folder (Vanilla JS puro) ---
const cards = document.querySelectorAll('.project-card:not(.project-placeholder):not(.folder-source-card):not(.folder-doc-card)');

cards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        
        const rotateX = ((y - centerY) / centerY) * -10; // Rotação max 10deg
        const rotateY = ((x - centerX) / centerX) * 10;

        card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
    });

    card.addEventListener('mouseleave', () => {
        card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) scale(1)';
    });
});

let projectsFolder = null;

const modal = document.getElementById('project-modal');
const modalTitle = modal.querySelector('.modal-title');
const modalDesc = modal.querySelector('.modal-desc');
const modalImg = modal.querySelector('.modal-img');
const modalVideo = modal.querySelector('.modal-video');
const modalTags = modal.querySelector('.modal-tags');
const modalVisit = modal.querySelector('.modal-visit');
const modalClose = modal.querySelector('.modal-close');
const modalYear = modal.querySelector('.modal-year');
const modalRole = modal.querySelector('.modal-role');
const modalRoleIcon = modal.querySelector('.modal-role-icon');
const modalCategory = modal.querySelector('.modal-category');
const modalCategoryItem = modal.querySelector('.modal-category-item');
const modalFeatures = modal.querySelector('.modal-features');

function getRoleIconClass(role) {
    // Define o ícone do modal conforme o tipo de atuação no projeto
    const normalized = (role || '').toLowerCase();

    if (/cyber|security|seguran/.test(normalized)) return 'fa-shield-halved';
    if (/front|ui|ux|design/.test(normalized)) return 'fa-code';
    if (/full stack|backend|back-end|api|server/.test(normalized)) return 'fa-laptop-code';
    if (/mobile|android|ios/.test(normalized)) return 'fa-mobile-screen-button';

    return 'fa-user-tag';
}

function normalizeProjectUrl(rawUrl) {
    // Corrige URLs incompletas para evitar links quebrados no botão "visitar"
    if (!rawUrl) return '#';
    const trimmed = rawUrl.trim();
    if (/^https?:\/[^/]/i.test(trimmed)) {
        return trimmed.replace(/^https?:\//i, match => `${match}/`);
    }
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (trimmed.startsWith('www.')) return `https://${trimmed}`;
    return trimmed;
}

function openModal(card) {
    // Coleta dados do card clicado e preenche o conteúdo do modal
    const title = card.querySelector('h3')?.textContent || '';
    const detailsRaw = card.dataset.details || card.querySelector('p')?.textContent || '';
    const cardImage = card.querySelector('.project-img-container img');
    const cardVideo = card.querySelector('.project-img-container video');
    const videoSource = cardVideo?.querySelector('source')?.src || cardVideo?.currentSrc || cardVideo?.src || '';
    const imageSource = cardImage?.src || card.querySelector('.project-img')?.src || '';
    const tags = Array.from(card.querySelectorAll('.tech-tags span')).map(el => el.textContent);
    const url = normalizeProjectUrl(card.dataset.url || '#');
    
    // Novos campos
    const year = card.dataset.year || '2023';
    const role = card.dataset.role || 'Desenvolvedor';
    const category = card.dataset.category || '';
    modalTitle.textContent = title;
    if (/[;\n•]/.test(detailsRaw)) {
        // Converte descrições em lista visual quando houver separadores
        const lines = detailsRaw.split(/;|\n|•/).map(s => s.trim()).filter(Boolean);
        modalDesc.innerHTML = lines.map(l => `• ${l}`).join('<br>');
    } else {
        modalDesc.textContent = detailsRaw;
    }
    if (videoSource && modalVideo) {
        // Prioriza vídeo quando existir mídia em formato de vídeo
        modalVideo.src = videoSource;
        const cardPoster = cardVideo?.getAttribute('poster');
        if (cardPoster) {
            modalVideo.poster = cardPoster;
        } else {
            modalVideo.removeAttribute('poster');
        }
        modalVideo.style.display = 'block';
        modalImg.style.display = 'none';
        modalImg.removeAttribute('src');

        const playPromise = modalVideo.play();
        if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {});
        }
    } else {
        // Caso não exista vídeo, usa imagem estática do projeto
        modalImg.src = imageSource;
        modalImg.style.display = 'block';
        if (modalVideo) {
            modalVideo.pause();
            modalVideo.removeAttribute('src');
            modalVideo.removeAttribute('poster');
            modalVideo.style.display = 'none';
        }
    }
    modalTags.innerHTML = tags.map(t => `<span>${t}</span>`).join('');
    const feats = (card.dataset.features || '').split(';').map(s => s.trim()).filter(Boolean);
    if (modalFeatures) {
        modalFeatures.innerHTML = feats.map(f => `<li>${f}</li>`).join('');
        const subtitle = modal.querySelector('.modal-subtitle');
        if (feats.length === 0) {
            modalFeatures.style.display = 'none';
            if (subtitle) subtitle.style.display = 'none';
        } else {
            modalFeatures.style.display = '';
            if (subtitle) subtitle.style.display = '';
        }
    }
    modalVisit.href = url;
    
    if (modalYear) modalYear.textContent = year;
    if (modalRole) modalRole.textContent = role;
    if (modalCategory) {
        modalCategory.textContent = category;
        if (modalCategoryItem) {
            modalCategoryItem.style.display = category ? 'inline-flex' : 'none';
        }
    }
    if (modalRoleIcon) {
        modalRoleIcon.className = `fas modal-role-icon ${getRoleIconClass(role)}`;
    }

    modal.classList.add('active');
}

function closeModal() {
    // Garante parada do vídeo e limpeza da mídia para não continuar tocando em segundo plano
    if (modalVideo) {
        modalVideo.pause();
        modalVideo.currentTime = 0;
        modalVideo.removeAttribute('src');
        modalVideo.removeAttribute('poster');
        modalVideo.style.display = 'none';
    }
    if (modalImg) {
        modalImg.removeAttribute('src');
        modalImg.style.display = 'none';
    }
    modal.classList.remove('active');
    if (projectsFolder) {
        projectsFolder.clearFocus();
    }
}

cards.forEach(card => {
    card.addEventListener('click', () => openModal(card));
});

if (typeof ProfileCard === 'function' && document.getElementById('aboutProfileCard')) {
    new ProfileCard('#aboutProfileCard', {
        avatarUrl: 'imagens/WagnerPessoa (20).png',
        miniAvatarUrl: 'imagens/WagnerPerfil.png',
        name: 'Wagner Pessoa',
        title: 'Desenvolvedor Front-End & QA',
        handle: 'wagnerpessoadev',
        status: 'Online',
        statusColor: '#22c55e',
        contactText: 'Contato',
        showUserInfo: true,
        theme: 'auto',
        radius: 16,
        holo: 0.8,
        glare: 0.5,
        enableTilt: true,
        tiltStrength: 12,
        parallax: 8,
        intro: true,
        onContactClick: () => {
            const contactSection = document.getElementById('contact');
            if (contactSection) {
                contactSection.scrollIntoView({ behavior: 'smooth' });
                const nameInput = contactSection.querySelector('[name="name"]');
                if (nameInput) {
                    setTimeout(() => nameInput.focus({ preventScroll: true }), 600);
                }
            }
        }
    });
}

if (typeof GlassIcons === 'function' && document.getElementById('skillsGlassIcons')) {
    const skillItems = [
        {
            color: 'orange',
            label: 'HTML5',
            icon: '<img src="imagens/html-5.png" alt="HTML5" class="glass-icon-img" draggable="false">'
        },
        {
            color: 'blue',
            label: 'CSS3',
            icon: '<img src="imagens/css-3.png" alt="CSS3" class="glass-icon-img" draggable="false">'
        },
        {
            color: 'yellow',
            label: 'JavaScript',
            icon: '<img src="imagens/js.png" alt="JavaScript" class="glass-icon-img" draggable="false">'
        },
        {
            color: 'teal',
            label: 'React',
            icon: '<i class="fab fa-react" aria-hidden="true" style="color: #61DAFB;"></i>'
        },
        {
            color: 'green',
            label: 'Node.js',
            icon: '<i class="fab fa-node-js" aria-hidden="true"></i>'
        },
        {
            color: 'indigo',
            label: 'Python',
            icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.762" cy="2.846" r="1.15" fill="#ffffff"/><circle cx="15.202" cy="21.017" r="1.15" fill="#ffffff"/><path fill="#387EB8" d="M11.858 0c-.978.005-1.913.088-2.736.234C6.7.662 6.26 1.558 6.26 3.21v2.182h5.725v.727H4.111c-1.664 0-3.121 1-3.577 2.903-.526 2.181-.549 3.542 0 5.82.407 1.694 1.379 2.902 3.043 2.902h1.969v-2.616c0-1.89 1.635-3.557 3.576-3.557h5.72c1.591 0 2.862-1.31 2.862-2.91v-5.45c0-1.553-1.309-2.718-2.863-2.977A18 18 0 0 0 11.858 0M8.762 1.755c.591 0 1.074.491 1.074 1.095 0 .601-.483 1.087-1.074 1.087A1.08 1.08 0 0 1 7.688 2.85c0-.604.48-1.095 1.074-1.095z"/><path fill="#FFD43B" d="M18.418 6.119v2.543c0 1.971-1.671 3.63-3.577 3.63H9.122c-1.566 0-2.862 1.34-2.862 2.91v5.452c0 1.551 1.349 2.464 2.862 2.91 1.813.532 3.55.628 5.72 0 1.44-.418 2.862-1.258 2.862-2.91V18.47h-5.719v-.727h8.582c1.664 0 2.284-1.16 2.862-2.903.598-1.793.573-3.518 0-5.819-.41-1.656-1.196-2.903-2.862-2.903zm-3.216 13.807a1.08 1.08 0 0 1 1.074 1.088c0 .604-.48 1.094-1.074 1.094-.592 0-1.075-.49-1.075-1.094 0-.601.483-1.088 1.075-1.088z"/></svg>'
        },
        {
            color: 'green',
            label: 'MongoDB',
            icon: '<img src="imagens/mongodb.svg" alt="MongoDB" class="glass-icon-img" draggable="false">'
        },
        {
            color: 'purple',
            label: 'GitHub',
            icon: '<img src="imagens/github.png" alt="GitHub" class="glass-icon-img" draggable="false">'
        }
    ];

    new GlassIcons('#skillsGlassIcons', {
        items: skillItems,
        size: 82,
        gap: 66,
        columns: 4,
        marquee: true,
        marqueeDuration: 34,
        roundness: 0.6,
        refraction: 0.8,
        bevel: 0.6,
        dispersion: 0,
        frost: 0.2,
        shine: 0.85,
        tint: 'auto',
        tintOpacity: 'auto',
        plate: 'tilt',
        tilt: 30,
        spread: 0.5,
        hover: 'press',
        parallax: 1,
        labels: 'hover',
        intro: true,
        theme: 'auto'
    });
}

if (typeof Folder === 'function' && document.getElementById('projectsFolder')) {
    projectsFolder = new Folder('#projectsFolder', {
        label: 'Projetos',
        mode: 'flap',
        variant: 'solid',
        layout: 'spread',
        color: '#3d8bff',
        paperColor: '#ffffff',
        tabPosition: 'right',
        openOn: 'click',
        size: 1.3,
        frost: 0.25,
        tilt: 0.5,
        speed: 1,
        bounce: 0.4,
        peek: true,
        intro: true,
        draggable: true,
        zoomOnClick: true,
        theme: 'auto',
        onItemClick: (itemEl) => openModal(itemEl)
    });
}

modalClose.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
});

// --- 4. Menu Mobile (Hamburger) e GooeyNav ---
const navToggle = document.getElementById('navToggle');
const siteHeader = document.querySelector('header');
const siteMenuEl = document.getElementById('site-menu');
let gooeyNavInstance = null;
let scrollSpyLockUntil = 0;

function closeMobileMenu() {
    // Fecha o menu mobile e atualiza atributo de acessibilidade
    if (!siteHeader || !navToggle) return;
    siteHeader.classList.remove('nav-open');
    navToggle.setAttribute('aria-expanded', 'false');
}

if (typeof GooeyNav === 'function' && siteMenuEl) {
    gooeyNavInstance = new GooeyNav(siteMenuEl, {
        initialActiveIndex: 0,
        theme: 'auto',
        size: 'md',
        frame: true,
        animationTime: 600,
        particleCount: 15,
        timeVariance: 300,
        spread: 56,
        gooeyness: 0.5,
        wobble: 0.5,
        hoverEffect: true,
        onChange: () => {
            scrollSpyLockUntil = performance.now() + 850;
            closeMobileMenu();
        }
    });

    const sectionIds = ['hero', 'about', 'skills', 'projects', 'contact'];
    const sectionEls = sectionIds.map(id => document.getElementById(id)).filter(Boolean);

    if (sectionEls.length && 'IntersectionObserver' in window) {
        const navSpyObserver = new IntersectionObserver((entries) => {
            if (performance.now() < scrollSpyLockUntil) return;
            const visibleEntry = entries
                .filter(entry => entry.isIntersecting)
                .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
            if (!visibleEntry) return;
            const idx = sectionIds.indexOf(visibleEntry.target.id);
            if (idx !== -1 && gooeyNavInstance) {
                gooeyNavInstance.setActive(idx, true);
            }
        }, { rootMargin: '-35% 0px -45% 0px', threshold: [0.1, 0.35, 0.6] });

        sectionEls.forEach(el => navSpyObserver.observe(el));
    }
}

if (navToggle && siteHeader) {
    navToggle.addEventListener('click', () => {
        const isOpen = siteHeader.classList.toggle('nav-open');
        navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    if (siteMenuEl) {
        siteMenuEl.addEventListener('click', (e) => {
            if (e.target.closest('a')) {
                closeMobileMenu();
            }
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeMobileMenu();
    });
}

// --- 5. Header oculto no mobile (revela ao tocar no topo) ---
const mobileHeaderQuery = window.matchMedia('(max-width: 560px)');
let headerHideTimer = null;

function setHeaderHiddenState(shouldHide) {
    // Só esconde header no mobile e quando menu não está aberto
    if (!siteHeader) return;
    if (shouldHide && !siteHeader.classList.contains('nav-open')) {
        siteHeader.classList.add('mobile-hidden');
    } else {
        siteHeader.classList.remove('mobile-hidden');
    }
}

function revealHeaderTemporarily() {
    // Mostra o header temporariamente após toque no topo da tela
    if (!siteHeader) return;
    setHeaderHiddenState(false);
    if (headerHideTimer) {
        clearTimeout(headerHideTimer);
    }
    headerHideTimer = setTimeout(() => {
        if (mobileHeaderQuery.matches && window.scrollY > 0) {
            setHeaderHiddenState(true);
        }
    }, 2200);
}

function handleHeaderVisibility() {
    // Regra de exibição do header com base em largura e posição do scroll
    if (!siteHeader) return;
    if (!mobileHeaderQuery.matches) {
        setHeaderHiddenState(false);
        return;
    }
    if (window.scrollY === 0) {
        setHeaderHiddenState(false);
        return;
    }
    setHeaderHiddenState(true);
}

window.addEventListener('scroll', handleHeaderVisibility, { passive: true });
window.addEventListener('touchstart', (event) => {
    if (!mobileHeaderQuery.matches) return;
    const touch = event.touches[0];
    if (touch && touch.clientY <= 60) {
        revealHeaderTemporarily();
    }
}, { passive: true });
mobileHeaderQuery.addEventListener('change', handleHeaderVisibility);
handleHeaderVisibility();

// --- 6. Envio do Formulário de Contato ---
const contactForm = document.getElementById('contactForm');
const contactStatus = document.getElementById('contactStatus');

if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const nameInput = contactForm.querySelector('[name="name"]');
        const emailInput = contactForm.querySelector('[name="email"]');
        const messageInput = contactForm.querySelector('[name="message"]');

        const name = nameInput ? nameInput.value.trim() : '';
        const email = emailInput ? emailInput.value.trim() : '';
        const message = messageInput ? messageInput.value.trim() : '';

        if (!name || !email || !message) {
            if (contactStatus) {
                contactStatus.className = 'contact-status error';
                contactStatus.textContent = 'Por favor, preencha todos os campos antes de enviar.';
            }
            return;
        }

        const subject = encodeURIComponent(`Contato através do Portfólio - ${name}`);
        const body = encodeURIComponent(`Olá Wagner,\n\nMeu nome é ${name} (${email}).\n\nMensagem:\n${message}\n\nEnviado através do site wagnerpessoa.me`);
        const mailtoUrl = `mailto:wagnerpessoa.dev@gmail.com?subject=${subject}&body=${body}`;

        if (contactStatus) {
            contactStatus.className = 'contact-status success';
            contactStatus.textContent = 'Abrindo seu cliente de e-mail para envio...';
        }

        window.location.href = mailtoUrl;

        setTimeout(() => {
            contactForm.reset();
            if (contactStatus) {
                contactStatus.textContent = 'Mensagem encaminhada. Aguardo sua mensagem!';
            }
        }, 2500);
    });
}
