const { createApp } = Vue;

// Audio context voor geluidseffecten
let audioContext = null;

// Initialiseer audio context (moet na user interaction)
function initAudio() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioContext;
}

// Maak een reverb impulse response
function createReverbImpulse(ctx, duration = 2.0, decay = 2.5) {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * duration;
    const impulse = ctx.createBuffer(2, length, sampleRate);
    const leftChannel = impulse.getChannelData(0);
    const rightChannel = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
        const n = length - i;
        leftChannel[i] = (Math.random() * 2 - 1) * Math.pow(n / length, decay);
        rightChannel[i] = (Math.random() * 2 - 1) * Math.pow(n / length, decay);
    }
    return impulse;
}

// Genereer vuurwerk explosie geluid met meerdere lagen en effecten
function playExplosionSound() {
    const ctx = initAudio();
    if (!ctx) return;

    const now = ctx.currentTime;

    // === LAAG 1: Diepe boom (lage frequenties) - VEEL HARDER ===
    const boom = ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(80, now);
    boom.frequency.exponentialRampToValueAtTime(25, now + 0.2);

    const boomGain = ctx.createGain();
    boomGain.gain.setValueAtTime(1.2, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    boom.connect(boomGain);

    // === LAAG 1B: Extra sub-bass voor meer kracht ===
    const subBass = ctx.createOscillator();
    subBass.type = 'triangle';
    subBass.frequency.setValueAtTime(50, now);
    subBass.frequency.exponentialRampToValueAtTime(20, now + 0.3);

    const subBassGain = ctx.createGain();
    subBassGain.gain.setValueAtTime(0.8, now);
    subBassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    subBass.connect(subBassGain);

    // === LAAG 2: Mid-range crackling (white noise met bandpass) ===
    const bufferSize = ctx.sampleRate * 1.5;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        noiseData[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter1 = ctx.createBiquadFilter();
    filter1.type = 'bandpass';
    filter1.frequency.value = 1200 + Math.random() * 800;
    filter1.Q.value = 2;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0, now);
    noiseGain.gain.linearRampToValueAtTime(0.9, now + 0.002); // Snellere, hardere attack
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

    noise.connect(filter1);
    filter1.connect(noiseGain);

    // === LAAG 3: Hoge sparkle (high-pass gefilterde noise) ===
    const sparkleBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const sparkleData = sparkleBuffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        sparkleData[i] = Math.random() * 2 - 1;
    }

    const sparkle = ctx.createBufferSource();
    sparkle.buffer = sparkleBuffer;

    const filterHigh = ctx.createBiquadFilter();
    filterHigh.type = 'highpass';
    filterHigh.frequency.value = 3000;
    filterHigh.Q.value = 1;

    const sparkleGain = ctx.createGain();
    sparkleGain.gain.setValueAtTime(0, now);
    sparkleGain.gain.linearRampToValueAtTime(0.6, now + 0.003); // Harder en sneller
    sparkleGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

    sparkle.connect(filterHigh);
    filterHigh.connect(sparkleGain);

    // === EFFECTEN: Stereo panner voor ruimtelijkheid ===
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.random() * 2 - 1; // Random positie in stereo veld

    // === EFFECTEN: Reverb (convolver) ===
    const convolver = ctx.createConvolver();
    convolver.buffer = createReverbImpulse(ctx, 2.5, 3);

    const reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.35; // Minder reverb voor meer directe punch

    // === EFFECTEN: Compressor voor betere dynamiek (minder agressief) ===
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -20; // Hoger = minder compressie
    compressor.knee.value = 15;
    compressor.ratio.value = 4; // Lager = meer dynamiek
    compressor.attack.value = 0.001; // Sneller = behoud transients
    compressor.release.value = 0.15;

    // === Master gain - VEEL HARDER ===
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.65; // Was 0.25, nu veel harder

    // === Verbind alles ===
    // Dry signaal (direct geluid) - Verhoogd
    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.9; // Was 0.7, nu harder

    boomGain.connect(dryGain);
    subBassGain.connect(dryGain);
    noiseGain.connect(dryGain);
    sparkleGain.connect(dryGain);

    // Wet signaal (reverb)
    boomGain.connect(convolver);
    subBassGain.connect(convolver);
    noiseGain.connect(convolver);
    sparkleGain.connect(convolver);
    convolver.connect(reverbGain);

    // Mix dry en wet
    dryGain.connect(panner);
    reverbGain.connect(panner);

    // Door compressor en master gain
    panner.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    // === Start alle geluidsbronnen ===
    boom.start(now);
    boom.stop(now + 0.5);

    subBass.start(now);
    subBass.stop(now + 0.4);

    noise.start(now);
    noise.stop(now + 1.5);

    sparkle.start(now + 0.005);
    sparkle.stop(now + 1.5);
}

