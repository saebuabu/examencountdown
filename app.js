const { createApp } = Vue;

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

// Firework class voor opstijgende raket
class Firework {
    constructor(x, y, targetY, color) {
        this.x = x;
        this.y = y;
        this.targetY = targetY;
        this.color = color;
        this.velocity = (targetY - y) / 60;
        this.exploded = false;
        this.particles = [];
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
        }
    }

    explode() {
        this.exploded = true;
        const particleCount = 100;
        for (let i = 0; i < particleCount; i++) {
            this.particles.push(new Particle(this.x, this.y, this.color));
        }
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
            this.particles.forEach(p => p.draw(ctx));
        }
    }

    isDone() {
        return this.exploded && this.particles.length === 0;
    }
}

createApp({
    data() {
        return {
            days: 0,
            hours: 0,
            minutes: 0,
            seconds: 0,
            targetDate: new Date('2026-01-05T00:00:00'),
            canvas: null,
            ctx: null,
            animationFrame: null,
            fireworksCanvas: null,
            fireworksCtx: null,
            fireworks: [],
            fireworkInterval: null
        }
    },
    mounted() {
        this.initCanvas();
        this.initFireworks();
        this.updateCountdown();
        this.startClock();
        this.startFireworks();

        // Update countdown elke seconde
        setInterval(() => {
            this.updateCountdown();
        }, 1000);
    },
    methods: {
        initCanvas() {
            this.canvas = document.getElementById('clockCanvas');
            this.ctx = this.canvas.getContext('2d');
        },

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

        startClock() {
            const animate = () => {
                this.drawClock();
                this.animationFrame = requestAnimationFrame(animate);
            };
            animate();
        },

        drawClock() {
            const canvas = this.canvas;
            const ctx = this.ctx;
            const centerX = canvas.width / 2;
            const centerY = canvas.height / 2;
            const radius = 120;

            // Clear canvas
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Teken achtergrond cirkel met gradient
            const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
            gradient.addColorStop(0, '#003D82');
            gradient.addColorStop(1, '#0066CC');

            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
            ctx.fillStyle = gradient;
            ctx.fill();

            // Witte binnencirkel
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius - 10, 0, 2 * Math.PI);
            ctx.fillStyle = 'white';
            ctx.fill();

            // Teken uurmarkeringen
            ctx.strokeStyle = '#003D82';
            ctx.lineWidth = 3;
            for (let i = 0; i < 12; i++) {
                const angle = (i * 30 - 90) * Math.PI / 180;
                const startX = centerX + Math.cos(angle) * (radius - 25);
                const startY = centerY + Math.sin(angle) * (radius - 25);
                const endX = centerX + Math.cos(angle) * (radius - 35);
                const endY = centerY + Math.sin(angle) * (radius - 35);

                ctx.beginPath();
                ctx.moveTo(startX, startY);
                ctx.lineTo(endX, endY);
                ctx.stroke();
            }

            // Teken minuutmarkeringen
            ctx.lineWidth = 1;
            for (let i = 0; i < 60; i++) {
                if (i % 5 !== 0) {
                    const angle = (i * 6 - 90) * Math.PI / 180;
                    const startX = centerX + Math.cos(angle) * (radius - 20);
                    const startY = centerY + Math.sin(angle) * (radius - 20);
                    const endX = centerX + Math.cos(angle) * (radius - 25);
                    const endY = centerY + Math.sin(angle) * (radius - 25);

                    ctx.beginPath();
                    ctx.moveTo(startX, startY);
                    ctx.lineTo(endX, endY);
                    ctx.stroke();
                }
            }

            // Huidige tijd
            const now = new Date();
            const hours = now.getHours() % 12;
            const minutes = now.getMinutes();
            const seconds = now.getSeconds();
            const milliseconds = now.getMilliseconds();

            // Teken secondewijzer
            const secondAngle = ((seconds + milliseconds / 1000) * 6 - 90) * Math.PI / 180;
            this.drawHand(ctx, centerX, centerY, secondAngle, radius - 30, 2, '#e74c3c');

            // Teken minutenwijzer
            const minuteAngle = ((minutes + seconds / 60) * 6 - 90) * Math.PI / 180;
            this.drawHand(ctx, centerX, centerY, minuteAngle, radius - 40, 4, '#0066CC');

            // Teken urenwijzer
            const hourAngle = ((hours + minutes / 60) * 30 - 90) * Math.PI / 180;
            this.drawHand(ctx, centerX, centerY, hourAngle, radius - 60, 6, '#003D82');

            // Middelpunt
            ctx.beginPath();
            ctx.arc(centerX, centerY, 8, 0, 2 * Math.PI);
            ctx.fillStyle = '#003D82';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(centerX, centerY, 4, 0, 2 * Math.PI);
            ctx.fillStyle = 'white';
            ctx.fill();
        },

        drawHand(ctx, x, y, angle, length, width, color) {
            ctx.beginPath();
            ctx.lineWidth = width;
            ctx.lineCap = 'round';
            ctx.strokeStyle = color;
            ctx.moveTo(x, y);
            ctx.lineTo(
                x + Math.cos(angle) * length,
                y + Math.sin(angle) * length
            );
            ctx.stroke();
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

            // Vuurt regelmatig nieuwe vuurwerken af
            this.fireworkInterval = setInterval(() => {
                this.launchRandomFirework();
            }, 800);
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
            const color = colors[Math.floor(Math.random() * colors.length)];

            this.fireworks.push(new Firework(x, startY, targetY, color));

            // Soms meerdere vuurwerken tegelijk
            if (Math.random() > 0.7) {
                const x2 = Math.random() * canvas.width;
                const targetY2 = canvas.height * 0.1 + Math.random() * canvas.height * 0.4;
                const color2 = colors[Math.floor(Math.random() * colors.length)];
                this.fireworks.push(new Firework(x2, startY, targetY2, color2));
            }
        },

        drawFireworks() {
            const ctx = this.fireworksCtx;
            const canvas = this.fireworksCanvas;

            // Fade effect voor trails
            ctx.fillStyle = 'rgba(26, 26, 26, 0.1)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Update en teken alle vuurwerken
            this.fireworks = this.fireworks.filter(fw => !fw.isDone());
            this.fireworks.forEach(fw => {
                fw.update();
                fw.draw(ctx);
            });
        }
    },
    beforeUnmount() {
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
        }
        if (this.fireworkInterval) {
            clearInterval(this.fireworkInterval);
        }
    }
}).mount('#app');
