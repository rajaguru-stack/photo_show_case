import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const photosDir = path.join(rootDir, 'src', 'assets', 'photos');

const DEMO_IMAGES = [
  // LANDSCAPE
  {
    category: 'landscape',
    filename: 'zanskar-solitude.webp',
    width: 2400,
    height: 1600,
    aspect: '3:2',
    svg: `
      <svg width="2400" height="1600" viewBox="0 0 2400 1600" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#0a1128"/>
            <stop offset="35%" stop-color="#1c2541"/>
            <stop offset="65%" stop-color="#474973"/>
            <stop offset="85%" stop-color="#e09f3e"/>
            <stop offset="100%" stop-color="#fff3b0"/>
          </linearGradient>
          <radialGradient id="sun" cx="70%" cy="60%" r="35%">
            <stop offset="0%" stop-color="#fff3b0" stop-opacity="0.9"/>
            <stop offset="40%" stop-color="#e09f3e" stop-opacity="0.5"/>
            <stop offset="100%" stop-color="#e09f3e" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="mtn1" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#161b26"/>
            <stop offset="100%" stop-color="#0b0e14"/>
          </linearGradient>
          <linearGradient id="mtn2" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#2a324b"/>
            <stop offset="100%" stop-color="#171e2e"/>
          </linearGradient>
          <filter id="noise">
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" result="noise"/>
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.07 0"/>
            <feBlend mode="multiply" in="SourceGraphic" in2="noise"/>
          </filter>
        </defs>
        <rect width="2400" height="1600" fill="url(#sky)"/>
        <circle cx="1680" cy="960" r="500" fill="url(#sun)"/>
        <!-- Distant Peaks -->
        <polygon points="0,1100 400,750 900,1050 1400,680 1900,1020 2400,720 2400,1600 0,1600" fill="url(#mtn2)" opacity="0.85"/>
        <!-- Midground Peaks -->
        <polygon points="0,1250 550,880 1100,1200 1650,820 2200,1180 2400,1100 2400,1600 0,1600" fill="url(#mtn1)"/>
        <!-- Foreground Valley & Ridge -->
        <polygon points="0,1380 350,1280 800,1450 1350,1220 1850,1400 2400,1300 2400,1600 0,1600" fill="#06080b"/>
        <!-- Mist / Light haze -->
        <rect y="1050" width="2400" height="250" fill="#e09f3e" opacity="0.12" filter="blur(30px)"/>
        <!-- Film Vignette overlay -->
        <radialGradient id="vig" cx="50%" cy="50%" r="70%">
          <stop offset="60%" stop-color="#000" stop-opacity="0"/>
          <stop offset="100%" stop-color="#000" stop-opacity="0.6"/>
        </radialGradient>
        <rect width="2400" height="1600" fill="url(#vig)"/>
      </svg>
    `
  },
  {
    category: 'landscape',
    filename: 'thar-golden-dunes.webp',
    width: 2400,
    height: 1350,
    aspect: '16:9',
    svg: `
      <svg width="2400" height="1350" viewBox="0 0 2400 1350" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="duneSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#1a2e40"/>
            <stop offset="50%" stop-color="#8c5835"/>
            <stop offset="100%" stop-color="#e8984a"/>
          </linearGradient>
          <linearGradient id="sand1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#f5a623"/>
            <stop offset="50%" stop-color="#d4791e"/>
            <stop offset="100%" stop-color="#5a2d0c"/>
          </linearGradient>
          <linearGradient id="sand2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#bd631b"/>
            <stop offset="100%" stop-color="#e8984a"/>
          </linearGradient>
        </defs>
        <rect width="2400" height="1350" fill="url(#duneSky)"/>
        <!-- Glowing Sun at low angle -->
        <circle cx="450" cy="550" r="180" fill="#ffeaa7" opacity="0.8"/>
        <!-- Sweeping Dunes -->
        <path d="M0,750 Q600,600 1200,850 T2400,700 L2400,1350 L0,1350 Z" fill="url(#sand1)"/>
        <path d="M0,900 Q800,780 1500,1020 T2400,950 L2400,1350 L0,1350 Z" fill="url(#sand2)" opacity="0.9"/>
        <path d="M0,1080 Q950,920 1800,1180 T2400,1120 L2400,1350 L0,1350 Z" fill="#421f08"/>
        <!-- Lone camel caravan silhouette -->
        <g transform="translate(1350, 780) scale(0.65)" fill="#1c0d04">
          <ellipse cx="60" cy="40" rx="45" ry="30"/>
          <path d="M90,30 Q120,10 130,-20 Q135,-35 125,-40 Q115,-35 110,-10 L95,15 Z"/>
          <line x1="30" y1="65" x2="25" y2="120" stroke="#1c0d04" stroke-width="6"/>
          <line x1="45" y1="65" x2="40" y2="120" stroke="#1c0d04" stroke-width="6"/>
          <line x1="75" y1="65" x2="80" y2="120" stroke="#1c0d04" stroke-width="6"/>
          <line x1="90" y1="65" x2="95" y2="120" stroke="#1c0d04" stroke-width="6"/>
        </g>
      </svg>
    `
  },
  {
    category: 'landscape',
    filename: 'munnar-mist-valleys.webp',
    width: 2400,
    height: 1600,
    aspect: '3:2',
    svg: `
      <svg width="2400" height="1600" viewBox="0 0 2400 1600" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="mistSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#1e2d24"/>
            <stop offset="50%" stop-color="#3c5a45"/>
            <stop offset="100%" stop-color="#c1d7ae"/>
          </linearGradient>
          <linearGradient id="teaHill1" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#2d5a27"/>
            <stop offset="100%" stop-color="#0e230f"/>
          </linearGradient>
        </defs>
        <rect width="2400" height="1600" fill="url(#mistSky)"/>
        <!-- Rolling Shola Hills -->
        <path d="M0,900 C500,750 800,1050 1300,850 C1800,650 2100,950 2400,800 L2400,1600 L0,1600 Z" fill="#1b3b22" opacity="0.8"/>
        <!-- Mist band -->
        <ellipse cx="1200" cy="920" rx="1400" ry="120" fill="#e8f0e6" opacity="0.45"/>
        <path d="M0,1050 C600,920 1000,1200 1600,1000 C2000,880 2200,1100 2400,1020 L2400,1600 L0,1600 Z" fill="url(#teaHill1)"/>
        <path d="M0,1280 C500,1150 1100,1350 1700,1180 C2100,1080 2300,1250 2400,1200 L2400,1600 L0,1600 Z" fill="#081409"/>
      </svg>
    `
  },

  // STREET
  {
    category: 'street',
    filename: 'varanasi-ghat-lanterns.webp',
    width: 1800,
    height: 2400,
    aspect: '3:4',
    svg: `
      <svg width="1800" height="2400" viewBox="0 0 1800 2400" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="duskRiver" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#0b101d"/>
            <stop offset="45%" stop-color="#1f2438"/>
            <stop offset="70%" stop-color="#5c3826"/>
            <stop offset="100%" stop-color="#140f0c"/>
          </linearGradient>
          <radialGradient id="aartiGlow" cx="45%" cy="62%" r="40%">
            <stop offset="0%" stop-color="#ffb703" stop-opacity="0.95"/>
            <stop offset="30%" stop-color="#fb8500" stop-opacity="0.6"/>
            <stop offset="70%" stop-color="#fb8500" stop-opacity="0.15"/>
            <stop offset="100%" stop-color="#000" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1800" height="2400" fill="url(#duskRiver)"/>
        <!-- River surface reflections -->
        <rect y="1500" width="1800" height="900" fill="#0d111a"/>
        <!-- Ghat stone steps -->
        <polygon points="0,900 700,1100 700,1800 0,1600" fill="#221e1b"/>
        <polygon points="200,950 900,1150 900,1900 200,1700" fill="#181513"/>
        <polygon points="500,1050 1300,1280 1300,2100 500,1850" fill="#0f0d0c"/>
        <!-- Aarti Glow -->
        <circle cx="850" cy="1450" r="500" fill="url(#aartiGlow)"/>
        <!-- Floating diyas on the river -->
        <ellipse cx="1400" cy="1800" rx="30" ry="12" fill="#ffb703"/>
        <ellipse cx="1200" cy="1950" rx="20" ry="8" fill="#ffb703"/>
        <ellipse cx="1550" cy="1900" rx="24" ry="10" fill="#ffb703"/>
        <ellipse cx="1050" cy="2100" rx="35" ry="14" fill="#fb8500"/>
        <!-- Wooden boat silhouette -->
        <path d="M950,1720 C1100,1720 1250,1740 1320,1760 C1200,1780 1000,1780 920,1760 Z" fill="#080706"/>
        <line x1="1100" y1="1680" x2="1100" y2="1750" stroke="#080706" stroke-width="8"/>
        <!-- Devotee Priest silhouette -->
        <path d="M780,1350 C780,1310 820,1310 820,1350 L840,1470 L760,1470 Z" fill="#0a0807"/>
        <circle cx="800" cy="1290" r="22" fill="#0a0807"/>
      </svg>
    `
  },
  {
    category: 'street',
    filename: 'kochi-monsoon-tram.webp',
    width: 2400,
    height: 1600,
    aspect: '3:2',
    svg: `
      <svg width="2400" height="1600" viewBox="0 0 2400 1600" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="streetWet" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#0a0e17"/>
            <stop offset="60%" stop-color="#161f30"/>
            <stop offset="100%" stop-color="#080b12"/>
          </linearGradient>
          <radialGradient id="neonLight" cx="30%" cy="40%" r="50%">
            <stop offset="0%" stop-color="#06d6a0" stop-opacity="0.8"/>
            <stop offset="50%" stop-color="#118ab2" stop-opacity="0.3"/>
            <stop offset="100%" stop-color="#000" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="amberLight" cx="75%" cy="45%" r="45%">
            <stop offset="0%" stop-color="#ffb703" stop-opacity="0.9"/>
            <stop offset="60%" stop-color="#d4791e" stop-opacity="0.25"/>
            <stop offset="100%" stop-color="#000" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="2400" height="1600" fill="url(#streetWet)"/>
        <!-- Colonial Architecture facade -->
        <rect x="100" y="300" width="900" height="850" fill="#131722"/>
        <rect x="180" y="450" width="120" height="220" rx="60" fill="#ffb703" opacity="0.35"/>
        <rect x="420" y="450" width="120" height="220" rx="60" fill="#ffb703" opacity="0.35"/>
        <rect x="660" y="450" width="120" height="220" rx="60" fill="#06d6a0" opacity="0.4"/>
        <!-- Rain sheen on asphalt -->
        <rect y="1150" width="2400" height="450" fill="#0e131d"/>
        <ellipse cx="650" cy="1350" rx="400" ry="60" fill="#06d6a0" opacity="0.25"/>
        <ellipse cx="1700" cy="1380" rx="550" ry="80" fill="#ffb703" opacity="0.3"/>
        <!-- Rain streaks -->
        <line x1="200" y1="200" x2="160" y2="400" stroke="#ffffff" stroke-width="1.5" opacity="0.15"/>
        <line x1="700" y1="350" x2="660" y2="550" stroke="#ffffff" stroke-width="1.5" opacity="0.15"/>
        <line x1="1400" y1="150" x2="1360" y2="350" stroke="#ffffff" stroke-width="1.5" opacity="0.15"/>
        <line x1="1900" y1="450" x2="1860" y2="650" stroke="#ffffff" stroke-width="1.5" opacity="0.15"/>
        <!-- Person with Umbrella silhouette -->
        <circle cx="1250" cy="1120" r="16" fill="#000"/>
        <path d="M1230,1140 L1270,1140 L1285,1270 L1215,1270 Z" fill="#000"/>
        <path d="M1170,1100 Q1250,1050 1330,1100 Z" fill="#d4791e"/>
      </svg>
    `
  },
  {
    category: 'street',
    filename: 'old-delhi-tea-dawn.webp',
    width: 2000,
    height: 2500,
    aspect: '4:5',
    svg: `
      <svg width="2000" height="2500" viewBox="0 0 2000 2500" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="alley" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#111217"/>
            <stop offset="60%" stop-color="#2a1f18"/>
            <stop offset="100%" stop-color="#0c0b0a"/>
          </linearGradient>
          <radialGradient id="kettleSteam" cx="50%" cy="55%" r="35%">
            <stop offset="0%" stop-color="#ffd166" stop-opacity="0.8"/>
            <stop offset="40%" stop-color="#f77f00" stop-opacity="0.4"/>
            <stop offset="100%" stop-color="#000" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="2000" height="2500" fill="url(#alley)"/>
        <!-- Narrow alley walls -->
        <polygon points="0,0 450,400 450,2500 0,2500" fill="#1b1715"/>
        <polygon points="2000,0 1550,400 1550,2500 2000,2500" fill="#161311"/>
        <!-- Tangled overhead cables -->
        <path d="M0,350 Q1000,550 2000,380" stroke="#000" stroke-width="4" fill="none"/>
        <path d="M0,420 Q900,680 2000,470" stroke="#000" stroke-width="3" fill="none"/>
        <path d="M0,280 Q1100,500 2000,320" stroke="#000" stroke-width="5" fill="none"/>
        <!-- Chai stall light glow -->
        <circle cx="980" cy="1480" r="450" fill="url(#kettleSteam)"/>
        <!-- Brass kettle and glasses -->
        <ellipse cx="980" cy="1550" rx="90" ry="70" fill="#e09f3e"/>
        <rect x="940" y="1440" width="80" height="50" rx="10" fill="#d4791e"/>
      </svg>
    `
  },

  // PORTRAIT
  {
    category: 'portrait',
    filename: 'indigo-artisan-rajasthan.webp',
    width: 2000,
    height: 2500,
    aspect: '4:5',
    svg: `
      <svg width="2000" height="2500" viewBox="0 0 2000 2500" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="portraitBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#0d1b2a"/>
            <stop offset="50%" stop-color="#1b263b"/>
            <stop offset="100%" stop-color="#080e14"/>
          </linearGradient>
          <radialGradient id="rembrandt" cx="42%" cy="38%" r="48%">
            <stop offset="0%" stop-color="#ffd166" stop-opacity="0.9"/>
            <stop offset="45%" stop-color="#d48b28" stop-opacity="0.4"/>
            <stop offset="85%" stop-color="#000" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="2000" height="2500" fill="url(#portraitBg)"/>
        <!-- Indigo dye vat textures in background -->
        <circle cx="1600" cy="2100" r="600" fill="#1d3557" opacity="0.6"/>
        <circle cx="400" cy="2200" r="500" fill="#1d3557" opacity="0.4"/>
        <!-- Sculpted Portrait Silhouette with Rembrandt Lighting -->
        <!-- Shoulder / Kurta -->
        <path d="M500,2500 C500,1950 700,1750 900,1700 C1100,1650 1400,1850 1550,2500 Z" fill="#243447"/>
        <!-- Neck -->
        <rect x="910" y="1450" width="200" height="300" rx="30" fill="#a46d42"/>
        <!-- Head -->
        <ellipse cx="1010" cy="1150" rx="270" ry="340" fill="#b0784a"/>
        <!-- Turban -->
        <path d="M720,1100 C700,750 1350,700 1320,1050 C1380,1120 1200,1250 1000,1150 Z" fill="#b5179e"/>
        <path d="M780,950 Q1050,820 1280,920" stroke="#f72585" stroke-width="25" fill="none"/>
        <path d="M760,1020 Q1050,900 1270,1000" stroke="#7209b7" stroke-width="22" fill="none"/>
        <!-- Face Lighting (Rembrandt triangle on cheek) -->
        <ellipse cx="980" cy="1180" rx="210" ry="260" fill="url(#rembrandt)" opacity="0.85"/>
        <!-- Beard & Moustache -->
        <path d="M840,1260 Q1010,1330 1180,1260 Q1150,1480 1010,1540 Q870,1480 840,1260 Z" fill="#eceff1" opacity="0.9"/>
        <!-- Eyes with catchlight -->
        <ellipse cx="910" cy="1130" rx="36" ry="18" fill="#1c120c"/>
        <circle cx="918" cy="1126" r="6" fill="#fff"/>
        <ellipse cx="1110" cy="1130" rx="36" ry="18" fill="#1c120c"/>
        <circle cx="1118" cy="1126" r="6" fill="#fff"/>
      </svg>
    `
  },
  {
    category: 'portrait',
    filename: 'kathakali-expression-kerala.webp',
    width: 2000,
    height: 2500,
    aspect: '4:5',
    svg: `
      <svg width="2000" height="2500" viewBox="0 0 2000 2500" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="kathakaliBg" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#0d0d0f"/>
            <stop offset="60%" stop-color="#241a0d"/>
            <stop offset="100%" stop-color="#0a0a0c"/>
          </linearGradient>
          <radialGradient id="lampLight" cx="50%" cy="45%" r="45%">
            <stop offset="0%" stop-color="#ffb703" stop-opacity="0.9"/>
            <stop offset="50%" stop-color="#fb8500" stop-opacity="0.3"/>
            <stop offset="100%" stop-color="#000" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="2000" height="2500" fill="url(#kathakaliBg)"/>
        <!-- Dramatic Vilakku (Bronze oil lamp glow) -->
        <circle cx="1000" cy="1200" r="700" fill="url(#lampLight)"/>
        <!-- Crown / Kireedam -->
        <polygon points="1000,250 820,700 1180,700" fill="#e09f3e"/>
        <circle cx="1000" cy="550" r="140" fill="#d90429"/>
        <circle cx="1000" cy="550" r="90" fill="#ffd166"/>
        <!-- Face - Green Paccha Makeup -->
        <ellipse cx="1000" cy="1220" rx="260" ry="320" fill="#2d6a4f"/>
        <!-- Chutti white border -->
        <path d="M780,1100 Q1000,1480 1220,1100" stroke="#f8f9fa" stroke-width="34" fill="none"/>
        <path d="M800,1130 Q1000,1510 1200,1130" stroke="#f8f9fa" stroke-width="24" fill="none"/>
        <!-- Expressive red eyes -->
        <ellipse cx="900" cy="1160" rx="45" ry="22" fill="#d90429"/>
        <circle cx="900" cy="1160" r="12" fill="#0b090a"/>
        <circle cx="904" cy="1157" r="4" fill="#ffffff"/>
        <ellipse cx="1100" cy="1160" rx="45" ry="22" fill="#d90429"/>
        <circle cx="1100" cy="1160" r="12" fill="#0b090a"/>
        <circle cx="1104" cy="1157" r="4" fill="#ffffff"/>
        <!-- Lips -->
        <ellipse cx="1000" cy="1360" rx="65" ry="24" fill="#d90429"/>
      </svg>
    `
  },
  {
    category: 'portrait',
    filename: 'spiti-elder-wisdom.webp',
    width: 2000,
    height: 2500,
    aspect: '4:5',
    svg: `
      <svg width="2000" height="2500" viewBox="0 0 2000 2500" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="spitiBg" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#141a24"/>
            <stop offset="65%" stop-color="#231f1d"/>
            <stop offset="100%" stop-color="#0f0e0e"/>
          </linearGradient>
        </defs>
        <rect width="2000" height="2500" fill="url(#spitiBg)"/>
        <!-- Woolen Goncha robe -->
        <path d="M400,2500 C400,1850 650,1700 900,1650 C1150,1650 1450,1850 1600,2500 Z" fill="#4a2828"/>
        <!-- Fur trimmed Tibetan hat -->
        <ellipse cx="1000" cy="880" rx="320" ry="160" fill="#2b1810"/>
        <ellipse cx="1000" cy="840" rx="260" ry="140" fill="#b07d62"/>
        <!-- Weathered Face -->
        <ellipse cx="1000" cy="1250" rx="250" ry="320" fill="#8c5835"/>
        <!-- Silver prayer beads around neck -->
        <path d="M820,1680 Q1000,1950 1180,1680" stroke="#ced4da" stroke-width="18" stroke-dasharray="16,10" fill="none"/>
        <circle cx="1000" cy="1920" r="32" fill="#06d6a0"/>
        <!-- Gentle eyes -->
        <ellipse cx="900" cy="1200" rx="35" ry="15" fill="#1b120c"/>
        <circle cx="905" cy="1198" r="5" fill="#fff"/>
        <ellipse cx="1100" cy="1200" rx="35" ry="15" fill="#1b120c"/>
        <circle cx="1105" cy="1198" r="5" fill="#fff"/>
      </svg>
    `
  },

  // WILDLIFE
  {
    category: 'wildlife',
    filename: 'ranthambore-tiger-stalk.webp',
    width: 2400,
    height: 1600,
    aspect: '3:2',
    svg: `
      <svg width="2400" height="1600" viewBox="0 0 2400 1600" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="jungleDusk" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#0a140d"/>
            <stop offset="60%" stop-color="#1b3022"/>
            <stop offset="85%" stop-color="#4a3718"/>
            <stop offset="100%" stop-color="#141009"/>
          </linearGradient>
          <radialGradient id="tigerEyeGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#ffb703"/>
            <stop offset="100%" stop-color="#d4791e"/>
          </radialGradient>
        </defs>
        <rect width="2400" height="1600" fill="url(#jungleDusk)"/>
        <!-- Bamboo & Sal Forest Silhouette -->
        <rect x="200" y="0" width="40" height="1600" fill="#070c08"/>
        <rect x="420" y="0" width="30" height="1600" fill="#070c08"/>
        <rect x="780" y="0" width="55" height="1600" fill="#09110a"/>
        <rect x="1800" y="0" width="45" height="1600" fill="#070c08"/>
        <rect x="2150" y="0" width="35" height="1600" fill="#070c08"/>
        <!-- Golden Sunlight beam through canopy -->
        <polygon points="1200,0 1600,0 1900,1600 1400,1600" fill="#ffd166" opacity="0.12"/>
        <!-- Bengal Tiger Stalking Position -->
        <!-- Muscular Body -->
        <ellipse cx="1350" cy="1050" rx="380" ry="200" fill="#f77f00"/>
        <!-- Tiger Stripes -->
        <path d="M1200,880 Q1220,1020 1210,1180" stroke="#100b08" stroke-width="26" fill="none"/>
        <path d="M1290,870 Q1320,1020 1300,1200" stroke="#100b08" stroke-width="28" fill="none"/>
        <path d="M1380,865 Q1400,1030 1390,1210" stroke="#100b08" stroke-width="30" fill="none"/>
        <path d="M1480,880 Q1500,1010 1490,1190" stroke="#100b08" stroke-width="26" fill="none"/>
        <!-- Head -->
        <ellipse cx="1020" cy="980" rx="160" ry="140" fill="#f77f00"/>
        <ellipse cx="1020" cy="1050" rx="90" ry="70" fill="#fefae0"/>
        <!-- Piercing Amber Eyes -->
        <ellipse cx="970" cy="960" rx="18" ry="14" fill="url(#tigerEyeGlow)"/>
        <line x1="970" y1="948" x2="970" y2="972" stroke="#000" stroke-width="5"/>
        <ellipse cx="1070" cy="960" rx="18" ry="14" fill="url(#tigerEyeGlow)"/>
        <line x1="1070" y1="948" x2="1070" y2="972" stroke="#000" stroke-width="5"/>
        <!-- High Grass Foreground -->
        <path d="M800,1600 L850,1150 L890,1600" fill="#2d401e"/>
        <path d="M1100,1600 L1140,1100 L1180,1600" fill="#384f24"/>
        <path d="M1450,1600 L1500,1120 L1540,1600" fill="#283a1a"/>
        <path d="M1750,1600 L1790,1180 L1830,1600" fill="#384f24"/>
      </svg>
    `
  },
  {
    category: 'wildlife',
    filename: 'bharatpur-migratory-flock.webp',
    width: 2400,
    height: 1600,
    aspect: '3:2',
    svg: `
      <svg width="2400" height="1600" viewBox="0 0 2400 1600" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="wetlandSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#1d2d44"/>
            <stop offset="45%" stop-color="#3e5c76"/>
            <stop offset="75%" stop-color="#f08080"/>
            <stop offset="100%" stop-color="#f8ad9d"/>
          </linearGradient>
        </defs>
        <rect width="2400" height="1600" fill="url(#wetlandSky)"/>
        <!-- Rising sun -->
        <circle cx="1700" cy="1000" r="280" fill="#f4a261" opacity="0.85"/>
        <!-- Wetland water reflection -->
        <rect y="1150" width="2400" height="450" fill="#1b263b"/>
        <ellipse cx="1700" cy="1260" rx="400" ry="50" fill="#f4a261" opacity="0.45"/>
        <!-- Flocks of Bar-headed Geese in V-formation -->
        <g fill="#0b0e14">
          <path d="M600,450 Q630,420 660,450 Q640,440 600,450 Z"/>
          <path d="M680,400 Q710,370 740,400 Q720,390 680,400 Z"/>
          <path d="M760,350 Q790,320 820,350 Q800,340 760,350 Z"/>
          <path d="M840,300 Q870,270 900,300 Q880,290 840,300 Z"/>
          <path d="M920,350 Q950,320 980,350 Q960,340 920,350 Z"/>
          <path d="M1000,400 Q1030,370 1060,400 Q1040,390 1000,400 Z"/>
          <path d="M1080,450 Q1110,420 1140,450 Q1120,440 1080,450 Z"/>
          <!-- Second flock -->
          <path d="M1350,600 Q1380,570 1410,600 Z"/>
          <path d="M1420,560 Q1450,530 1480,560 Z"/>
          <path d="M1490,520 Q1520,490 1550,520 Z"/>
        </g>
      </svg>
    `
  },
  {
    category: 'wildlife',
    filename: 'nilgiri-tahr-crest.webp',
    width: 2000,
    height: 2500,
    aspect: '4:5',
    svg: `
      <svg width="2000" height="2500" viewBox="0 0 2000 2500" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="crestSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#14213d"/>
            <stop offset="55%" stop-color="#2a3f68"/>
            <stop offset="85%" stop-color="#e5a93b"/>
            <stop offset="100%" stop-color="#fff1d0"/>
          </linearGradient>
        </defs>
        <rect width="2000" height="2500" fill="url(#crestSky)"/>
        <!-- Rocky cliff outcrop silhouette -->
        <polygon points="0,1500 700,1200 1200,1400 1800,1100 2000,1250 2000,2500 0,2500" fill="#131418"/>
        <!-- Nilgiri Tahr mountain goat perched on ridge -->
        <g transform="translate(1000, 850)" fill="#090a0d">
          <!-- Torso -->
          <ellipse cx="200" cy="280" rx="160" ry="100"/>
          <!-- Legs -->
          <rect x="80" y="320" width="22" height="220" rx="10"/>
          <rect x="130" y="320" width="20" height="210" rx="10"/>
          <rect x="260" y="320" width="22" height="230" rx="10"/>
          <rect x="310" y="320" width="20" height="220" rx="10"/>
          <!-- Neck & Head -->
          <path d="M80,260 L40,160 L10,140 L20,110 L60,110 L100,200 Z"/>
          <!-- Curved Horns -->
          <path d="M50,110 C40,40 100,20 120,60 C90,60 70,80 60,110 Z" fill="#090a0d"/>
          <path d="M40,110 C20,50 70,30 90,70 C70,70 50,90 45,110 Z" fill="#1c1f26"/>
        </g>
        <!-- Mountain clouds drift -->
        <ellipse cx="600" cy="1800" rx="800" ry="120" fill="#ffffff" opacity="0.18"/>
        <ellipse cx="1500" cy="1950" rx="900" ry="140" fill="#ffffff" opacity="0.14"/>
      </svg>
    `
  }
];

async function seed() {
  console.log('🌱 Seeding sample high-resolution photos for Rajaguru portfolio...');
  for (const img of DEMO_IMAGES) {
    const dir = path.join(photosDir, img.category);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const targetFile = path.join(dir, img.filename);

    const buffer = Buffer.from(img.svg.trim());
    await sharp(buffer)
      .webp({ quality: 92, effort: 4 })
      .toFile(targetFile);

    console.log(`✅ Generated: ${img.category}/${img.filename} (${img.width}x${img.height})`);
  }
  console.log('🎉 All demo photos generated successfully!');
}

seed().catch((err) => {
  console.error('Failed to seed demo photos:', err);
  process.exit(1);
});
