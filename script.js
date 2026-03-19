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
    // The user wants video 2 to scrub based on scroll, so they understand they are controlling it.
    
    const scrubVideoContainer = document.getElementById('scroll-video-container-1');
    const scrubVideo = document.getElementById('video2');
    
    // Attempt to load video metadata fully to get duration
    scrubVideo.load();
    
    let isVideoLoaded = false;
    
    scrubVideo.addEventListener('loadedmetadata', () => {
        isVideoLoaded = true;
    });

    // Use requestAnimationFrame for smooth scrubbing
    let scrollPos = 0;
    let targetTime = 0;
    let currentTime = 0;

    function renderScrub() {
        if (isVideoLoaded && scrubVideo.duration) {
            // Lerp for smooth easing
            currentTime += (targetTime - currentTime) * 0.1;
            
            // Only update if difference is noticeable
            if (Math.abs(currentTime - scrubVideo.currentTime) > 0.05) {
                scrubVideo.currentTime = currentTime;
            }
        }
        requestAnimationFrame(renderScrub);
    }
    
    requestAnimationFrame(renderScrub);

    window.addEventListener('scroll', () => {
        if (!scrubVideoContainer || !isVideoLoaded) return;
        
        const rect = scrubVideoContainer.getBoundingClientRect();
        const windowHeight = window.innerHeight;
        
        // Calculate how far we've scrolled inside the container
        // rect.top is 0 when container hits the top of the viewport
        if (rect.top <= 0 && rect.bottom >= windowHeight) {
            // We are strictly inside the sticky section
            const scrollDistance = -rect.top;
            const scrollRange = rect.height - windowHeight;
            
            // Speed up the scrub so that the video hits 100% when the user
            // has only scrolled through 75% of the sticky container.
            // This leaves the last 25% of the scroll holding the video still (end frame)
            // for the user to appreciate before the text section slides up.
            let scrollFraction = scrollDistance / (scrollRange * 0.75);
            
            // Clamp
            scrollFraction = Math.max(0, Math.min(1, scrollFraction));
            
            targetTime = scrollFraction * scrubVideo.duration;
        } else if (rect.top > 0) {
            targetTime = 0;
        } else if (rect.bottom < windowHeight) {
            targetTime = scrubVideo.duration;
        }
    });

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
