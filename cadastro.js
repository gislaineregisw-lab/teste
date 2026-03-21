// ===== CONFIGURACAO DE INTEGRACAO =====
var GOOGLE_SHEETS_URL = 'https://script.google.com/macros/s/AKfycby_xHXaeO6xRVD0WkJzsgt-Yh0fGQuJx_Vk8hgKXSZgfyH7cNWLJrlTB28eHziXr0i_/exec';
var WEBHOOK_URLS = [
    '', // Webhook 1 (Make, Zapier, n8n, etc.)
    '', // Webhook 2
    '', // Webhook 3
];
// IMPORTANTE: Se mudar GOOGLE_SHEETS_URL, atualize tambem APPS_SCRIPT_URL em script.js
// ======================================
var ACCESS_TOKEN_STORAGE_KEY = 'benzecaoAccessToken';
var ACCESS_PHONE_STORAGE_KEY = 'benzecaoAccessPhone';
var ACCESS_EXPIRES_AT_STORAGE_KEY = 'benzecaoAccessExpiresAt';
var ACCESS_VALIDATION_RETRY_LIMIT = 3;
var ACCESS_VALIDATION_RETRY_DELAY_MS = 400;

function getAccessSession() {
    try {
        var token = sessionStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
        var phone = sessionStorage.getItem(ACCESS_PHONE_STORAGE_KEY);
        var expiresAt = sessionStorage.getItem(ACCESS_EXPIRES_AT_STORAGE_KEY);

        if (!token || !phone || !expiresAt) {
            return null;
        }

        return {
            token: token,
            phone: phone,
            expiresAt: expiresAt
        };
    } catch (err) {
        return null;
    }
}

function clearAccessSession() {
    try {
        sessionStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
        sessionStorage.removeItem(ACCESS_PHONE_STORAGE_KEY);
        sessionStorage.removeItem(ACCESS_EXPIRES_AT_STORAGE_KEY);
    } catch (err) {}
}

function resolveLandingPathForCurrentPage() {
    var pathname = window.location.pathname || '';
    var legacyBase = '/benzecao/';
    var legacyIndex = pathname.indexOf(legacyBase);

    if (legacyIndex !== -1) {
        return pathname.slice(0, legacyIndex + legacyBase.length);
    }

    return '/';
}

function redirectToLanding(accessState) {
    clearAccessSession();

    var url = new URL(resolveLandingPathForCurrentPage(), window.location.origin);
    url.searchParams.set('access', accessState || 'required');
    window.location.replace(url.toString());
}

function classifyAccessState(reason) {
    if (/expir/i.test(reason || '')) {
        return 'expired';
    }

    return 'required';
}

function unlockProtectedCadastro() {
    document.documentElement.classList.remove('protected-loading');
    document.documentElement.classList.add('protected-ready');
}

function validateAccessSession(accessSession) {
    if (!GOOGLE_SHEETS_URL || !accessSession) {
        return Promise.resolve({ authorized: false, accessState: 'required' });
    }

    function shouldRetryAccessValidation(reason) {
        return /nao encontrado|indisponivel|ausente/i.test(reason || '');
    }

    function wait(ms) {
        return new Promise(function(resolve) {
            setTimeout(resolve, ms);
        });
    }

    function runValidationAttempt(attempt) {
        return fetch(GOOGLE_SHEETS_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
            body: JSON.stringify({
                action: 'validateAccess',
                telefone: accessSession.phone,
                accessToken: accessSession.token
            })
        })
        .then(function(res) { return res.json(); })
        .then(function(data) {
            if (data.authorized) {
                if (data.telefoneNormalizado) {
                    accessSession.phone = data.telefoneNormalizado;
                    sessionStorage.setItem(ACCESS_PHONE_STORAGE_KEY, data.telefoneNormalizado);
                }

                if (data.accessExpiresAt) {
                    accessSession.expiresAt = data.accessExpiresAt;
                    sessionStorage.setItem(ACCESS_EXPIRES_AT_STORAGE_KEY, data.accessExpiresAt);
                }

                return { authorized: true, accessSession: accessSession };
            }

            if (attempt < ACCESS_VALIDATION_RETRY_LIMIT && shouldRetryAccessValidation(data.reason)) {
                return wait(ACCESS_VALIDATION_RETRY_DELAY_MS).then(function() {
                    return runValidationAttempt(attempt + 1);
                });
            }

            console.warn('[Benzecao] validateAccess negado:', data.reason || 'Sem motivo informado');
            return {
                authorized: false,
                accessState: classifyAccessState(data.reason)
            };
        });
    }

    return runValidationAttempt(1);
}

