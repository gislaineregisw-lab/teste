/**
 * Benzeção do Cantuá - Interactivity & Scroll FX
 */

document.addEventListener('DOMContentLoaded', () => {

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

    function markVideoReady(video) {
        const shell = video.closest('[data-video-shell]');
        if (shell) {
            shell.classList.add('is-video-ready');
        }
    }

    document.querySelectorAll('[data-autoplay-video]').forEach((video) => {
        const handleReady = () => markVideoReady(video);

        if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            handleReady();
            return;
        }

        video.addEventListener('loadeddata', handleReady, { once: true });
        video.addEventListener('playing', handleReady, { once: true });
    });

    // 1. Scroll-driven video playback (Scrubbing effect)
    const scrubVideoContainer = document.getElementById('scroll-video-container-1');
    const scrubVideo = document.getElementById('video2');

    if (scrubVideoContainer && scrubVideo) {
        const scrubState = {
            isReady: false,
            isActive: false,
            hasRequestedLoad: false,
            desiredTime: 0,
            appliedTime: 0,
            seekPending: false,
            rafId: 0,
            measureRafId: 0
        };
        const scrubTolerance = 0.08;

        function requestScrubLoad() {
            if (scrubState.hasRequestedLoad) return;

            scrubState.hasRequestedLoad = true;
            scrubVideo.preload = 'auto';
            scrubVideo.load();
        }

        function applyDesiredTime() {
            if (!scrubState.isReady || scrubState.rafId) return;

            scrubState.rafId = requestAnimationFrame(() => {
                scrubState.rafId = 0;

                const nextTime = Math.max(0, Math.min(scrubVideo.duration || 0, scrubState.desiredTime));
                const currentDelta = Math.abs(scrubVideo.currentTime - nextTime);
                const desiredDelta = Math.abs(scrubState.appliedTime - nextTime);

                if (currentDelta <= scrubTolerance && desiredDelta <= scrubTolerance) {
                    scrubState.appliedTime = nextTime;
                    return;
                }

                if (scrubState.seekPending) {
                    return;
                }

                scrubState.seekPending = true;
                scrubState.appliedTime = nextTime;
                scrubVideo.currentTime = nextTime;
            });
        }

        function queueScrubMeasure() {
            if (scrubState.measureRafId) return;

            scrubState.measureRafId = requestAnimationFrame(() => {
                scrubState.measureRafId = 0;

                const rect = scrubVideoContainer.getBoundingClientRect();
                const windowHeight = window.innerHeight;
                const leadIn = windowHeight * 0.45;

                if (rect.top <= windowHeight * 1.5) {
                    requestScrubLoad();
                }

                scrubState.isActive = rect.top <= windowHeight && rect.bottom >= 0;

                if (!scrubVideo.duration) {
                    scrubState.desiredTime = rect.top > 0 ? 0 : scrubState.desiredTime;
                    return;
                }

                if (rect.top <= windowHeight && rect.bottom >= 0) {
                    const scrollDistance = leadIn - rect.top;
                    const stickyRange = Math.max(1, (rect.height - windowHeight) * 0.75);
                    const scrollRange = stickyRange + leadIn;
                    let scrollFraction = scrollDistance / scrollRange;
                    scrollFraction = Math.max(0, Math.min(1, scrollFraction));
                    scrubState.desiredTime = scrollFraction * scrubVideo.duration;
                } else if (rect.top > windowHeight) {
                    scrubState.desiredTime = 0;
                } else if (rect.bottom < windowHeight) {
                    scrubState.desiredTime = scrubVideo.duration;
                }

                applyDesiredTime();
            });
        }

        function setScrubReady() {
            if (scrubVideo.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !scrubVideo.duration) {
                return;
            }

            scrubState.isReady = true;
            scrubState.appliedTime = scrubVideo.currentTime;
            markVideoReady(scrubVideo);
            queueScrubMeasure();
        }

        if ('IntersectionObserver' in window) {
            const video2Observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        requestScrubLoad();
                        video2Observer.unobserve(entry.target);
                    }
                });
            }, { rootMargin: '1600px 0px' });

            video2Observer.observe(scrubVideoContainer);
        } else {
            requestScrubLoad();
        }

        scrubVideo.addEventListener('loadedmetadata', queueScrubMeasure);
        scrubVideo.addEventListener('loadeddata', setScrubReady);
        scrubVideo.addEventListener('canplay', setScrubReady);
        scrubVideo.addEventListener('seeking', () => {
            scrubState.seekPending = true;
        });
        scrubVideo.addEventListener('seeked', () => {
            scrubState.seekPending = false;
            scrubState.appliedTime = scrubVideo.currentTime;
            applyDesiredTime();
        });
        scrubVideo.addEventListener('error', () => {
            scrubState.seekPending = false;
        });

        window.addEventListener('scroll', queueScrubMeasure, { passive: true });
        window.addEventListener('resize', queueScrubMeasure);
        window.addEventListener('load', queueScrubMeasure, { once: true });

        if (scrubVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            setScrubReady();
        }
        queueScrubMeasure();
    }

    // 2. Format Phone Number in Form
    const phoneInput = document.getElementById('phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', (e) => {
            let x = e.target.value.replace(/\D/g, '').match(/(\d{0,2})(\d{0,5})(\d{0,4})/);
            e.target.value = !x[2] ? x[1] : '(' + x[1] + ') ' + x[2] + (x[3] ? '-' + x[3] : '');
        });
    }

    // 3. Form Whatsapp Logic
    const step1 = document.getElementById('step1');
    const step2 = document.getElementById('step2');

    const btnSendCode = document.getElementById('btnSendCode');
    const btnVerifyCode = document.getElementById('btnVerifyCode');

    const phoneInputReq = document.getElementById('phone');
    const valCodeInput = document.getElementById('valCode');

    if(btnSendCode) {
        btnSendCode.addEventListener('click', () => {
            if(phoneInputReq.value.length < 14) {
                alert("Por favor, digite um WhatsApp válido (com DDD) para avançar.");
                return;
            }
            btnSendCode.textContent = 'Enviando...';
            setTimeout(() => {
                step1.style.display = 'none';
                step2.style.display = 'block';
            }, 800);
        });
    }

    if(btnVerifyCode) {
        btnVerifyCode.addEventListener('click', () => {
            if(valCodeInput.value.length < 4) {
                alert("Digite o código de 4 dígitos (pode colocar qualquer um numérico).");
                return;
            }
            btnVerifyCode.textContent = 'Verificando e Redirecionando...';
            // Simula um "Login Invisível" salvando o telefone no Local Storage
            const phoneVal = document.getElementById('phone').value;
            localStorage.setItem('currentBenzecaoPhone', phoneVal);

            setTimeout(() => {
                window.location.href = 'cadastro.html';
            }, 800);
        });
    }

});
