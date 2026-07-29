document.addEventListener("DOMContentLoaded", () => {
    // Referencias al DOM
    const video = document.getElementById('main-video');
    const playBtn = document.getElementById('btn-play');
    const pauseBtn = document.getElementById('btn-pause');
    const stopBtn = document.getElementById('btn-stop');
    const rewindBtn = document.getElementById('btn-rewind');
    const forwardBtn = document.getElementById('btn-forward');
    const prevChapBtn = document.getElementById('btn-prev-chap');
    const nextChapBtn = document.getElementById('btn-next-chap');
    const fullscreenBtn = document.getElementById('btn-fullscreen');
    const speedSelect = document.getElementById('speed-select');
    const volumeSlider = document.getElementById('volume-slider');
    const progressBar = document.getElementById('progress-bar');
    const progressContainer = document.getElementById('progress-container');
    const timeDisplay = document.getElementById('time-elapsed');
    const chapterTitle = document.getElementById('current-chapter-title');
    const stepModeToggle = document.getElementById('step-mode-toggle');
    const nextStepBtn = document.getElementById('btn-next-step');
    const syncOverlay = document.getElementById('sync-overlay');
    const xpDisplay = document.getElementById('xp-display');

    // Modales y Preguntas
    const questionModal = document.getElementById('question-modal');
    const qText = document.getElementById('q-text');
    const qOptions = document.getElementById('q-options');
    const qFeedback = document.getElementById('q-feedback');
    const endScreen = document.getElementById('end-screen');

    // Estado del Sistema
    let xp = 0;
    let correctAnswers = 0;
    let stepMode = false;
    let currentChapterIndex = 0;
    let waitingForStep = false;
    
    // Configuración de Capítulos (Adaptados a los 33 segundos del video)
    const capitulos = [
        { id: 0, start: 0, end: 9, title: "Configuración Inicial" },
        { id: 1, start: 9, end: 21, title: "Área Central" },
        { id: 2, start: 21, end: 27, title: "Reorganización" },
        { id: 3, start: 27, end: 35, title: "Fórmula Final" }
    ];

    // Sincronización de Eventos y PREGUNTAS (Adaptadas al video)
    const syncEvents = [
        { time: 3, type: 'popup', content: 'Hipotenusas de valor 1', triggered: false, duration: 3 },
        { 
            time: 8, 
            type: 'question', 
            question: 'Observa los ángulos interiores. ¿Qué ángulo se forma en el vértice izquierdo de la figura central?', 
            options: ['\\(\\alpha\\)', '\\(\\beta\\)', '\\(\\alpha + \\beta\\)', '\\(90^\\circ\\)'], 
            correct: 2, // La correcta es la C (índice 2)
            hint: 'Suma los dos ángulos adyacentes a la línea punteada horizontal.', 
            triggered: false,
            points: 100
        },
        { time: 16, type: 'math', content: '\\text{Área} = \\sin(\\alpha+\\beta)', triggered: false, duration: 4 },
        { 
            time: 24, 
            type: 'question', 
            question: 'Al reorganizar los triángulos, ¿a qué es igual el área del rectángulo morado (inferior izquierdo)?', 
            options: ['\\(\\sin(\\alpha)\\cos(\\beta)\\)', '\\(\\cos(\\alpha)\\sin(\\beta)\\)', '\\(\\sin(\\alpha)\\sin(\\beta)\\)', '\\(\\cos(\\alpha)\\cos(\\beta)\\)'], 
            correct: 0, // La correcta es la A (índice 0)
            hint: 'Multiplica la base por la altura de ese espacio morado usando los lados de los triángulos.', 
            triggered: false,
            points: 100
        },
        { time: 29, type: 'math', content: '\\text{¡La identidad está demostrada!}', triggered: false, duration: 3 }
    ];

    // Inicializar Animaciones del Panel Lateral
    gsap.to(".panel-card", {
        x: 0, opacity: 1, duration: 0.8, stagger: 0.2, ease: "back.out(1.7)"
    });

    // ----- SÍNTESIS DE AUDIO (Web Audio API) -----
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioContext();

    function playSound(type) {
        if(audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;

        if (type === 'correct') {
            // SONIDO DE EMOCIÓN / VICTORIA (Arpegio feliz estilo 8-bit)
            const notes = [440, 554.37, 659.25, 880]; // La, Do#, Mi, La (Acorde Mayor)
            notes.forEach((freq, i) => {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.type = 'sine';
                osc.frequency.value = freq;
                
                gain.gain.setValueAtTime(0, now + i * 0.1);
                gain.gain.linearRampToValueAtTime(0.3, now + i * 0.1 + 0.05);
                gain.gain.linearRampToValueAtTime(0, now + i * 0.1 + 0.2);
                
                osc.start(now + i * 0.1);
                osc.stop(now + i * 0.1 + 0.2);
            });
        } else if (type === 'error') {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.exponentialRampToValueAtTime(150, now + 0.2);
            gain.gain.setValueAtTime(0.3, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
            osc.start(now); osc.stop(now + 0.3);
        } else if (type === 'chapter') {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.type = 'square';
            osc.frequency.setValueAtTime(440, now);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
            osc.start(now); osc.stop(now + 0.2);
        } else if (type === 'finish') {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.type = 'sine';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.linearRampToValueAtTime(880, now + 0.3);
            gain.gain.setValueAtTime(0.3, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 1);
            osc.start(now); osc.stop(now + 1);
        }
    }

    // ----- CONTROLES DEL VIDEO -----
    playBtn.addEventListener('click', () => { video.play(); waitingForStep = false; nextStepBtn.classList.add('hidden'); });
    pauseBtn.addEventListener('click', () => video.pause());
    stopBtn.addEventListener('click', () => { video.pause(); video.currentTime = 0; });
    rewindBtn.addEventListener('click', () => video.currentTime -= 5);
    forwardBtn.addEventListener('click', () => video.currentTime += 5);
    speedSelect.addEventListener('change', (e) => video.playbackRate = e.target.value);
    volumeSlider.addEventListener('input', (e) => video.volume = e.target.value);
    fullscreenBtn.addEventListener('click', () => {
        const wrapper = document.getElementById('video-container');
        if (!document.fullscreenElement) wrapper.requestFullscreen();
        else document.exitFullscreen();
    });

    // Navegación de Capítulos
    function goToChapter(index) {
        if(index >= 0 && index < capitulos.length) {
            video.currentTime = capitulos[index].start;
            video.play();
            playSound('chapter');
        }
    }
    prevChapBtn.addEventListener('click', () => goToChapter(currentChapterIndex - 1));
    nextChapBtn.addEventListener('click', () => goToChapter(currentChapterIndex + 1));

    // Modo Paso a Paso
    stepModeToggle.addEventListener('change', (e) => stepMode = e.target.checked);
    nextStepBtn.addEventListener('click', () => {
        waitingForStep = false;
        nextStepBtn.classList.add('hidden');
        video.play();
    });

    // Formatear tiempo
    const formatTime = (time) => {
        const min = Math.floor(time / 60).toString().padStart(2, '0');
        const sec = Math.floor(time % 60).toString().padStart(2, '0');
        return `${min}:${sec}`;
    };

    // ----- BUCLE PRINCIPAL DE TIEMPO -----
    video.addEventListener('timeupdate', () => {
        if(isNaN(video.duration)) return;
        
        const cTime = video.currentTime;
        timeDisplay.innerText = formatTime(cTime);
        progressBar.style.width = `${(cTime / video.duration) * 100}%`;

        // Actualizar Capítulo Actual
        const newChapIndex = capitulos.findIndex(c => cTime >= c.start && cTime < c.end);
        if (newChapIndex !== -1 && newChapIndex !== currentChapterIndex) {
            currentChapterIndex = newChapIndex;
            chapterTitle.innerText = capitulos[currentChapterIndex].title;
            
            // Pausa paso a paso al cambiar de capítulo
            if(stepMode && currentChapterIndex > 0 && !waitingForStep) {
                video.pause();
                waitingForStep = true;
                nextStepBtn.classList.remove('hidden');
                gsap.fromTo(nextStepBtn, {scale: 0.8, opacity: 0}, {scale: 1, opacity: 1, duration: 0.5, ease: "bounce.out"});
            }
        }

        // Revisar Eventos Sincronizados
        syncEvents.forEach(evt => {
            if (!evt.triggered && cTime >= evt.time && cTime < evt.time + 1) {
                evt.triggered = true;
                if (evt.type === 'popup' || evt.type === 'math') {
                    showOverlayPopup(evt.content, evt.type, evt.duration);
                } else if (evt.type === 'question') {
                    showQuestion(evt);
                }
            }
        });
    });

    // Clic en la barra de progreso
    progressContainer.addEventListener('click', (e) => {
        const rect = progressContainer.getBoundingClientRect();
        const pos = (e.clientX - rect.left) / rect.width;
        video.currentTime = pos * video.duration;
    });

    // ----- RENDERIZADO VISUAL -----
    function showOverlayPopup(content, type, duration) {
        syncOverlay.innerHTML = '';
        const div = document.createElement('div');
        div.className = 'math-popup';
        div.innerHTML = type === 'math' ? `$$${content}$$` : content;
        syncOverlay.appendChild(div);

        if(window.MathJax) {
            MathJax.typesetPromise([div]);
        }

        // Animación GSAP
        gsap.fromTo(div, 
            { scale: 0, opacity: 0, y: 50 }, 
            { scale: 1, opacity: 1, y: 0, duration: 0.6, ease: "back.out(1.5)" }
        );

        setTimeout(() => {
            gsap.to(div, { scale: 0.5, opacity: 0, y: -50, duration: 0.5, onComplete: () => div.remove() });
        }, duration * 1000);
    }

    function showQuestion(qObj) {
        video.pause();
        questionModal.classList.remove('hidden');
        qFeedback.classList.add('hidden');
        qText.innerText = qObj.question;
        qOptions.innerHTML = '';
        
        // Animación de entrada modal
        gsap.fromTo(questionModal, {opacity: 0}, {opacity: 1, duration: 0.3});

        qObj.options.forEach((opt, idx) => {
            const btn = document.createElement('button');
            btn.className = 'option-btn';
            btn.innerHTML = opt;
            btn.onclick = () => handleAnswer(idx, qObj.correct, qObj.hint, qObj);
            qOptions.appendChild(btn);
            
            // Animación en cascada de botones
            gsap.fromTo(btn, {y: 20, opacity: 0}, {y: 0, opacity: 1, duration: 0.3, delay: idx * 0.1});
        });

        // Asegurar que MathJax renderice las fórmulas de los botones
        if(window.MathJax) {
            MathJax.typesetPromise([qOptions]);
        }
    }

    function handleAnswer(selected, correct, hint, qObj) {
        qFeedback.classList.remove('hidden');
        if (selected === correct) {
            playSound('correct');
            createExplosion(false); // Efecto de partículas
            qFeedback.style.color = "var(--success-green)";
            qFeedback.innerText = `¡Excelente deducción! +${qObj.points} XP`;
            addXP(qObj.points);
            correctAnswers++;
            
            // Desaparecer modal y continuar
            setTimeout(() => {
                gsap.to(questionModal, {opacity: 0, duration: 0.4, onComplete: () => {
                    questionModal.classList.add('hidden');
                    video.play();
                }});
            }, 2500); // 2.5 segundos para que escuche el sonido de emoción
        } else {
            playSound('error');
            qFeedback.style.color = "var(--error-red)";
            qFeedback.innerHTML = `Incorrecto. <br><small>Pista TuProfe20: ${hint}</small>`;
            // Sacudir botones
            gsap.to(qOptions, {x: [-10, 10, -10, 10, 0], duration: 0.4});
        }
    }

    function addXP(amount) {
        xp += amount;
        gsap.to(xpDisplay, { innerHTML: xp, duration: 1, snap: { innerHTML: 1 }, onUpdate: function() {
            xpDisplay.innerHTML = Math.round(this.targets()[0].innerHTML);
        }});
        // Animar icono XP
        gsap.fromTo(xpDisplay, {scale: 1.8, color: '#fff'}, {scale: 1, color: '#ffea00', duration: 0.5});
    }

    // Finalización del Video
    video.addEventListener('ended', () => {
        playSound('finish');
        endScreen.classList.remove('hidden');
        document.getElementById('end-xp').innerText = xp + 600; // Se suman los +600 puntos base de la lección
        document.getElementById('end-correct').innerText = correctAnswers;
        gsap.fromTo(endScreen, {opacity: 0, scale: 0.9}, {opacity: 1, scale: 1, duration: 0.8, ease: "elastic.out(1, 0.5)"});
        createExplosion(true);
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
        xp = 0; xpDisplay.innerText = 0;
        correctAnswers = 0;
        syncEvents.forEach(e => e.triggered = false);
        endScreen.classList.add('hidden');
        video.currentTime = 0;
        video.play();
    });

    // ----- EFECTO DE PARTÍCULAS (Canvas Completo) -----
    const canvas = document.getElementById('particles-bg');
    const ctx = canvas.getContext('2d');
    let particlesArray = [];

    function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
    window.addEventListener('resize', resize);
    resize();

    class Particle {
        constructor(x, y, isExplosion = false) {
            this.x = x || Math.random() * canvas.width;
            this.y = y || Math.random() * canvas.height;
            this.size = Math.random() * 2 + 1;
            this.speedX = (Math.random() * 3 - 1.5) * (isExplosion ? 5 : 0.5);
            this.speedY = (Math.random() * 3 - 1.5) * (isExplosion ? 5 : 0.5);
            this.color = isExplosion ? '#00ff66' : `rgba(0, 240, 255, ${Math.random() * 0.5})`;
            this.life = isExplosion ? 100 : Infinity;
        }
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            if(this.life !== Infinity) this.life--;
            if (this.x > canvas.width) this.x = 0;
            if (this.x < 0) this.x = canvas.width;
            if (this.y > canvas.height) this.y = 0;
            if (this.y < 0) this.y = canvas.height;
        }
        draw() {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    for (let i = 0; i < 50; i++) particlesArray.push(new Particle());

    function createExplosion(massive = false) {
        const count = massive ? 200 : 70; // Más partículas para la respuesta correcta
        const x = canvas.width / 2;
        const y = canvas.height / 2;
        for (let i = 0; i < count; i++) {
            particlesArray.push(new Particle(x, y, true));
        }
    }

    function animateParticles() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < particlesArray.length; i++) {
            particlesArray[i].update();
            particlesArray[i].draw();
            if (particlesArray[i].life <= 0) {
                particlesArray.splice(i, 1);
                i--;
            }
        }
        requestAnimationFrame(animateParticles);
    }
    animateParticles();
});