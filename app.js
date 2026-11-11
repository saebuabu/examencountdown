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

// Genereer het "fluitende" geluid van een opstijgende vuurpijl
// Een echte vuurpijl-fluit is een scherpe, doordringende toon met een licht
// trillend (vibrato) karakter - geen zacht sissend geruis zonder toonhoogte.
function playLaunchSound(pan = 0, scale = 1, duration = 0.9) {
    const ctx = initAudio();
    if (!ctx) return;

    // Verderaf vuurwerk: geluid komt iets later aan en is zachter
    const delay = Math.max(0, (1 - scale) * 0.25);
    const now = ctx.currentTime + delay;
    const dur = Math.max(0.3, duration);

    const baseFreq = 900 + Math.random() * 400;

    // === Hoofdtoon: zaagtand (rijk aan boventonen) door een resonerend
    // bandpass-filter - dat geeft de scherpe, doordringende fluittoon ===
    const whistle = ctx.createOscillator();
    whistle.type = 'sawtooth';
    whistle.frequency.setValueAtTime(baseFreq * 0.75, now);
    whistle.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + dur);

    // Vibrato: het lichte trillen dat een fluitpijl herkenbaar maakt
    const vibrato = ctx.createOscillator();
    vibrato.type = 'sine';
    vibrato.frequency.value = 16 + Math.random() * 8;
    const vibratoGain = ctx.createGain();
    vibratoGain.gain.value = baseFreq * 0.025;
    vibrato.connect(vibratoGain);
    vibratoGain.connect(whistle.frequency);

    const whistleFilter = ctx.createBiquadFilter();
    whistleFilter.type = 'bandpass';
    whistleFilter.frequency.setValueAtTime(baseFreq * 0.75, now);
    whistleFilter.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + dur);
    whistleFilter.Q.value = 9;

    const whistleGain = ctx.createGain();
    const whistleVol = 0.38 * scale;
    whistleGain.gain.setValueAtTime(0, now);
    whistleGain.gain.linearRampToValueAtTime(whistleVol, now + 0.06);
    whistleGain.gain.setValueAtTime(whistleVol, now + Math.max(0.06, dur - 0.12));
    whistleGain.gain.linearRampToValueAtTime(0, now + dur);

    whistle.connect(whistleFilter);
    whistleFilter.connect(whistleGain);

    // === Windgeruis: alleen een zachte, ondersteunende laag op de achtergrond ===
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const hissBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const hissData = hissBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        hissData[i] = Math.random() * 2 - 1;
    }

    const hiss = ctx.createBufferSource();
    hiss.buffer = hissBuffer;

    const hissFilter = ctx.createBiquadFilter();
    hissFilter.type = 'highpass';
    hissFilter.frequency.value = 4500;

    const hissGain = ctx.createGain();
    const hissVol = 0.05 * scale;
    hissGain.gain.setValueAtTime(0, now);
    hissGain.gain.linearRampToValueAtTime(hissVol, now + 0.05);
    hissGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    hiss.connect(hissFilter);
    hissFilter.connect(hissGain);

    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.9;

    whistleGain.connect(panner);
    hissGain.connect(panner);
    panner.connect(masterGain);
    masterGain.connect(ctx.destination);

    whistle.start(now);
    whistle.stop(now + dur);
    vibrato.start(now);
    vibrato.stop(now + dur);
    hiss.start(now);
    hiss.stop(now + dur);
}