// Particle class voor vuurwerk explosies
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.velocity = {
            x: (Math.random() - 0.5) * 8,
            y: (Math.random() - 0.5) * 8
        };
        this.alpha = 1;
        this.decay = Math.random() * 0.015 + 0.015;
        this.gravity = 0.1;
        this.friction = 0.98;
    }

    update() {
        this.velocity.x *= this.friction;
        this.velocity.y *= this.friction;
        this.velocity.y += this.gravity;
        this.x += this.velocity.x;
        this.y += this.velocity.y;
        this.alpha -= this.decay;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// Smoke particle class voor rook effecten
class SmokeParticle {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = Math.random() * 20 + 10;
        this.velocity = {
            x: (Math.random() - 0.5) * 0.5,
            y: -Math.random() * 0.5 - 0.3 // Drijft omhoog
        };
        this.alpha = 0.4;
        this.decay = Math.random() * 0.005 + 0.003;
        this.expansion = 1.02; // Rook expand langzaam
    }

    update() {
        this.velocity.x *= 0.99;
        this.velocity.y *= 0.98;
        this.x += this.velocity.x;
        this.y += this.velocity.y;
        this.alpha -= this.decay;
        this.size *= this.expansion;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;

        // Gradient voor zachte rook
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
        gradient.addColorStop(0, 'rgba(200, 200, 200, 0.4)');
        gradient.addColorStop(0.5, 'rgba(150, 150, 150, 0.2)');
        gradient.addColorStop(1, 'rgba(100, 100, 100, 0)');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    isDone() {
        return this.alpha <= 0;
    }
}

// Firework class voor opstijgende raket
class Firework {
    constructor(x, y, targetY, color, isFlash = false) {
        this.x = x;
        this.y = y;
        this.targetY = targetY;
        this.color = color;
        this.velocity = (targetY - y) / 60;
        this.exploded = false;
        this.particles = [];
        this.smoke = [];
        this.isFlash = isFlash;
        this.flashIntensity = 0;
    }

    update() {
        if (!this.exploded) {
            this.y += this.velocity;
            if (this.y <= this.targetY) {
                this.explode();
            }
        } else {
            this.particles = this.particles.filter(p => p.alpha > 0);
            this.particles.forEach(p => p.update());

            // Update rook
            this.smoke = this.smoke.filter(s => !s.isDone());
            this.smoke.forEach(s => s.update());

            // Flash fade out
            if (this.flashIntensity > 0) {
                this.flashIntensity *= 0.92;
            }
        }
    }

    explode() {
        this.exploded = true;

        if (this.isFlash) {
            // Witte flash vuurwerk - VEEL meer particles
            const particleCount = 200;
            for (let i = 0; i < particleCount; i++) {
                this.particles.push(new Particle(this.x, this.y, '#ffffff'));
            }
            this.flashIntensity = 1.0; // Trigger flash effect

            // Extra rook voor flash vuurwerk
            const smokeCount = 40;
            for (let i = 0; i < smokeCount; i++) {
                setTimeout(() => {
                    this.smoke.push(new SmokeParticle(
                        this.x + (Math.random() - 0.5) * 50,
                        this.y + (Math.random() - 0.5) * 30
                    ));
                }, i * 20);
            }
        } else {
            // Normale explosie
            const particleCount = 100;
            for (let i = 0; i < particleCount; i++) {
                this.particles.push(new Particle(this.x, this.y, this.color));
            }

            // Wat rook particles (30% kans op zichtbare rook)
            if (Math.random() < 0.3) {
                const smokeCount = 8 + Math.floor(Math.random() * 8);
                for (let i = 0; i < smokeCount; i++) {
                    setTimeout(() => {
                        this.smoke.push(new SmokeParticle(
                            this.x + (Math.random() - 0.5) * 30,
                            this.y + (Math.random() - 0.5) * 20
                        ));
                    }, i * 30);
                }
            }
        }

        // Speel explosie geluid af
        playExplosionSound();
    }

    draw(ctx) {
        if (!this.exploded) {
            ctx.save();
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, 3, 0, Math.PI * 2);
            ctx.fill();

            // Trail effect
            ctx.globalAlpha = 0.5;
            ctx.beginPath();
            ctx.arc(this.x, this.y + 10, 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else {
            // Teken rook eerst (achtergrond)
            this.smoke.forEach(s => s.draw(ctx));
            // Dan particles (voorgrond)
            this.particles.forEach(p => p.draw(ctx));
        }
    }

    isDone() {
        return this.exploded && this.particles.length === 0 && this.smoke.length === 0;
    }

    getFlashIntensity() {
        return this.flashIntensity;
    }
}

createApp({
    data() {
        return {
            days: 0,
            hours: 0,
            minutes: 0,
            seconds: 0,
            currentTime: '00:00:00',
            currentDate: '',
            targetDate: new Date('2026-01-06T09:00:00'),
            fireworksCanvas: null,
            fireworksCtx: null,
            fireworks: [],
            fireworkInterval: null
        }
    },
    mounted() {
        this.initFireworks();
        this.updateCountdown();
        this.updateDigitalClock();
        this.startFireworks();

        // Initialiseer audio bij eerste click (vereist door browsers)
        const initAudioOnClick = () => {
            initAudio();
            document.removeEventListener('click', initAudioOnClick);
        };
        document.addEventListener('click', initAudioOnClick);

        // Update countdown en digitale klok elke seconde
        setInterval(() => {
            this.updateCountdown();
            this.updateDigitalClock();
        }, 1000);
    },
    methods: {
        updateCountdown() {
            const now = new Date();
            const difference = this.targetDate - now;

            if (difference > 0) {
                this.days = Math.floor(difference / (1000 * 60 * 60 * 24));
                this.hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                this.minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
                this.seconds = Math.floor((difference % (1000 * 60)) / 1000);

                // Animeer de waarden met GSAP
                this.animateValue('days');
                this.animateValue('hours');
                this.animateValue('minutes');
                this.animateValue('seconds');
            } else {
                this.days = 0;
                this.hours = 0;
                this.minutes = 0;
                this.seconds = 0;
            }
        },

        animateValue(property) {
            const elements = document.querySelectorAll('.time-value');
            elements.forEach(el => {
                if (el.textContent !== this[property].toString()) {
                    gsap.from(el, {
                        scale: 1.2,
                        duration: 0.3,
                        ease: "back.out"
                    });
                }
            });
        },

        updateDigitalClock() {
            const now = new Date();

            // Formatteer tijd (HH:MM:SS)
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const seconds = String(now.getSeconds()).padStart(2, '0');
            this.currentTime = `${hours}:${minutes}:${seconds}`;

            // Formatteer datum
            const days = ['Zondag', 'Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag'];
            const months = ['januari', 'februari', 'maart', 'april', 'mei', 'juni',
                          'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

            const dayName = days[now.getDay()];
            const day = now.getDate();
            const month = months[now.getMonth()];
            const year = now.getFullYear();

            this.currentDate = `${dayName}, ${day} ${month} ${year}`;
        },

        initFireworks() {
            this.fireworksCanvas = document.getElementById('fireworksCanvas');
            this.fireworksCtx = this.fireworksCanvas.getContext('2d');

            // Set canvas size
            this.resizeFireworksCanvas();
            window.addEventListener('resize', () => this.resizeFireworksCanvas());
        },

        resizeFireworksCanvas() {
            const container = this.fireworksCanvas.parentElement;
            this.fireworksCanvas.width = container.offsetWidth;
            this.fireworksCanvas.height = container.offsetHeight;
        },

        startFireworks() {
            // Start animatie loop
            const animate = () => {
                this.drawFireworks();
                requestAnimationFrame(animate);
            };
            animate();

            // Variabel interval voor realistische vuurwerk timing
            const scheduleNextFirework = () => {
                // 20% kans op cobra-effect (snelle serie)
                if (Math.random() < 0.20) {
                    this.launchCobra();
                    // Na een cobra, langere pauze
                    this.fireworkInterval = setTimeout(scheduleNextFirework, 1500 + Math.random() * 1000);
                } else {
                    // Normale enkele explosie
                    this.launchRandomFirework();
                    // Variabel interval: 400-1200ms
                    const interval = 400 + Math.random() * 800;
                    this.fireworkInterval = setTimeout(scheduleNextFirework, interval);
                }
            };

            scheduleNextFirework();
        },

        launchCobra() {
            // Cobra effect: 5-8 vuurwerken snel achter elkaar
            const count = 5 + Math.floor(Math.random() * 4);
            const baseDelay = 80; // ms tussen elk shot

            for (let i = 0; i < count; i++) {
                setTimeout(() => {
                    this.launchRandomFirework();
                }, i * baseDelay);
            }
        },

        launchRandomFirework() {
            const canvas = this.fireworksCanvas;
            const colors = [
                '#FF1744', // Rood
                '#F50057', // Roze
                '#D500F9', // Paars
                '#651FFF', // Diep paars
                '#2979FF', // Blauw
                '#00E5FF', // Cyaan
                '#00E676', // Groen
                '#FFEA00', // Geel
                '#FF9100', // Oranje
                '#ffffff'  // Wit
            ];

            const x = Math.random() * canvas.width;
            // Start onderaan de bovenste helft (bijna bij 100% van de canvas hoogte)
            const startY = canvas.height * 0.95;
            // Explodeer in het bovenste gedeelte (tussen 10% en 50% van de canvas hoogte)
            const targetY = canvas.height * 0.1 + Math.random() * canvas.height * 0.4;

            // 15% kans op wit flash vuurwerk
            const isFlash = Math.random() < 0.15;
            const color = isFlash ? '#ffffff' : colors[Math.floor(Math.random() * colors.length)];

            this.fireworks.push(new Firework(x, startY, targetY, color, isFlash));

            // Soms meerdere vuurwerken tegelijk (maar niet bij flash)
            if (!isFlash && Math.random() > 0.7) {
                const x2 = Math.random() * canvas.width;
                const targetY2 = canvas.height * 0.1 + Math.random() * canvas.height * 0.4;
                const color2 = colors[Math.floor(Math.random() * colors.length)];
                this.fireworks.push(new Firework(x2, startY, targetY2, color2, false));
            }
        },

        drawFireworks() {
            const ctx = this.fireworksCtx;
            const canvas = this.fireworksCanvas;

            // Fade effect voor trails
            ctx.fillStyle = 'rgba(26, 26, 26, 0.1)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Bereken totale flash intensiteit van alle vuurwerken
            let maxFlashIntensity = 0;
            this.fireworks.forEach(fw => {
                const intensity = fw.getFlashIntensity();
                if (intensity > maxFlashIntensity) {
                    maxFlashIntensity = intensity;
                }
            });

            // Teken flash overlay (hele hemel oplichten)
            if (maxFlashIntensity > 0) {
                ctx.save();
                ctx.globalAlpha = maxFlashIntensity * 0.6;
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.restore();
            }

            // Update en teken alle vuurwerken
            this.fireworks = this.fireworks.filter(fw => !fw.isDone());
            this.fireworks.forEach(fw => {
                fw.update();
                fw.draw(ctx);
            });
        }
    },
    beforeUnmount() {
        if (this.fireworkInterval) {
            clearTimeout(this.fireworkInterval);
        }
    }
}).mount('#app');
