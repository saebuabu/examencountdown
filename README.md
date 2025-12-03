# Examen Countdown - Software Development

Een aantrekkelijke Vue.js SPA met countdown klok naar het Software Development examen op **5 januari 2026** voor KW1C (Koning Willem I College).

## Features

- ✅ **Live Analoge Klok** - Geanimeerde canvas klok met uur-, minuten- en secondewijzers
- ✅ **Realtime Countdown** - Telt af in dagen, uren, minuten en seconden
- ✅ **GSAP Animaties** - Soepele transitions bij cijferwijzigingen
- ✅ **KW1C Huisstijl** - Modern, minimalistisch design met witte achtergrond
- ✅ **Responsive Design** - Werkt perfect op desktop, tablet en mobiel
- ✅ **Motiverende Boodschap** - Inspirerende tekst voor studenten

## Technologieën

- **Vue.js 3** - Progressive JavaScript framework
- **GSAP 3** - GreenSock Animation Platform voor animaties
- **Canvas API** - Voor de geanimeerde analoge klok
- **Pure CSS** - Geen externe CSS frameworks

## Installatie & Gebruik

### Optie 1: Direct openen
1. Open `index.html` in je browser
2. Dat is alles! De app werkt direct zonder build stappen

### Optie 2: Met een lokale server (aanbevolen)
```bash
# Met Python
python -m http.server 8000

# Met Node.js (npx)
npx serve

# Met PHP
php -S localhost:8000
```

Open vervolgens: `http://localhost:8000`

## Project Structuur

```
CountdownClock/
├── index.html      # Hoofdpagina met HTML structuur en styling
├── app.js          # Vue.js applicatie logica en canvas animaties
└── README.md       # Dit bestand
```

## Hoe het werkt

### Countdown Logica
```javascript
// Berekent verschil tussen nu en 5 januari 2026
const difference = targetDate - now;
days = Math.floor(difference / (1000 * 60 * 60 * 24));
hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
// etc...
```

### Canvas Animatie
- Gebruikt `requestAnimationFrame` voor vloeiende 60fps animatie
- Tekent wijzerplaat met uur- en minuutmarkeringen
- Drie wijzers (uren, minuten, seconden) draaien in realtime
- Gradient achtergrond met KW1C kleuren

### GSAP Animaties
- Cijfers "pulseren" bij elke update
- Hover effect op countdown blokken
- Smooth scale transitions

## Aanpassingen

### Datum wijzigen
In `app.js`, regel 9:
```javascript
targetDate: new Date('2026-01-05T00:00:00')
```

### Kleuren aanpassen
In `index.html`, CSS sectie:
```css
background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
```

### Tekst wijzigen
In `index.html`, motivation sectie:
```html
<div class="motivation">
    <h2>Jouw eigen titel hier</h2>
    <p>Jouw eigen motiverende tekst hier</p>
</div>
```

## Browser Compatibiliteit

- Chrome/Edge: ✅
- Firefox: ✅
- Safari: ✅
- Opera: ✅
- IE11: ❌ (Vue 3 ondersteunt IE11 niet)

## Licentie

Vrij te gebruiken voor educatieve doeleinden.

## Contact

Made with ❤️ for KW1C Software Development students

---

**Veel succes met je examen! 🚀**
