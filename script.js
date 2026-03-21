// ===== CONFIGURACAO DE INTEGRACAO =====
var APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwXkHY54ihzmvUGipPyljSaTlKDeOF_0BSe1xTD_q39DlEKPBAu_ygZDOPPfnMgRL6T/exec';
// IMPORTANTE: Se mudar esta URL, atualize tambem GOOGLE_SHEETS_URL em cadastro.js
// ======================================

/**
 * Benzeção do Cantuá - Interactivity & Scroll FX
 */

document.addEventListener('DOMContentLoaded', () => {
    const cadastroPath = document.body.dataset.cadastroPath || 'cadastro.html';

    window.applyPhoneMask = function(input) {
        let v = input.value.replace(/\D/g, '');
        if (v.length > 2) v = `(${v.slice(0, 2)}) ` + v.slice(2);
        if (v.length > 10) v = v.slice(0, 10) + '-' + v.slice(10);
        if (v.length > 15) v = v.slice(0, 15);
        input.value = v;
    };

    window.openOptInModal = function() {
        document.getElementById('optInModal').style.display = 'flex';
    };

    window.closeOptInModal = function() {
        document.getElementById('optInModal').style.display = 'none';
    };

    function safePlay(video) {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {});
        }
    }

    const thirdVideoSection = document.querySelector('.third-video');
    const deferredVideo = document.querySelector('[data-deferred-video]');

    if (thirdVideoSection && deferredVideo) {
        let hasRequestedLoad = false;

        function requestDeferredVideoLoad() {
            if (hasRequestedLoad) return;

            hasRequestedLoad = true;
            deferredVideo.preload = 'auto';
            deferredVideo.load();
        }

        function activateDeferredVideo() {
            requestDeferredVideoLoad();
            safePlay(deferredVideo);
        }

        function deactivateDeferredVideo() {
            deferredVideo.pause();
        }

        if ('IntersectionObserver' in window) {
            const deferredVideoObserver = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        activateDeferredVideo();
                    } else if (entry.boundingClientRect.top > window.innerHeight || entry.boundingClientRect.bottom < 0) {
                        deactivateDeferredVideo();
                    }
                });
            }, { rootMargin: '400px 0px' });

            deferredVideoObserver.observe(thirdVideoSection);
        } else {
            activateDeferredVideo();
        }
    }

    const scrubVideoContainer = document.getElementById('scroll-video-container-1');
    const scrubVideo = document.getElementById('video2');

    if (scrubVideoContainer && scrubVideo) {
        const SCRUB_PHASE_OFF = 'off';
        const SCRUB_PHASE_PRELOAD = 'preload';
        const SCRUB_PHASE_ACTIVE = 'active';
        const scrubFrameStep = 0.1;
        const scrubSeekThreshold = 0.08;

        const scrubState = {
            phase: SCRUB_PHASE_OFF,
            hasRequestedLoad: false,
            isNearSection: false,
            isReady: false,
            isActive: false,
            seekPending: false,
            rafId: 0,
            desiredTime: 0,
            appliedTime: 0,
            preloadStartY: 0,
            activeStartY: 0,
            activeEndY: 0,
            resetStartY: 0,
            resetEndY: 0
        };

        function requestScrubLoad() {
            if (scrubState.hasRequestedLoad) return;

            scrubState.hasRequestedLoad = true;
            scrubVideo.preload = 'auto';
            scrubVideo.load();
        }

        function clamp(value, min, max) {
            return Math.min(max, Math.max(min, value));
        }

        function quantizeTime(time) {
            if (!Number.isFinite(time)) return 0;
            return Math.round(time / scrubFrameStep) * scrubFrameStep;
        }

        function applyScrubSeek(nextTime) {
            const boundedTime = clamp(nextTime, 0, scrubVideo.duration || 0);

            scrubState.seekPending = true;
            scrubState.appliedTime = boundedTime;

            if (typeof scrubVideo.fastSeek === 'function') {
                scrubVideo.fastSeek(boundedTime);
                return;
            }

            scrubVideo.currentTime = boundedTime;
        }

        function measureScrubBounds() {
            const rect = scrubVideoContainer.getBoundingClientRect();
            const top = rect.top + window.scrollY;
            const scrollRange = Math.max(1, scrubVideoContainer.offsetHeight - window.innerHeight);
            const preloadOffset = Math.min(Math.max(window.innerHeight * 0.22, 120), 220);
            const activationOffset = Math.min(Math.max(window.innerHeight * 0.12, 80), 140);
            const resetOffset = Math.min(Math.max(window.innerHeight * 0.24, 160), 280);

            scrubState.preloadStartY = Math.max(0, top - preloadOffset);
            scrubState.activeStartY = Math.max(0, top - activationOffset);
            scrubState.activeEndY = top + scrollRange;
            scrubState.resetStartY = Math.max(0, scrubState.preloadStartY - resetOffset);
            scrubState.resetEndY = scrubState.activeEndY + resetOffset;
        }

        function updateScrubPhase(scrollY) {
            scrubState.isNearSection = scrollY >= scrubState.preloadStartY && scrollY <= scrubState.activeEndY;
            scrubState.isActive = scrollY >= scrubState.activeStartY && scrollY <= scrubState.activeEndY;

            if (scrubState.isActive) {
                scrubState.phase = SCRUB_PHASE_ACTIVE;
            } else if (scrubState.isNearSection) {
                scrubState.phase = SCRUB_PHASE_PRELOAD;
            } else {
                scrubState.phase = SCRUB_PHASE_OFF;
            }

            if (!scrubState.hasRequestedLoad && scrubState.phase !== SCRUB_PHASE_OFF) {
                requestScrubLoad();
            }
        }

        function updateDesiredTime(scrollY) {
            updateScrubPhase(scrollY);

            if (scrubState.phase !== SCRUB_PHASE_ACTIVE || !scrubVideo.duration) {
                scrubState.desiredTime = 0;
                return;
            }

            const scrollRange = Math.max(1, scrubState.activeEndY - scrubState.activeStartY);
            const progress = Math.max(0, Math.min(1, (scrollY - scrubState.activeStartY) / scrollRange));
            scrubState.desiredTime = clamp(quantizeTime(progress * scrubVideo.duration), 0, scrubVideo.duration);
        }

        function resetScrubVideo(scrollY) {
            if (!scrubState.isReady || scrubState.seekPending) {
                return;
            }

            const isFarOutsideSection = scrollY <= scrubState.resetStartY || scrollY >= scrubState.resetEndY;
            if (!isFarOutsideSection) {
                return;
            }

            if (scrubState.appliedTime <= scrubSeekThreshold && scrubVideo.currentTime <= scrubSeekThreshold) {
                return;
            }

            scrubState.desiredTime = 0;
            applyScrubSeek(0);
        }

        function syncScrubVideo() {
            scrubState.rafId = 0;
            const scrollY = window.scrollY;

            updateDesiredTime(scrollY);

            if (!scrubState.isReady) {
                return;
            }

            if (scrubState.phase === SCRUB_PHASE_OFF) {
                resetScrubVideo(scrollY);
                return;
            }

            if (scrubState.phase !== SCRUB_PHASE_ACTIVE || scrubState.seekPending) {
                return;
            }

            if (Math.abs(scrubState.appliedTime - scrubState.desiredTime) < scrubSeekThreshold) {
                return;
            }

            applyScrubSeek(scrubState.desiredTime);
        }

        function queueScrubSync() {
            if (scrubState.rafId) return;
            scrubState.rafId = requestAnimationFrame(syncScrubVideo);
        }

        function setScrubReady() {
            if (!scrubVideo.duration || scrubVideo.readyState < HTMLMediaElement.HAVE_METADATA) {
                return;
            }

            scrubState.isReady = true;
            scrubState.appliedTime = quantizeTime(scrubVideo.currentTime);
            queueScrubSync();
        }

        scrubVideo.addEventListener('loadedmetadata', setScrubReady);
        scrubVideo.addEventListener('canplay', setScrubReady);
        scrubVideo.addEventListener('seeking', () => {
            scrubState.seekPending = true;
        });
        scrubVideo.addEventListener('seeked', () => {
            scrubState.seekPending = false;
            scrubState.appliedTime = quantizeTime(scrubVideo.currentTime);
            queueScrubSync();
        });
        scrubVideo.addEventListener('error', () => {
            scrubState.seekPending = false;
        });

        window.addEventListener('scroll', queueScrubSync, { passive: true });
        window.addEventListener('resize', () => {
            measureScrubBounds();
            queueScrubSync();
        });
        window.addEventListener('load', () => {
            measureScrubBounds();
            queueScrubSync();
        }, { once: true });

        measureScrubBounds();
        if (scrubVideo.readyState >= HTMLMediaElement.HAVE_METADATA) {
            setScrubReady();
        }
    }

    const phoneInput = document.getElementById('phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', (e) => {
            const x = e.target.value.replace(/\D/g, '').match(/(\d{0,2})(\d{0,5})(\d{0,4})/);
            e.target.value = !x[2] ? x[1] : '(' + x[1] + ') ' + x[2] + (x[3] ? '-' + x[3] : '');
        });
    }

    const step1 = document.getElementById('step1');
    const step2 = document.getElementById('step2');
    const btnSendCode = document.getElementById('btnSendCode');
    const btnVerifyCode = document.getElementById('btnVerifyCode');
    const btnResendCode = document.getElementById('btnResendCode');
    const btnChangePhone = document.getElementById('btnChangePhone');
    const phoneDisplayEl = document.getElementById('phoneDisplay');
    const codeStatusEl = document.getElementById('codeStatus');
    const phoneInputReq = document.getElementById('phone');
    const valCodeInput = document.getElementById('valCode');

    var sendAttempts = 0;
    var fallbackMode = false;
    var currentPhone = '';

    function setCodeStatus(msg) {
        if (codeStatusEl) codeStatusEl.textContent = msg;
    }

    function showStep2() {
        if (phoneDisplayEl) phoneDisplayEl.textContent = currentPhone || phoneInputReq.value;
        step1.style.display = 'none';
        step2.style.display = 'block';
    }

    function showResendButton() {
        if (btnResendCode) btnResendCode.style.display = 'inline-block';
    }

    function enviarCodigoWhatsApp() {
        currentPhone = phoneInputReq.value;

        if (!APPS_SCRIPT_URL) {
            // Sem URL configurada — fallback silencioso (comportamento original)
            fallbackMode = true;
            showStep2();
            setCodeStatus('');
            return;
        }

        btnSendCode.textContent = 'Enviando código via WhatsApp...';
        btnSendCode.disabled = true;

        fetch(APPS_SCRIPT_URL, {
            method: 'POST',
            body: JSON.stringify({ action: 'sendCode', telefone: currentPhone })
        })
        .then(function(res) { return res.json(); })
        .then(function(data) {
            if (data.status === 'sent') {
                showStep2();
                setCodeStatus('Código enviado para seu WhatsApp!');
                showResendButton();
            } else {
                sendAttempts++;
                if (sendAttempts >= 3) {
                    fallbackMode = true;
                    showStep2();
                    setCodeStatus('Não foi possível enviar via WhatsApp. Digite qualquer código de 4 dígitos para continuar.');
                } else {
                    btnSendCode.textContent = 'Receber Chave de Acesso';
                    btnSendCode.disabled = false;
                    setCodeStatus('Falha ao enviar. Tente novamente. (Tentativa ' + sendAttempts + '/3)');
                }
            }
        })
        .catch(function(err) {
            console.error('[Benzecao] Erro ao enviar código:', err);
            sendAttempts++;
            if (sendAttempts >= 3) {
                fallbackMode = true;
                showStep2();
                setCodeStatus('Não foi possível enviar via WhatsApp. Digite qualquer código de 4 dígitos para continuar.');
            } else {
                btnSendCode.textContent = 'Receber Chave de Acesso';
                btnSendCode.disabled = false;
                setCodeStatus('Erro de conexão. Tente novamente. (Tentativa ' + sendAttempts + '/3)');
            }
        });
    }

    if (btnSendCode) {
        btnSendCode.addEventListener('click', function() {
            if (phoneInputReq.value.length < 14) {
                alert('Por favor, digite um WhatsApp válido (com DDD) para avançar.');
                return;
            }
            enviarCodigoWhatsApp();
        });
    }

    if (btnResendCode) {
        btnResendCode.addEventListener('click', function() {
            setCodeStatus('Reenviando...');
            btnResendCode.style.display = 'none';
            enviarCodigoWhatsApp();
        });
    }

    if (btnChangePhone) {
        btnChangePhone.addEventListener('click', function(e) {
            e.preventDefault();
            step2.style.display = 'none';
            step1.style.display = 'block';
            btnSendCode.textContent = 'Receber Chave de Acesso';
            btnSendCode.disabled = false;
            valCodeInput.value = '';
            setCodeStatus('');
            if (btnResendCode) btnResendCode.style.display = 'none';
        });
    }

    if (btnVerifyCode) {
        btnVerifyCode.addEventListener('click', function() {
            if (valCodeInput.value.length < 4) {
                alert('Digite o código de 4 dígitos.');
                return;
            }

            btnVerifyCode.textContent = 'Verificando...';
            btnVerifyCode.disabled = true;

            // Fallback mode — aceita qualquer código
            if (fallbackMode || !APPS_SCRIPT_URL) {
                localStorage.setItem('currentBenzecaoPhone', phoneInputReq.value);
                btnVerifyCode.textContent = 'Redirecionando...';
                setTimeout(function() {
                    window.location.href = cadastroPath;
                }, 800);
                return;
            }

            // Verificação real via Apps Script
            fetch(APPS_SCRIPT_URL, {
                method: 'POST',
                body: JSON.stringify({
                    action: 'verifyCode',
                    telefone: phoneInputReq.value,
                    code: valCodeInput.value
                })
            })
            .then(function(res) { return res.json(); })
            .then(function(data) {
                if (data.valid) {
                    localStorage.setItem('currentBenzecaoPhone', phoneInputReq.value);
                    btnVerifyCode.textContent = 'Verificado! Redirecionando...';
                    setTimeout(function() {
                        window.location.href = cadastroPath;
                    }, 800);
                } else {
                    setCodeStatus(data.reason || 'Código incorreto. Tente novamente.');
                    btnVerifyCode.textContent = 'Confirmar Vaga e Iniciar';
                    btnVerifyCode.disabled = false;
                    showResendButton();
                }
            })
            .catch(function(err) {
                console.error('[Benzecao] Erro ao verificar código:', err);
                // Em caso de erro de rede, ativa fallback
                fallbackMode = true;
                localStorage.setItem('currentBenzecaoPhone', phoneInputReq.value);
                btnVerifyCode.textContent = 'Redirecionando...';
                setTimeout(function() {
                    window.location.href = cadastroPath;
                }, 800);
            });
        });
    }
});
