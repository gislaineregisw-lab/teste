/**
 * Acesso ADM - Script Principal do Portal
 * Single Page Application Logic, Wizard & Modern Toast System
 */

// ================= VIEW SWITCHER =================
function switchView(viewId) {
    document.querySelectorAll('.view').forEach(view => {
        view.classList.remove('active-view');
    });

    const target = document.getElementById(viewId);
    if (target) {
        target.classList.add('active-view');
    }
}

// ================= FORGOT PASSWORD =================
function showForgotSuccess() {
    const btn = document.getElementById('btn-forgot');
    const msg = document.getElementById('forgot-success');
    
    btn.innerHTML = 'Enviando...';
    btn.style.opacity = '0.7';
    
    setTimeout(() => {
        btn.style.display = 'none';
        msg.classList.remove('hidden');
    }, 1200);
}

// ================= TOAST NOTIFICATION SYSTEM =================
function showToast(message) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    // Clear existing toasts so they don't stack up visually
    container.innerHTML = '';

    // Create Toast Element
    const toast = document.createElement('div');
    toast.className = 'toast';
    
    // Add Warning SVG Icon
    toast.innerHTML = `
        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <span>${message}</span>
    `;

    container.appendChild(toast);

    // Auto remove after 4.5 seconds
    setTimeout(() => {
        toast.classList.add('toast-fadeOut');
        // Wait for animation to finish before removing from DOM
        setTimeout(() => toast.remove(), 400); 
    }, 4500);
}

function triggerInputError(inputId) {
    const el = document.getElementById(inputId);
    if (el) {
        el.classList.add('input-error');
        // Remove class after animation string completes (0.4s)
        setTimeout(() => {
            el.classList.remove('input-error');
        }, 500);
    }
}


// ================= WIZARD LOGIC =================
let currentStep = 1;

function initWizard() {
    currentStep = 1;
    updateWizardUI();
}

function nextStep(stepNumber) {
    // Validate Step 1: Invite Token
    if (stepNumber === 1) {
        const tokenInput = document.getElementById('reg-token').value;
        if (!validateTokenStructure(tokenInput)) {
            triggerInputError('reg-token');
            showToast("O token precisa ter de forma exata: 5 números, 10 letras e 2 caracteres especiais.");
            return;
        }
    }

    // Validate Step 2: Email
    if (stepNumber === 2) {
        const emailInput = document.getElementById('reg-email').value;
        if (!validateEmail(emailInput)) {
            triggerInputError('reg-email');
            showToast("Por favor, insira um e-mail válido.");
            return;
        }
    }

    // Validate Step 3: Password Match
    if (stepNumber === 3) {
        const pass = document.getElementById('reg-password').value;
        const confirm = document.getElementById('reg-confirm-password').value;
        
        if (pass.length < 6) {
            triggerInputError('reg-password');
            showToast("A senha deve ter no mínimo 6 caracteres.");
            return;
        }
        
        if (pass !== confirm) {
            triggerInputError('reg-confirm-password');
            showToast("As senhas não coincidem.");
            return;
        }
    }

    // Advance
    currentStep++;
    updateWizardUI();
}

function updateWizardUI() {
    document.querySelectorAll('.indicator').forEach(ind => {
        const step = parseInt(ind.getAttribute('data-step'));
        if (step === currentStep) {
            ind.classList.add('active');
        } else {
            ind.classList.remove('active');
        }
    });

    document.querySelectorAll('.step').forEach(stepEl => {
        stepEl.classList.remove('active-step');
    });

    const targetStep = document.getElementById(`step-${currentStep}`);
    if (targetStep) {
        targetStep.classList.add('active-step');
    }
}


// ================= VALIDATORS =================

/**
 * Validador do Token Rigoroso
 * Regra Específica: Exatos 5 números, 10 letras (upper/lower), 2 caracteres especiais. = 17 chars.
 * Sem restrição de ordem.
 */
function validateTokenStructure(token) {
    if (token.length !== 17) return false;

    const digitsCount = (token.match(/\d/g) || []).length;
    const lettersCount = (token.match(/[a-zA-Z]/g) || []).length;
    const specialsCount = (token.match(/[^a-zA-Z0-9\s]/g) || []).length; 

    return (digitsCount === 5 && lettersCount === 10 && specialsCount === 2);
}

function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(String(email).toLowerCase());
}
