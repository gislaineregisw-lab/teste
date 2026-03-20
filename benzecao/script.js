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
        const scrubState = {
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
            activeEndY: 0
        };
        const scrubTolerance = 0.03;

        function requestScrubLoad() {
            if (scrubState.hasRequestedLoad) return;

            scrubState.hasRequestedLoad = true;
            scrubVideo.preload = 'auto';
            scrubVideo.load();
        }

        function measureScrubBounds() {
            const rect = scrubVideoContainer.getBoundingClientRect();
            const top = rect.top + window.scrollY;
            const scrollRange = Math.max(1, scrubVideoContainer.offsetHeight - window.innerHeight);
            const preloadOffset = Math.min(Math.max(window.innerHeight * 0.22, 120), 220);
            const activationOffset = Math.min(Math.max(window.innerHeight * 0.12, 80), 140);

            scrubState.preloadStartY = Math.max(0, top - preloadOffset);
            scrubState.activeStartY = Math.max(0, top - activationOffset);
            scrubState.activeEndY = top + scrollRange;
        }

        function updateDesiredTime(scrollY) {
            scrubState.isNearSection = scrollY >= scrubState.preloadStartY && scrollY <= scrubState.activeEndY;

            if (!scrubState.hasRequestedLoad && scrubState.isNearSection) {
                requestScrubLoad();
            }

            scrubState.isActive = scrollY >= scrubState.activeStartY && scrollY <= scrubState.activeEndY;

            if (!scrubState.isActive) {
                scrubState.desiredTime = 0;
                return;
            }

            const scrollRange = Math.max(1, scrubState.activeEndY - scrubState.activeStartY);
            const progress = Math.max(0, Math.min(1, (scrollY - scrubState.activeStartY) / scrollRange));
            scrubState.desiredTime = progress * scrubVideo.duration;
        }

        function resetScrubVideo() {
            if (!scrubState.isReady || scrubState.seekPending) {
                return;
            }

            if (scrubState.appliedTime <= scrubTolerance && scrubVideo.currentTime <= scrubTolerance) {
                return;
            }

            scrubState.seekPending = true;
            scrubState.desiredTime = 0;
            scrubState.appliedTime = 0;
            scrubVideo.currentTime = 0;
        }

        function syncScrubVideo() {
            scrubState.rafId = 0;
            updateDesiredTime(window.scrollY);

            if (!scrubState.isReady) {
                return;
            }

            if (!scrubState.isActive) {
                resetScrubVideo();
                return;
            }

            if (scrubState.seekPending) {
                return;
            }

            if (Math.abs(scrubState.appliedTime - scrubState.desiredTime) <= scrubTolerance) {
                return;
            }

            scrubState.seekPending = true;
            scrubState.appliedTime = scrubState.desiredTime;
            scrubVideo.currentTime = scrubState.desiredTime;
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
            scrubState.appliedTime = scrubVideo.currentTime;
            queueScrubSync();
        }

        scrubVideo.addEventListener('loadedmetadata', setScrubReady);
        scrubVideo.addEventListener('canplay', setScrubReady);
        scrubVideo.addEventListener('seeking', () => {
            scrubState.seekPending = true;
        });
        scrubVideo.addEventListener('seeked', () => {
            scrubState.seekPending = false;
            scrubState.appliedTime = scrubVideo.currentTime;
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
    const phoneInputReq = document.getElementById('phone');
    const valCodeInput = document.getElementById('valCode');

    if (btnSendCode) {
        btnSendCode.addEventListener('click', () => {
            if (phoneInputReq.value.length < 14) {
                alert('Por favor, digite um WhatsApp válido (com DDD) para avançar.');
                return;
            }
            btnSendCode.textContent = 'Enviando...';
            setTimeout(() => {
                step1.style.display = 'none';
                step2.style.display = 'block';
            }, 800);
        });
    }

    if (btnVerifyCode) {
        btnVerifyCode.addEventListener('click', () => {
            if (valCodeInput.value.length < 4) {
                alert('Digite o código de 4 dígitos (pode colocar qualquer um numérico).');
                return;
            }
            btnVerifyCode.textContent = 'Verificando e Redirecionando...';
            localStorage.setItem('currentBenzecaoPhone', document.getElementById('phone').value);

            setTimeout(() => {
                window.location.href = cadastroPath;
            }, 800);
        });
    }
});
