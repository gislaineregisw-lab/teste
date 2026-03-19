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

    // 1. Scroll-driven video playback (Scrubbing effect)
    // Video2 loads only when user scrolls near it (Intersection Observer)

    const scrubVideoContainer = document.getElementById('scroll-video-container-1');
    const scrubVideo = document.getElementById('video2');

    let isVideoLoaded = false;
    let scrubAnimId = null;
    let targetTime = 0;
    let currentTime = 0;

    // Lazy-load video2 when user scrolls near it
    const video2Observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !isVideoLoaded) {
                scrubVideo.load();
                video2Observer.unobserve(entry.target);
            }
        });
    }, { rootMargin: '200px' });

    if (scrubVideoContainer) {
        video2Observer.observe(scrubVideoContainer);
    }

    scrubVideo.addEventListener('loadedmetadata', () => {
        isVideoLoaded = true;
        startScrubLoop();
    });

    function renderScrub() {
        if (isVideoLoaded && scrubVideo.duration) {
            currentTime += (targetTime - currentTime) * 0.1;
            if (Math.abs(currentTime - scrubVideo.currentTime) > 0.05) {
                scrubVideo.currentTime = currentTime;
            }
        }
        scrubAnimId = requestAnimationFrame(renderScrub);
    }

    function startScrubLoop() {
        if (!scrubAnimId) requestAnimationFrame(renderScrub);
    }

    window.addEventListener('scroll', () => {
        if (!scrubVideoContainer || !isVideoLoaded) return;

        const rect = scrubVideoContainer.getBoundingClientRect();
        const windowHeight = window.innerHeight;

        if (rect.top <= 0 && rect.bottom >= windowHeight) {
            const scrollDistance = -rect.top;
            const scrollRange = rect.height - windowHeight;
            let scrollFraction = scrollDistance / (scrollRange * 0.75);
            scrollFraction = Math.max(0, Math.min(1, scrollFraction));
            targetTime = scrollFraction * scrubVideo.duration;
        } else if (rect.top > 0) {
            targetTime = 0;
        } else if (rect.bottom < windowHeight) {
            targetTime = scrubVideo.duration;
        }
    });

    // 1b. Lazy-load video3 (atmosphere) — only play when visible
    const video3 = document.querySelector('.third-video video');
    if (video3) {
        let video3Visible = false;

        video3.addEventListener('canplay', () => {
            if (video3Visible) video3.play().catch(() => {});
        });

        const video3Observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                video3Visible = entry.isIntersecting;
                if (entry.isIntersecting) {
                    if (video3.readyState === 0) video3.load();
                    if (video3.readyState >= 3) video3.play().catch(() => {});
                } else {
                    video3.pause();
                }
            });
        }, { rootMargin: '600px' });
        video3Observer.observe(video3.parentElement);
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