// Genereer vuurwerk explosie geluid met meerdere lagen en effecten
// pan: -1 (links) .. 1 (rechts) op basis van positie op het scherm
// scale: afstand-factor, <1 = verderaf (zachter/gedempter), >1 = dichterbij (harder/voller)
function playExplosionSound(pan = 0, scale = 1) {
    const ctx = initAudio();
    if (!ctx) return;

    // Geluid van verderaf vuurwerk komt iets later aan (geluidssnelheid) en klinkt gedempter
    const delay = Math.max(0, (1 - scale) * 0.3);
    const now = ctx.currentTime + delay;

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

    // === EFFECTEN: Stereo panner voor ruimtelijkheid (positie op het scherm) ===
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));

    // === EFFECTEN: Reverb (convolver) - verderaf klinkt meer diffuus ===
    const convolver = ctx.createConvolver();
    convolver.buffer = createReverbImpulse(ctx, 2.5, 3);

    const reverbGain = ctx.createGain();
    reverbGain.gain.value = Math.min(0.75, 0.35 + (1 - scale) * 0.3);

    // === EFFECTEN: Lowpass filter - demping voor geluid van verder weg ===
    const distanceFilter = ctx.createBiquadFilter();
    distanceFilter.type = 'lowpass';
    distanceFilter.frequency.value = Math.max(600, 1200 + scale * 6000);
    distanceFilter.Q.value = 0.5;

    // === EFFECTEN: Compressor voor betere dynamiek (minder agressief) ===
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -20; // Hoger = minder compressie
    compressor.knee.value = 15;
    compressor.ratio.value = 4; // Lager = meer dynamiek
    compressor.attack.value = 0.001; // Sneller = behoud transients
    compressor.release.value = 0.15;

    // === Master gain - schaalt mee met afstand (dichtbij = harder, verderaf = zachter) ===
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.65 * Math.max(0.35, Math.min(1.3, scale));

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

    // Door distance-filter, compressor en master gain
    panner.connect(distanceFilter);
    distanceFilter.connect(compressor);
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
    constructor(x, y, color, scale = 1) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.scale = scale;
        this.radius = 3 * scale;
        this.velocity = {
            x: (Math.random() - 0.5) * 8 * scale,
            y: (Math.random() - 0.5) * 8 * scale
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
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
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
    constructor(x, y, targetX, targetY, color, isFlash = false, scale = 1, canvasWidth = window.innerWidth) {
        this.x = x;
        this.y = y;
        this.targetX = targetX;
        this.targetY = targetY;
        this.color = color;
        this.isFlash = isFlash;
        this.scale = scale; // afstand-factor: <1 verderaf, >1 dichterbij
        this.canvasWidth = canvasWidth;

        // Vluchttijd licht gevarieerd voor natuurlijke mix van hoeken/snelheden
        this.flightFrames = 55 + Math.random() * 20;
        this.velocityX = (targetX - x) / this.flightFrames;
        this.velocityY = (targetY - y) / this.flightFrames;

        this.exploded = false;
        this.particles = [];
        this.smoke = [];
        this.flashIntensity = 0;

        // Stereo positie op basis van lanceerpositie op het scherm
        this.pan = Math.max(-1, Math.min(1, (x / this.canvasWidth) * 2 - 1));

        // Speel het fluit/sis-geluid van de opstijgende vuurpijl
        playLaunchSound(this.pan, this.scale, this.flightFrames / 60);
    }

    update() {
        if (!this.exploded) {
            this.x += this.velocityX;
            this.y += this.velocityY;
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

        // Pan opnieuw bepalen op de uiteindelijke positie (na schuine vlucht)
        this.pan = Math.max(-1, Math.min(1, (this.x / this.canvasWidth) * 2 - 1));

        if (this.isFlash) {
            // Witte flash vuurwerk - VEEL meer particles
            const particleCount = Math.round(200 * this.scale);
            for (let i = 0; i < particleCount; i++) {
                this.particles.push(new Particle(this.x, this.y, '#ffffff', this.scale));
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
            const particleCount = Math.round(100 * this.scale);
            for (let i = 0; i < particleCount; i++) {
                this.particles.push(new Particle(this.x, this.y, this.color, this.scale));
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

        // Speel explosie geluid af (knal + uiteenspatten), aangepast aan positie en afstand
        playExplosionSound(this.pan, this.scale);
    }

    draw(ctx) {
        if (!this.exploded) {
            ctx.save();
            ctx.fillStyle = this.color;
            const r = 3 * this.scale;
            ctx.beginPath();
            ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
            ctx.fill();

            // Trail effect - in de richting vanwaar de vuurpijl komt
            ctx.globalAlpha = 0.5;
            ctx.beginPath();
            ctx.arc(this.x - this.velocityX * 1.5, this.y - this.velocityY * 1.5, r * 0.7, 0, Math.PI * 2);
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
            targetDate: new Date('2027-01-04T09:00:00'),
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

        // Bepaal een lanceertrajectory vanuit een willekeurige hoek (links, rechts of midden)
        pickTrajectory(canvas) {
            const startY = canvas.height * 0.95;
            const targetY = canvas.height * 0.1 + Math.random() * canvas.height * 0.4;

            let startX, targetX;
            const originType = Math.random();

            if (originType < 0.3) {
                // Vanuit de linkerhoek, schuin omhoog naar rechts
                startX = canvas.width * (Math.random() * 0.12);
                targetX = startX + canvas.width * (0.25 + Math.random() * 0.4);
            } else if (originType < 0.6) {
                // Vanuit de rechterhoek, schuin omhoog naar links
                startX = canvas.width * (0.88 + Math.random() * 0.12);
                targetX = startX - canvas.width * (0.25 + Math.random() * 0.4);
            } else {
                // Vanuit het midden/onderaan, bijna recht omhoog met lichte afwijking
                startX = Math.random() * canvas.width;
                targetX = startX + (Math.random() - 0.5) * canvas.width * 0.15;
            }

            targetX = Math.max(0, Math.min(canvas.width, targetX));

            // Afstand-simulatie: <1 = verderaf (kleiner/zachter), >1 = dichtbij (groter/harder)
            const scale = 0.5 + Math.random() * 0.9;

            return { startX, startY, targetX, targetY, scale };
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

            const t = this.pickTrajectory(canvas);

            // 15% kans op wit flash vuurwerk
            const isFlash = Math.random() < 0.15;
            const color = isFlash ? '#ffffff' : colors[Math.floor(Math.random() * colors.length)];

            this.fireworks.push(new Firework(t.startX, t.startY, t.targetX, t.targetY, color, isFlash, t.scale, canvas.width));

            // Soms meerdere vuurwerken tegelijk (maar niet bij flash)
            if (!isFlash && Math.random() > 0.7) {
                const t2 = this.pickTrajectory(canvas);
                const color2 = colors[Math.floor(Math.random() * colors.length)];
                this.fireworks.push(new Firework(t2.startX, t2.startY, t2.targetX, t2.targetY, color2, false, t2.scale, canvas.width));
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