// Coleta todos os dados do formulario e envia para Google Sheets + Webhook (fire-and-forget)
function coletarEEnviarDados(accessSession) {
    var telefone = accessSession && accessSession.phone ? accessSession.phone : 'numero_desconhecido';

    var catEl = document.querySelector('input[name="category"]:checked');
    var categoria = catEl ? catEl.value : '';

    var formatEl = document.querySelector('input[name="format"]:checked');
    var formato = formatEl ? formatEl.value : 'Presencial';

    var acompanhantes = [];
    var compNames = document.querySelectorAll('.comp-name');
    var compPhones = document.querySelectorAll('.comp-phone');
    for (var i = 0; i < compNames.length; i++) {
        var nome = compNames[i].value.trim();
        var tel = compPhones[i].value.trim();
        if (nome || tel) {
            acompanhantes.push({ nome: nome, telefone: tel });
        }
    }

    var recorrenciaRaw = localStorage.getItem('recurrence_' + telefone);
    var recorrencia = recorrenciaRaw ? parseInt(recorrenciaRaw) : 0;

    var payload = {
        action: 'saveInscricao',
        timestamp: new Date().toISOString(),
        nome: document.getElementById('fullName').value.trim(),
        email: document.getElementById('email').value.trim(),
        telefone: telefone,
        accessToken: accessSession && accessSession.token ? accessSession.token : '',
        categoria: categoria,
        formato: formato,
        nomeBebe: document.getElementById('babyName').value.trim(),
        acompanhantes: JSON.stringify(acompanhantes),
        desafioEspiritual: (document.getElementById('difficulty').value || '').trim(),
        marketingOptIn: document.getElementById('marketingOptIn').checked,
        cidadeUsuario: window.cidadeUsuario || '',
        distanciaGoiania: window.distanciaKm || -1,
        isFarAway: window.isFarAway || false,
        recorrencia: recorrencia,
        userAgent: navigator.userAgent,
        paginaOrigem: window.location.href
    };

    // Enviar para Google Sheets (fire-and-forget)
    if (GOOGLE_SHEETS_URL) {
        fetch(GOOGLE_SHEETS_URL, {
            method: 'POST',
            mode: 'no-cors',
            body: JSON.stringify(payload)
        }).catch(function(err) {
            console.error('[Benzecao] Erro ao enviar para Google Sheets:', err);
        });
    }

    // Enviar para Webhooks genericos (fire-and-forget)
    WEBHOOK_URLS.forEach(function(url) {
        if (url) {
            fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            }).catch(function(err) {
                console.error('[Benzecao] Erro ao enviar para Webhook:', err);
            });
        }
    });
}

// Lógica inteligente de Goiânia vs Online
window.toggleOnlineOption = function() {
    const onlineBlock = document.getElementById('onlineOptionBlock');
    const formatRbs = document.querySelectorAll('input[name="format"]');
    
    if (window.isFarAway) {
        onlineBlock.style.display = 'block';
        formatRbs.forEach(rb => rb.required = true);
    } else {
        onlineBlock.style.display = 'none';
        formatRbs.forEach(rb => {
            rb.required = false;
            rb.checked = false; // reset
        });
    }
};

// Lógica de Máscara de Telefone (UX/UI) Automática
window.applyPhoneMask = function(input) {
    let v = input.value.replace(/\D/g, ''); // só extrai números
    if (v.length > 2) v = `(${v.slice(0, 2)}) ` + v.slice(2);
    if (v.length > 10) v = v.slice(0, 10) + '-' + v.slice(10);
    if (v.length > 15) v = v.slice(0, 15); // limite formatado
    input.value = v;
};

