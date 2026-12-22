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
            icon: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M1.5 0h21l-1.91 21.563L11.977 24l-8.564-2.438L1.5 0zm7.031 9.75l-.232-2.718 10.059.003.23-2.622L5.412 4.41l.698 8.01h9.126l-.326 3.426-2.91.804-2.955-.81-.188-2.11H6.248l.33 4.171L12 19.351l5.379-1.443.744-8.157H8.531z"/></svg>'
        },
        {
            color: 'blue',
            label: 'CSS3',
            icon: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M0 0v20.16A3.84 3.84 0 0 0 3.84 24h16.32A3.84 3.84 0 0 0 24 20.16V3.84A3.84 3.84 0 0 0 20.16 0Zm14.256 13.08c1.56 0 2.28 1.08 2.304 2.64h-1.608c.024-.288-.048-.6-.144-.84-.096-.192-.288-.264-.552-.264-.456 0-.696.264-.696.84-.024.576.288.888.768 1.08.72.288 1.608.744 1.92 1.296q.432.648.432 1.656c0 1.608-.912 2.592-2.496 2.592-1.656 0-2.4-1.032-2.424-2.688h1.68c0 .792.264 1.176.792 1.176.264 0 .456-.072.552-.24.192-.312.24-1.176-.048-1.512-.312-.408-.912-.6-1.32-.816q-.828-.396-1.224-.936c-.24-.36-.36-.888-.36-1.536 0-1.44.936-2.472 2.424-2.448m5.4 0c1.584 0 2.304 1.08 2.328 2.64h-1.608c0-.288-.048-.6-.168-.84-.096-.192-.264-.264-.528-.264-.48 0-.72.264-.72.84s.288.888.792 1.08c.696.288 1.608.744 1.92 1.296.264.432.408.984.408 1.656.024 1.608-.888 2.592-2.472 2.592-1.68 0-2.424-1.056-2.448-2.688h1.68c0 .744.264 1.176.792 1.176.264 0 .456-.072.552-.24.216-.312.264-1.176-.048-1.512-.288-.408-.888-.6-1.32-.816-.552-.264-.96-.576-1.2-.936s-.36-.888-.36-1.536c-.024-1.44.912-2.472 2.4-2.448m-11.031.018c.711-.006 1.419.198 1.839.63.432.432.672 1.128.648 1.992H9.336c.024-.456-.096-.792-.432-.96-.312-.144-.768-.048-.888.24-.12.264-.192.576-.168.864v3.504c0 .744.264 1.128.768 1.128a.65.65 0 0 0 .552-.264c.168-.24.192-.552.168-.84h1.776c.096 1.632-.984 2.712-2.568 2.688-1.536 0-2.496-.864-2.472-2.472v-4.032c0-.816.24-1.44.696-1.848.432-.408 1.146-.624 1.857-.63"/></svg>'
        },
        {
            color: 'yellow',
            label: 'JavaScript',
            icon: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M0 0h24v24H0V0zm22.034 18.276c-.175-1.095-.888-2.015-3.003-2.873-.736-.345-1.554-.585-1.797-1.14-.091-.33-.105-.51-.046-.705.15-.646.915-.84 1.515-.66.39.12.75.42.976.9 1.034-.676 1.034-.676 1.755-1.125-.27-.42-.404-.601-.586-.78-.63-.705-1.469-1.065-2.834-1.034l-.705.089c-.676.165-1.32.525-1.71 1.005-1.14 1.291-.811 3.541.569 4.471 1.365 1.02 3.361 1.244 3.616 2.205.24 1.17-.87 1.545-1.966 1.41-.811-.18-1.26-.586-1.755-1.336l-1.83 1.051c.21.48.45.689.81 1.109 1.74 1.756 6.09 1.666 6.871-1.004.029-.09.24-.705.074-1.65l.046.067zm-8.983-7.245h-2.248c0 1.938-.009 3.864-.009 5.805 0 1.232.063 2.363-.138 2.711-.33.689-1.18.601-1.566.48-.396-.196-.597-.466-.83-.855-.063-.105-.11-.196-.127-.196l-1.825 1.125c.305.63.75 1.172 1.324 1.517.855.51 2.004.675 3.207.405.783-.226 1.458-.691 1.811-1.411.51-.93.402-2.07.397-3.346.012-2.054 0-4.109 0-6.179l.004-.056z"/></svg>'
        },
        {
            color: 'teal',
            label: 'React',
            icon: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14.23 12.004a2.236 2.236 0 0 1-2.235 2.236 2.236 2.236 0 0 1-2.236-2.236 2.236 2.236 0 0 1 2.235-2.236 2.236 2.236 0 0 1 2.236 2.236zm2.648-10.69c-1.346 0-3.107.96-4.888 2.622-1.78-1.653-3.542-2.602-4.887-2.602-.41 0-.783.093-1.106.278-1.375.793-1.683 3.264-.973 6.365C1.98 8.917 0 10.42 0 12.004c0 1.59 1.99 3.097 5.043 4.03-.704 3.113-.39 5.588.988 6.38.32.187.69.275 1.102.275 1.345 0 3.107-.96 4.888-2.624 1.78 1.654 3.542 2.603 4.887 2.603.41 0 .783-.09 1.106-.275 1.374-.792 1.683-3.263.973-6.365C22.02 15.096 24 13.59 24 12.004c0-1.59-1.99-3.097-5.043-4.032.704-3.11.39-5.587-.988-6.38-.318-.184-.688-.277-1.092-.278zm-.005 1.09v.006c.225 0 .406.044.558.127.666.382.955 1.835.73 3.704-.054.46-.142.945-.25 1.44-.96-.236-2.006-.417-3.107-.534-.66-.905-1.345-1.727-2.035-2.447 1.592-1.48 3.087-2.292 4.105-2.295zm-9.77.02c1.012 0 2.514.808 4.11 2.28-.686.72-1.37 1.537-2.02 2.442-1.107.117-2.154.298-3.113.538-.112-.49-.195-.964-.254-1.42-.23-1.868.054-3.32.714-3.707.19-.09.4-.127.563-.132zm4.882 3.05c.455.468.91.992 1.36 1.564-.44-.02-.89-.034-1.345-.034-.46 0-.915.01-1.36.034.44-.572.895-1.096 1.345-1.565zM12 8.1c.74 0 1.477.034 2.202.093.406.582.802 1.203 1.183 1.86.372.64.71 1.29 1.018 1.946-.308.655-.646 1.31-1.013 1.95-.38.66-.773 1.288-1.18 1.87-.728.063-1.466.098-2.21.098-.74 0-1.477-.035-2.202-.093-.406-.582-.802-1.204-1.183-1.86-.372-.64-.71-1.29-1.018-1.946.303-.657.646-1.313 1.013-1.954.38-.66.773-1.286 1.18-1.868.728-.064 1.466-.098 2.21-.098zm-3.635.254c-.24.377-.48.763-.704 1.16-.225.39-.435.782-.635 1.174-.265-.656-.49-1.31-.676-1.947.64-.15 1.315-.283 2.015-.386zm7.26 0c.695.103 1.365.23 2.006.387-.18.632-.405 1.282-.66 1.933-.2-.39-.41-.783-.64-1.174-.225-.392-.465-.774-.705-1.146zm3.063.675c.484.15.944.317 1.375.498 1.732.74 2.852 1.708 2.852 2.476-.005.768-1.125 1.74-2.857 2.475-.42.18-.88.342-1.355.493-.28-.958-.646-1.956-1.1-2.98.45-1.017.81-2.01 1.085-2.964zm-13.395.004c.278.96.645 1.957 1.1 2.98-.45 1.017-.812 2.01-1.086 2.964-.484-.15-.944-.318-1.37-.5-1.732-.737-2.852-1.706-2.852-2.474 0-.768 1.12-1.742 2.852-2.476.42-.18.88-.342 1.356-.494zm11.678 4.28c.265.657.49 1.312.676 1.948-.64.157-1.316.29-2.016.39.24-.375.48-.762.705-1.158.225-.39.435-.788.636-1.18zm-9.945.02c.2.392.41.783.64 1.175.23.39.465.772.705 1.143-.695-.102-1.365-.23-2.006-.386.18-.63.406-1.282.66-1.933zM17.92 16.32c.112.493.2.968.254 1.423.23 1.868-.054 3.32-.714 3.708-.147.09-.338.128-.563.128-1.012 0-2.514-.807-4.11-2.28.686-.72 1.37-1.536 2.02-2.44 1.107-.118 2.154-.3 3.113-.54zm-11.83.01c.96.234 2.006.415 3.107.532.66.905 1.345 1.727 2.035 2.446-1.595 1.483-3.092 2.295-4.11 2.295-.22-.005-.406-.05-.553-.132-.666-.38-.955-1.834-.73-3.703.054-.46.142-.944.25-1.438zm4.56.64c.44.02.89.034 1.345.034.46 0 .915-.01 1.36-.034-.44.572-.895 1.095-1.345 1.565-.455-.47-.91-.993-1.36-1.565z"/></svg>'
        },
        {
            color: 'green',
            label: 'Node.js',
            icon: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.998,24c-0.321,0-0.641-0.084-0.922-0.247l-2.936-1.737c-0.438-0.245-0.224-0.332-0.08-0.383 c0.585-0.203,0.703-0.25,1.328-0.604c0.065-0.037,0.151-0.023,0.218,0.017l2.256,1.339c0.082,0.045,0.197,0.045,0.272,0l8.795-5.076 c0.082-0.047,0.134-0.141,0.134-0.238V6.921c0-0.099-0.053-0.192-0.137-0.242l-8.791-5.072c-0.081-0.047-0.189-0.047-0.271,0 L3.075,6.68C2.99,6.729,2.936,6.825,2.936,6.921v10.15c0,0.097,0.054,0.189,0.139,0.235l2.409,1.392 c1.307,0.654,2.108-0.116,2.108-0.89V7.787c0-0.142,0.114-0.253,0.256-0.253h1.115c0.139,0,0.255,0.112,0.255,0.253v10.021 c0,1.745-0.95,2.745-2.604,2.745c-0.508,0-0.909,0-2.026-0.551L2.28,18.675c-0.57-0.329-0.922-0.945-0.922-1.604V6.921 c0-0.659,0.353-1.275,0.922-1.603l8.795-5.082c0.557-0.315,1.296-0.315,1.848,0l8.794,5.082c0.57,0.329,0.924,0.944,0.924,1.603 v10.15c0,0.659-0.354,1.273-0.924,1.604l-8.794,5.078C12.643,23.916,12.324,24,11.998,24z M19.099,13.993 c0-1.9-1.284-2.406-3.987-2.763c-2.731-0.361-3.009-0.548-3.009-1.187c0-0.528,0.235-1.233,2.258-1.233 c1.807,0,2.473,0.389,2.747,1.607c0.024,0.115,0.129,0.199,0.247,0.199h1.141c0.071,0,0.138-0.031,0.186-0.081 c0.048-0.054,0.074-0.123,0.067-0.196c-0.177-2.098-1.571-3.076-4.388-3.076c-2.508,0-4.004,1.058-4.004,2.833 c0,1.925,1.488,2.457,3.895,2.695c2.88,0.282,3.103,0.703,3.103,1.269c0,0.983-0.789,1.402-2.642,1.402 c-2.327,0-2.839-0.584-3.011-1.742c-0.02-0.124-0.126-0.215-0.253-0.215h-1.137c-0.141,0-0.254,0.112-0.254,0.253 c0,1.482,0.806,3.248,4.655,3.248C17.501,17.007,19.099,15.91,19.099,13.993z"/></svg>'
        },
        {
            color: 'indigo',
            label: 'Python',
            icon: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.858 0c-.978.005-1.913.088-2.736.234C6.7.662 6.26 1.558 6.26 3.21v2.182h5.725v.727H4.111c-1.664 0-3.121 1-3.577 2.903-.526 2.181-.549 3.542 0 5.82.407 1.694 1.379 2.902 3.043 2.902h1.969v-2.616c0-1.89 1.635-3.557 3.576-3.557h5.72c1.591 0 2.862-1.31 2.862-2.91v-5.45c0-1.553-1.309-2.718-2.863-2.977A18 18 0 0 0 11.858 0M8.762 1.755c.591 0 1.074.491 1.074 1.095 0 .601-.483 1.087-1.074 1.087A1.08 1.08 0 0 1 7.688 2.85c0-.604.48-1.095 1.074-1.095m9.656 4.364v2.543c0 1.971-1.671 3.63-3.577 3.63H9.122c-1.566 0-2.862 1.34-2.862 2.91v5.452c0 1.551 1.349 2.464 2.862 2.91 1.813.532 3.55.628 5.72 0 1.44-.418 2.862-1.258 2.862-2.91V18.47h-5.719v-.727h8.582c1.664 0 2.284-1.16 2.862-2.903.598-1.793.573-3.518 0-5.819-.41-1.656-1.196-2.903-2.862-2.903zm-3.216 13.807a1.08 1.08 0 0 1 1.074 1.088c0 .604-.48 1.094-1.074 1.094-.592 0-1.075-.49-1.075-1.094 0-.601.483-1.088 1.075-1.088"/></svg>'
        },
        {
            color: 'green',
            label: 'MongoDB',
            icon: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.193 9.555c-1.264-5.58-4.252-7.414-4.573-8.115-.28-.394-.53-.954-.735-1.44-.036.495-.055.685-.523 1.184-.723.566-4.438 3.682-4.74 10.02-.282 5.912 4.27 9.435 4.888 9.884l.07.05A73.49 73.49 0 0111.91 24h.481c.114-1.032.284-2.056.51-3.07.417-.296.604-.463.85-.693a11.342 11.342 0 003.639-8.464c.01-.814-.103-1.662-.197-2.218zm-5.336 8.195s0-8.291.275-8.29c.213 0 .49 10.695.49 10.695-.381-.045-.765-1.76-.765-2.405z"/></svg>'
        },
        {
            color: 'purple',
            label: 'GitHub',
            icon: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>'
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
        tint: '#dfdfdf',
        tintOpacity: 0.2,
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