// Lógica inteligente de Companhias e Avatares
window.toggleAvatars = function() {
    const cat = document.querySelector('input[name="category"]:checked');
    const step2 = document.getElementById('cadStep2');
    const inputs = document.querySelectorAll('#cadStep2 input');
    const babyBlock = document.getElementById('babyNameBlock');
    const babyInput = document.getElementById('babyName');

    if (cat && (cat.value === 'Família' || cat.value === 'Grupo de Amigos')) {
        step2.style.display = 'block';
        inputs.forEach(i => i.required = true);
    } else {
        step2.style.display = 'none';
        inputs.forEach(i => {
            i.required = false;
            i.value = '';
        });
    }

    if (cat && cat.value === 'Bebê/Criança') {
        babyBlock.style.display = 'block';
        babyInput.required = true;
    } else {
        babyBlock.style.display = 'none';
        babyInput.required = false;
        babyInput.value = '';
    }
};

function initProtectedCadastro(accessSession) {
    unlockProtectedCadastro();

    // --- INTELIGÊNCIA GEOGRÁFICA (Haversine & IP API) ---
    window.isFarAway = false;

    function deg2rad(deg) { return deg * (Math.PI/180); }
    function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
        const R = 6371; 
        const dLat = deg2rad(lat2-lat1);  
        const dLon = deg2rad(lon2-lon1); 
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon/2) * Math.sin(dLon/2); 
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
        return R * c; 
    }
    
    // Coordenadas de Goiânia: -16.6869, -49.2643
    fetch('https://ipapi.co/json/')
        .then(res => res.json())
        .then(data => {
            if(data && data.latitude && data.longitude) {
                const dist = getDistanceFromLatLonInKm(-16.6869, -49.2643, data.latitude, data.longitude);
                window.distanciaKm = parseFloat(dist.toFixed(2));
                window.cidadeUsuario = (data.city || '') + (data.region ? ', ' + data.region : '');
                console.log('Distância de GYN:', dist.toFixed(2), 'km', '| Cidade:', window.cidadeUsuario);
                // Filtro de Comprometimento: 250km de raio (engloba Brasília e todo o Entorno)
                if(dist > 250) {
                    window.isFarAway = true;
                } else {
                    window.isFarAway = false;
                }
                window.toggleOnlineOption();
            }
        })
        .catch(err => {
            console.error('IP Geolocation bloqueado ou falhou:', err);
            window.distanciaKm = -1;
            window.cidadeUsuario = '';
            window.isFarAway = false; // Em caso de falha de AdBlocker, forçamos presencial (Padrão de Comprometimento).
            window.toggleOnlineOption();
        });

    const btnAddComp = document.getElementById('btnCadAddCompanion');

    // ----- ARQUITETURA DE RECORRÊNCIA E LOGIN EXPRESSO -----
    const phoneSession = accessSession.phone || 'numero_desconhecido';
    const isRecurrent = localStorage.getItem('recurrence_' + phoneSession);
    
    if (isRecurrent && phoneSession !== 'numero_desconhecido') {
        const visitCount = parseInt(isRecurrent) + 1;
        
        // Ativa o Banners
        document.getElementById('expressWelcomeBanner').style.display = 'block';
        document.getElementById('visitCounterDisplay').textContent = visitCount;
        
        // Oculta o Mega Questionário
        document.getElementById('recurrentHiddenSection').style.display = 'none';
        
        // Remove exigência dos campos para não bloquear o avanço
        const hiddenInputs = document.querySelectorAll('#recurrentHiddenSection input, #recurrentHiddenSection select, #recurrentHiddenSection textarea');
        hiddenInputs.forEach(input => input.required = false);

        // Mostra o botão de Submit Final de cara e esconde o botão do meio
        document.getElementById('parte2').style.display = 'block';
        const btnMeio = document.getElementById('btnAvançarMeio');
        if(btnMeio) btnMeio.style.display = 'none';
        
        // Autopreenchimento de Perfil Base
        const savedName = localStorage.getItem('userName_' + phoneSession);
        const savedEmail = localStorage.getItem('userEmail_' + phoneSession);
        
        if(savedName) document.getElementById('fullName').value = savedName;
        if(savedEmail) document.getElementById('email').value = savedEmail;
    }
    // ---------------------------------------------------------

    // --- RECORRÊNCIA SERVER-SIDE (sobrescreve localStorage se disponível) ---
    if (phoneSession !== 'numero_desconhecido' && GOOGLE_SHEETS_URL) {
        fetch(GOOGLE_SHEETS_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
            body: JSON.stringify({ action: 'checkRecurrence', telefone: phoneSession })
        })
        .then(function(res) { return res.json(); })
        .then(function(data) {
            if (data.visitas && data.visitas > 0) {
                document.getElementById('expressWelcomeBanner').style.display = 'block';
                document.getElementById('visitCounterDisplay').textContent = data.visitas + 1;
                document.getElementById('recurrentHiddenSection').style.display = 'none';
                var hiddenInputs = document.querySelectorAll('#recurrentHiddenSection input, #recurrentHiddenSection select, #recurrentHiddenSection textarea');
                hiddenInputs.forEach(function(input) { input.required = false; });
                document.getElementById('parte2').style.display = 'block';
                var btnM = document.getElementById('btnAvançarMeio');
                if (btnM) btnM.style.display = 'none';
                if (data.nome) document.getElementById('fullName').value = data.nome;
                if (data.email) document.getElementById('email').value = data.email;
            }
        })
        .catch(function(err) {
            console.log('[Benzecao] Server recurrence check falhou, usando localStorage:', err);
        });
    }
    // -------------------------------------------------------------------

    const btnMeio = document.getElementById('btnAvançarMeio');
    if(btnMeio) {
        btnMeio.addEventListener('click', () => {
            const nameVal = document.getElementById('fullName').value.trim();
            const emailVal = document.getElementById('email').value.trim();
            const catChecked = document.querySelector('input[name="category"]:checked');
            
            if(!nameVal || !emailVal) {
                alert("Por favor, preencha o Seu Nome Completo e o E-mail.");
                return;
            }
            
            if(window.isFarAway) {
                const formatChecked = document.querySelector('input[name="format"]:checked');
                if(!formatChecked) {
                    alert("Como você é de fora de Goiânia/Entorno, nos informe se o seu formato deseja ser Presencial ou Online.");
                    return;
                }
            }
            
            if(!catChecked) {
                alert("Por favor, escolha uma das opções sobre 'Para quem é a benzeção'.");
                return;
            }

            if(catChecked.value === 'Bebê/Criança') {
                const bName = document.getElementById('babyName').value.trim();
                if(!bName) {
                    alert("Por favor, informe o nome do bebê ou criança.");
                    return;
                }
            }

            if (catChecked.value === 'Família' || catChecked.value === 'Grupo de Amigos') {
                const names = document.querySelectorAll('.comp-name');
                const phones = document.querySelectorAll('.comp-phone');
                let isCompValid = true;
                for(let i=0; i<names.length; i++) {
                    if(names[i].value.trim() === '' || phones[i].value.trim() === '') {
                        isCompValid = false;
                        break;
                    }
                }
                if(!isCompValid) {
                    alert("Atenção: Por conter acompanhantes, preencha os nomes completos e o WhatsApp de todos na sua lista extra antes de prosseguir.");
                    return;
                }
            }
            
            // Sucesso! Avança mascarando a Parte 1 e mostrando a Parte 2 suavemente
            document.getElementById('parte1').style.display = 'none';
            document.getElementById('parte2').style.display = 'block';
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // Add Dynamic Companion Feature
    btnAddComp.addEventListener('click', () => {
        const list = document.getElementById('cadCompanionsList');
        const entry = document.createElement('div');
        entry.className = 'companion-entry';
        entry.innerHTML = `
            <input type="text" placeholder="Nome Completo do Convidado" class="comp-name" required>
            <input type="tel" placeholder="(11) 99999-9999" class="comp-phone" oninput="applyPhoneMask(this)" required>
        `;
        list.appendChild(entry);
    });

    // Final Submit Handle
    const form = document.getElementById('cadastroAvancadoForm');
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const formatChecked = document.querySelector('input[name="format"]:checked');
        if(window.isFarAway && !formatChecked) {
            alert("Como você é de fora de Goiânia, por favor nos informe se o formato será Presencial ou Online.");
            return;
        }

        // Validação do Grupo de Acompanhantes
        const cat = document.querySelector('input[name="category"]:checked');
        if (cat && (cat.value === 'Família' || cat.value === 'Grupo de Amigos')) {
            const names = document.querySelectorAll('.comp-name');
            const phones = document.querySelectorAll('.comp-phone');
            let isCompValid = true;
            for(let i=0; i<names.length; i++) {
                if(names[i].value.trim() === '' || phones[i].value.trim() === '') {
                    isCompValid = false;
                    break;
                }
            }
            if(!isCompValid) {
                alert("Por favor, preencha o Nome e o WhatsApp de todos os convidados adicionados na lista.");
                return;
            }
        }
        
        // --------- REGISTRO DE TRÁFEGO RECORRENTE ---------
        if(phoneSession !== 'numero_desconhecido') {
            let currentVisits = parseInt(localStorage.getItem('recurrence_' + phoneSession) || '0');
            localStorage.setItem('recurrence_' + phoneSession, currentVisits + 1);
            
            // Salva o perfil básico para autopreencher depois
            localStorage.setItem('userName_' + phoneSession, document.getElementById('fullName').value);
            localStorage.setItem('userEmail_' + phoneSession, document.getElementById('email').value);
        }
        // --------------------------------------------------

        // Enviar dados para Google Sheets e Webhook
        coletarEEnviarDados(accessSession);

        const btn = document.getElementById('btnFinalSubmit');
        btn.textContent = 'RESERVANDO SUA VAGA E ENVIANDO RELATO...';
        btn.disabled = true;

        setTimeout(() => {
            form.innerHTML = `
                <div style="text-align: center; padding: 1rem 0; animation: fadeIn 0.8s ease;">
                    <img src="images/escolhidas-por-rafael/10.jpg" alt="Bênção" style="width:100px; height:100px; border-radius:50%; object-fit:cover; object-position:top; margin-bottom:1rem; border:4px solid var(--color-primary);">
                    <h3 style="color: var(--color-primary); margin-bottom: 0.5rem; font-family:var(--font-serif); font-size:1.8rem;">Vaga Reservada com Sucesso!</h3>
                    <p style="font-size:0.95rem; margin-bottom: 2rem; color:#555;">✔️ A Mestra Gi já recebeu o seu relato e as coordenadas do seu WhatsApp.</p>
                    
                    <div style="background: linear-gradient(135deg, var(--color-primary), var(--color-primary-light)); border-radius:12px; padding:2rem; text-align:center; box-shadow: 0 10px 20px rgba(0,0,0,0.15);">
                        <h4 style="color:var(--color-accent); margin-bottom:1rem; font-size:1.3rem; font-family: var(--font-serif);">A Corrente do Bem: Um Chamado Especial</h4>
                        <p style="color:#f9f9f9; font-size:1rem; line-height: 1.6; margin-bottom: 1.5rem;">O Instituto Cantuá mantém ativamente o nosso portal celestial gratuito para a sociedade. A Mestra Gi atende centenas de famílias de forma solidária com imenso amor.<br><br>Se você sentiu paz ao garantir a sua vaga hoje e o seu coração sentir de colaborar com os altos desafios financeiros do <strong>tratamento de saúde do filho da Mestra Gi nos EUA</strong>, não hesite: qualquer contribuição faz a roda do milagre girar.</p>
                        
                        <a href="#" style="display:inline-block; background-color: var(--color-accent); color: var(--color-primary); font-weight: bold; font-family: var(--font-serif); font-size: 1rem; padding: 1.2rem 2rem; border-radius: 4px; text-decoration: none; text-transform: uppercase; margin-bottom: 1rem; box-shadow: 0 4px 10px rgba(0,0,0,0.2); transition: transform 0.2s;">
                            💜 Fazer Contribuição Voluntária
                        </a>
                        <p style="color: rgba(255,255,255,0.6); font-size:0.8rem; margin-top: 0.5rem;">(Sua contribuição será redirecionada pelo sistema de doações)</p>
                    </div>
                </div>
            `;
        }, 1800);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    const accessSession = getAccessSession();

    if (!accessSession) {
        redirectToLanding('required');
        return;
    }

    validateAccessSession(accessSession)
        .then(function(result) {
            if (!result.authorized) {
                redirectToLanding(result.accessState || 'required');
                return;
            }

            initProtectedCadastro(result.accessSession || accessSession);
        })
        .catch(function(err) {
            console.error('[Benzecao] Erro ao validar acesso seguro:', err);
            redirectToLanding('required');
        });
});
