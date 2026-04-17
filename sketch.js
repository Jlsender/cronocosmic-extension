// *** 20.471. Desenvolupament d'aplicacions interactives - Universitat Oberta de Catalunya - Curs 2025-26/2 ***
// ***                                      R3. Extensió de navegador                                        ***
// ***                                         José López Sender                                             ***
// ***                                             sketch.js                                                 ***

// *************************************************************************************************************
//                                       DESCRIPCIÓ DEL PROGRAMA
// *************************************************************************************************************

// Extensió Firefox basada en el CRONOCÒSMIC del R1. Adapta l'animació còsmica: cometes i estrella central,
// a un canvas de 300×200 px.
//
// NOVETAT RESPECTE AL R1 — Cicle de vida estel·lar:
//   L'estrella central ja no creix linealment al llarg del dia sinó que travessa tres fases evolutives
//   amb transicions suaus d'1 hora en cada canvi de fase:
//   - 00:00 – 12:00 --> ENANA GROGA
//   - 12:00 – 20:00 --> GEGANT TARONJA
//   - 20:00 – 24:00 --> ENANA BLANCA
//
// CRONOMETRE integrat amb dos funcions:
//   - Compte amunt --> mesura quant temps porta l'usuari a la sessió
//   - Compte enrere --> compta cap a zero des d'una durada configurada amb el slider
// L'estat es guarda amb storeItem/getItem per mantenir-lo entre obertures del popup.



// *************************************************************************************************************
//                                       CONSTANTS PEL DISSENY
// *************************************************************************************************************

// *** Variables pels colors ***

const COLORS = {
  fonsProfund: "#000000",           // Negre
  cometaMinutsCap: "#6FE8FF",       // Cian
  cometaMinutsCua: "#003E6B",       // Blau fosc
  cometaHoresCap: "#FF5A6E",        // Coral
  cometaHoresCua: "#2A000C"         // Granate molt fosc
};

// *** Constants generals ***

const TRANSP_CUA = 0.60;              // Transparència de les cues dels cometes
const OFFSET_Y = -0.02;               // Desplaçament del centre cap amunt per no interferir amb el text inferior

// *** Dimensions del canvas ***

const W = 300;
const H = 200;



// *************************************************************************************************************
//                              CONSTANTS PEL CICLE DE VIDA ESTEL·LAR
// *************************************************************************************************************

// *** Hores pel canvi de fase entre les diferents estrelles ***

const H_SOLAR_FI = 12;                    // Fi de la fase enana groga
const H_GEGANT_FI = 20;                   // Fi de la fase gegant taronja
const T_TRANSICIO = 1;                    // Durada de cada transició en hores

// *** Colors de cada fase ***

const COL_SOLAR = [255, 220, 100];        // Color per l'estrella groga
const COL_GEGANT = [255, 130, 50];        // Color per la gegant taronja
const COL_NANA = [210, 235, 255];         // Color per la enana blanca

// *** Radis per les diferents fases de la vida de l'estrella ***

const RADI_SOLAR_MIN = 0.040;             // Inici del dia
const RADI_SOLAR_MAX = 0.070;             // Final de la fase solar
const RADI_GEGANT_MIN = 0.070;            // Inici de la l'estrella gegant
const RADI_GEGANT_MAX = 0.120;            // Mida màxima de l'estrella gegant
const RADI_NANA_MAX = 0.060;              // Inici de la nana 
const RADI_NANA_MIN = 0.030;              // Final del dia



// *************************************************************************************************************
//                                       VARIABLES GLOBALS
// *************************************************************************************************************

// *** Arrays pels elements visuals ***

let estrellesFons = [];             // Array per emmagatzemar les dades de les estrelles del fons


// *** Estat del cronòmetre ***

let cronMode = "amunt";             // Variable per controlar l'estat del cronòmetre: "amunt" = compte endavant i "avall" = compte enrrera
let cronCorrent = false;            // Variable que ens indica si el cronòmetre esta en marxa o apagat
let cronTranscorregut = 0;          // Segons acumulats des de l'inici o des de la darrera actualització
let cronDuracio = 30 * 60;          // Durada del compte enrrera --> Per defecte he ficat 30 minuts
let cronStartMs = null;             // Temps en mil·lisegons des de l'ninici del periodeo actual

// *** Elements del DOM ***

// Variables per emmagatzemar les referències als elements HTML del popup

let elDisplay,          // Indicador del temps 
    elStartStop,        // Botó inciar o pausar el cronòmetre
    elBtnMode,          // Botó de canvi de mode amunt o avall
    elSliderRow,        // Contenidor del Slider que s'amaga en mode cap amunt
    elSlider,           // Slider de durada del compte enrere 
    elSliderVal,        // Text que ens mostra el valor actual del Slider
    elFaseLabel;        // Text que ens mostra la fase estel·lar en que ens trobem



// *************************************************************************************************************
//                    SETUP — CONFIGURACIÓ INICIAL DEL PROGRAMA (s'executa una sola vegada)
// *************************************************************************************************************

function setup() {
  
  const cnv = createCanvas(W, H);           // Creem el canvas amb les dimensions del popup
  cnv.parent("canvas-container");           // Insertem el canvas dins del "div #canvas-container del popup.html"
  textFont("Orbitron");                     // Carregem la font pels textos de l'aplicació
  frameRate(60);                            // Fixem la taxa de refresc a 60 frames per segon


// *** Agafem els elements del DOM ***

// Obtenim les referències als elements HTML del popup pel seu ID i les guardem a les variables globals per poder accedir-hi des de qualsevol funció

  elDisplay = document.getElementById("timeDisplay");           // Indicador del temps --> MM:SS 
  elStartStop = document.getElementById("btnStartStop");        // Botó --> Start / Stop
  elBtnMode = document.getElementById("btnMode");               // Botó de mode --> Amunt o avall
  elSliderRow = document.getElementById("sliderRow");           // COntenidor pel Slider
  elSlider = document.getElementById("durationSlider");         // Slider de la durada
  elSliderVal = document.getElementById("sliderValue");         // Valor del Slider
  elFaseLabel = document.getElementById("faseLabel");           // Text que ens mostra la fase estel·lar en que ens trobem


  // *** Recuperem les dades guardades de la sessió anterior emmagatzemades al localStorage ***

  // D'aquesta forma ens garantim que les dades continuin en tornar a obrir l'aplicació
 
  _carregarEstat();


  // *** Generem el fons amb les estrelles ***

  generarEstrellesFons();                             // Generem les estrelles de fons amb mides i posicions aleatòres 


  // *** Assignem els esdeveniments al DOM ***

  elStartStop.addEventListener("click", _toggleCronometre);                               // Si cliquem al botó Start i Pausa --> Iniciem o pausem el cronòmetre
  elBtnMode.addEventListener("click", _canviarMode);                                      // Si cliquem al botó de mode --> alternem entre comptador amunt o avall                       
  document.getElementById("btnReset").addEventListener("click", _resetCronometre);        // Si cliquem al botó de reset --> reiniciem el comptador del temps

  elSlider.addEventListener("input", () => {                                              // Canvi del slider --> aquest s'executa mentres l'usuair l'arrossega
    const mins = parseInt(elSlider.value);                                                // Llegim el valor del slider en minuts
    cronDuracio = mins * 60;                                                              // Actualitzem els minuts a segons pels calculs                                                        
    elSliderVal.textContent = mins + " min";                                              // Actualitzem el text que mostra el valor del slider
    if (!cronCorrent) { _actualitzarDisplay(0); }                                         // Si el cronometre es troba aturat actualitzem el cronometre a la nova durada
    storeItem("cronDuracio", cronDuracio);                                                // Guardem la nova durada al localStorage per poder recuperar-la a la propera sessió
  });


  // *** Actualitzem la UI per a que mostri l'estat que s'ha recuperat ***

  // Quan es carrega l'estat del localStorage es sincronitzen els diferents elements del popup

  _actualitzarUI();
}



// *************************************************************************************************************
//                                  DRAW - BUCLE PRINCIPAL DEL PROGRAMA
// *************************************************************************************************************

function draw() {                                                   // Funció principal del programa --> Dibuixa la pantalla 60 vegades per segon

  const s = second(), m = minute(), h = hour();                     // Obtenim l'hora actual del sistema
  const horaDecimal = h + m / 60 + s / 3600;                        // Convertim l'hora a decimal 
  const estat = obtenirEstatEstrellaSuau(horaDecimal);              // Obtenim l'estat de l'estrella per l'hora actual
   
 
  // *** Fons *** 

  dibuixarFons();                                     // Dibuixem el fons amb les estrelles


   // *** Posicionament del centre del rellotge ***

  const cx = W * 0.5;                                 // Centre horitzontal del canvas
  const cy = H * 0.5 + H * OFFSET_Y;                  // Centre vertical desplaçat del canvas
  const base = min(W, H);                             // Fem que els elements es mostrin proporcioanls a la pantalla --> Tots els radis dels elements es calculen en referència a aquest valor


  // *** Radis de les òrbites dels cometes ***

  const rH = base * 0.30;                             // Radi de l'òrbita del cometa de les hores --> Cometa color vermell                         
  const rM = base * 0.36;                             // Radi de l'òrbita del cometa dels minuts --> Cometa de color cian

  dibuixarCometaMinuts(cx, cy, rM, m);                                    // Cometa blau, minuts --> cx posició X --> cy posició Y --> rM radi òrbita --> m minuts actuals
  dibuixarCometaHores(cx, cy, rH, h, m, s);                               // Cometa vermell, hores
  dibuixarAuraSegons(cx, cy, base, rH, s, estat.radiNormalitzat);         // Aura semitransparent dels segons
  dibuixarNucliEstrella(cx, cy, base, estat);                             // Estrella central    


  // *** Actualitzar el text de la fase de l'estrella al DOM ***

  _actualitzarFaseLabel(estat);                       // Actualitzem el text que es mostra de la fase que es troba l'estrella


  // *** Actualitzar el cronometre ***

  _tickCronometre();                                  // Actualitzem el cronometre amb el tremps transcorregut en aquest frame
}



/*******************             FONS ESTEL·LAR           **************************/

function dibuixarFons() {             // Carregem el fons seguint l'ordre de visualització de les capes

  background(COLORS.fonsProfund);     // Netegem el fons aplicant el color de l'espai
  dibuixarEstrellesFons();            // Dibuixem les estrelles
}



/***************   FUNCIÓ PER GENERAR LES ESTRELLES DEL FONS   **********************/

function generarEstrellesFons() {

  randomSeed(50);             // Fixem la posició de les estrelles --> Utilitzem 50 per ficar algun numero, l'ulitzem per ficar sempre la mateixa llavor
  estrellesFons = [];         // Buidem l'array de les estrelles avans de tornar-lo a omplir

  const paleta = [            // Paleta de colors per les estrelles amb sis tonalitats diferents

    [235,245,255],[210,235,255],[255,245,230],
    [255,225,190],[240,225,255],[200,255,230]
  ];


  const grups = [             // Definim els tres grups de representació d'estrelles diferents 

    { n: 220, tipus: "punt",midaR: [0.45, 1.65], opR: [14, 120] },   
    { n: 30, tipus: "mitjana",midaR: [1.6,  3.2],  opR: [55, 160] },   
    { n: 8, tipus: "glow",midaR: [2.2,  4.8],  opR: [80, 190] }    
  ];


  // *** Bucle per generar les estrelles dels diferents grups ***

  for (const g of grups) {                                       // Recorrem cada grup d'estrelles

    for (let i = 0; i < g.n; i++) {                              // Generem n estrelles per cada grup diferent
      const c = paleta[int(random(paleta.length))];              // Apliquem un color aleatori de la paleta de colors

      estrellesFons.push({                                       // Afegim l'estrella a l'array 
        tipus: g.tipus, x: random(W), y: random(H),              // Amb el tipus d'estrella, posició X i y aleatòria
        mida: random(...g.midaR), opacitat: random(...g.opR),    // mida i opacitat aleatòria aplicant un spread
        r: c[0], g: c[1], b: c[2]                                // i amb els components RGB del color triat
      });
    }
  }
  randomSeed(millis());                                          // Restaurem l'aleatorietat per continuar amb el programa
}


/// *** Funció per dibuixar les estrelles del fons ***

function dibuixarEstrellesFons() {

  noStroke();                             // Sense contorn   

  for (const e of estrellesFons) {        // Recorrem totes les estrelles de l'array

    if (e.tipus === "punt") {                                         // Estrelles petites representades amb un únic punt simple
      fill(e.r, e.g, e.b, e.opacitat); circle(e.x, e.y, e.mida);

    } else if (e.tipus === "mitjana") {                               // Estrelles mitjanes representades amb un punt i dos aures
      fill(e.r, e.g, e.b, 6); circle(e.x, e.y, e.mida * 7.0);         // Aura exterior difuminada
      fill(e.r, e.g, e.b, 10); circle(e.x, e.y, e.mida * 4.2);        // Aura interior més compacta
      fill(e.r, e.g, e.b, e.opacitat); circle(e.x, e.y, e.mida);      // Nucli central

    } else {                                                          // Estrelles grans representades amb una aura més gran
      fill(e.r, e.g, e.b, 4); circle(e.x, e.y, e.mida * 10.0);        // Aura exterior molt difuminada
      fill(e.r, e.g, e.b, e.opacitat); circle(e.x, e.y, e.mida);      // Nucli central
      fill(e.r, e.g, e.b, 7); circle(e.x, e.y, e.mida * 6.5);         // Aura intermitja
      fill(e.r, e.g, e.b, 12); circle(e.x, e.y, e.mida * 3.8);        // Aura interior més compacta
    }
  }
}



/***************   FUNCIÓ PER DIBUIXAR ELS COMETES   **********************/

// *** Cometa Minuts ***

function dibuixarCometaMinuts(cx, cy, radi, m) {
  const angle = map(m, 0, 60, -HALF_PI, TWO_PI - HALF_PI);        // Convertim els minuts a un angle al voltant d'un cercle
  const cCap = color(COLORS.cometaMinutsCap);                     // Color del cap del cometa   
  const cCua = color(COLORS.cometaMinutsCua);                     // Color de l'extrem del cometa

  noStroke();                                                     // Sense vora
  for (let i = 0; i < 500; i++) {                                 // Dibuixem 500 cercles per formar la cua del cometa
    const t = i / 499;                                            // Progrés de la cua
    const op = 100 * pow(1 - t, 1) * TRANSP_CUA;                  // Opacitat decreixent --> 100 es la opacitat màxima del cap del cometa i 1 controla la transparencia de la cua
    const cc = lerpColor(cCap, cCua, t);                          // Interpolem entre el color del cap i de la cua
    const x = cx + cos(angle - t * PI) * radi;                    // Coordenada X de l'arc de la orbita
    const y = cy + sin(angle - t * PI) * radi;                    // Coordenda Y de l'arc de la orbita

    fill(red(cc), green(cc), blue(cc), op);                       // Cercle principal --> Va de 18 al cap fins a 2 a la cua
    circle(x, y, lerp(10, 1.5, t));

    fill(red(cc), green(cc), blue(cc), op * 0.40);                // Cercle principal --> Va de 18 al cap fins a 2 a la cua
    circle(x, y, lerp(10 * 1.2, 1.5 * 1.3, t));
  }
}


// *** Cometa Hores ***

// Mateixos comentaris que els anteriors

function dibuixarCometaHores(cx, cy, radi, h, m, s) {
  const angle = map((h % 12) + m / 60 + s / 3600, 0, 12, -HALF_PI, TWO_PI - HALF_PI);
  const cCap = color(COLORS.cometaHoresCap);
  const cCua = color(COLORS.cometaHoresCua);

  noStroke();
  for (let i = 0; i < 600; i++) {
    const t = i / 599;
    const op = 50 * pow(1 - t, 1) * TRANSP_CUA;
    const cc = lerpColor(cCap, cCua, t);
    const x = cx + cos(angle - t * PI) * radi;
    const y = cy + sin(angle - t * PI) * radi;

    fill(red(cc), green(cc), blue(cc), op);
    circle(x, y, lerp(16, 2.0, t));

    fill(red(cc), green(cc), blue(cc), op * 0.34);
    circle(x, y, lerp(16 * 1.2, 2.0 * 1.3, t));
  }
}



/***************   FUNCIÓ PER DIBUIXAR L'AURA DELS SEGONS   **********************/

function dibuixarAuraSegons(cx, cy, base, rH, s, radiNorm) {                        // Funció que dibuixa l'aura dels segons

  const resp = sin(frameCount * 0.09) * 0.5 + 0.5;                                  // Polsació de l'aura que va de 0 a 1 --> D'aquesta forma aplico un efecte de respiració
  const inici = base * radiNorm + base * 0.012;                                     // Radi inicial de l'aura que va just a sobre de l'estrella
  const rPuls = lerp(inici, rH - base * 0.06, s / 60) * (1 + resp * 0.06);          // Espandim l'aura durant un minut de temps aplicant a cada polsació un increment de mida del 6%

  const estat = obtenirEstatEstrellaSuau(hour() + minute() / 60 + s / 3600);        // Obtenim el color de la fase de l'estrella 
  noStroke();
  fill(estat.colorRGB[0], estat.colorRGB[1], estat.colorRGB[2], 18 + resp * 14);    // Apliquem el color de la fase actual amb una opacitat entre 18 i 14
  circle(cx, cy, rPuls * 2);                                                        // Dibuixem l'aura centrada a l'estrella
}



// *************************************************************************************************************
//                                           CICLE DE VIDA DE L'ESTRELLA
// *************************************************************************************************************

// Funció per suavitzar les transicions 

function suavitzar(t) {
  return t * t * (3 - 2 * t);               // Fórmula smoothstep --> produeix una corba en S suau entre 0 i 1
}


// Limitem un valor entre 0 i 1 per eviar que el rang surti del rang entre 0 i 1

function limitar01(v) {
  return Math.max(0, Math.min(1, v));       // Si v < 0 retorna 0 -- Si v > 1 retorna 1 -- Si no retorna v tal qual
}


// Fase ENANA GROGA (de 00:00h a 12:00h)

function estatSolar(h) {

  const t = suavitzar(limitar01(h / H_SOLAR_FI));                   // Progrés dins el rang de les hores 00:00 a 12:00

  return {
    id: "solar",                                                    // Identificador de la fase
    nom: "ENANA GROGA",                                             // Text que es mostra al popup
    color: color(COL_SOLAR[0], COL_SOLAR[1], COL_SOLAR[2]),         // Color p5.js per als càlculs de degradat de l'estrella
    colorRGB: COL_SOLAR,                                            // Color en RGB per l'aura dels segons                      
    radi: lerp(RADI_SOLAR_MIN, RADI_SOLAR_MAX, t)                   // Radi entre el mínim i el màxim de la fase
  };
}


// Fase GEGANT TARONJA (de 12:00h a 20:00h)

function estatGegant(h) {

  const t = suavitzar(limitar01((h - H_SOLAR_FI) / (H_GEGANT_FI - H_SOLAR_FI)));

  return {
    id: "gegant",
    nom: "GEGANT TARONJA",
    color: color(COL_GEGANT[0], COL_GEGANT[1], COL_GEGANT[2]),
    colorRGB: COL_GEGANT,
    radi: lerp(RADI_GEGANT_MIN, RADI_GEGANT_MAX, t)
  };
}


// Fase ENANA BLANCA (de 20:00h a 24:00h)

function estatNana(h) {
  const t = suavitzar(limitar01((h - H_GEGANT_FI) / (24 - H_GEGANT_FI)));
  return {
    id: "nana",
    nom: "ENANA BLANCA",
    color: color(COL_NANA[0], COL_NANA[1], COL_NANA[2]),
    colorRGB: COL_NANA,
    radi: lerp(RADI_NANA_MAX, RADI_NANA_MIN, t)
  };
}


// Barreja visual entre els dos estats --> Serveix per evitar transicions brusques entre els canvis de fases

function barrejarEstats(a, b, t) {

  return {

    id: t < 0.5 ? a.id : b.id,                                // Fins a la meitat de la transició mostrem l'id de "a", després el de "b"
    nom: t < 0.5 ? a.nom : b.nom,                             // Fins a la meitat de la transició mostrem el nom de la fase "a", després el de "b"
    color: lerpColor(a.color, b.color, t),                    // Interpolem el color p5.js entre els dos estats per al degradat de l'estrella
    
    colorRGB: [
      Math.round(lerp(a.colorRGB[0], b.colorRGB[0], t)),      // Interpolem el component R del color RGB
      Math.round(lerp(a.colorRGB[1], b.colorRGB[1], t)),      // Interpolem el component G del color RGB
      Math.round(lerp(a.colorRGB[2], b.colorRGB[2], t))       // Interpolem el component B del color RGB
    ],
    
    radi: lerp(a.radi, b.radi, t)                             // Interpolem el radi entre els dos estats
  };
}


// Funció que determina el color i la mida de l'estrella

function obtenirEstatEstrellaSuau(hora) {

  // Calculem l'estat segons la fase en que es troba l'hora actual 

  let base;
  if (hora < H_SOLAR_FI) 
    {base = estatSolar(hora);}          // 00:00h a 12:00h --> Enana groga

  else if (hora < H_GEGANT_FI) 
    {base = estatGegant(hora);}         // 12:00h a 20:00h --> Gegant taronja      
  
  else 
    {base = estatNana(hora);}           // 20:00h a 24:00h --> Enana blanca


  // Transició d'Enana Groga a Gegant Taronja --> De 11:00h a 12:00h

  if (hora >= H_SOLAR_FI - T_TRANSICIO && hora < H_SOLAR_FI) {

    const t = suavitzar(limitar01((hora - (H_SOLAR_FI - T_TRANSICIO)) / T_TRANSICIO));      // Calculem quan ha avançat la transició --> 0 acaba de començar i 1 ja ha acabat
    return barrejarEstats(estatSolar(hora), estatGegant(H_SOLAR_FI), t);                    // Retornem l'estat barrejat entre les dues fases
  }

  // Transició de Gegant Taronja a Enana Blanca --> De 19:00h a 20:00h
 
  if (hora >= H_GEGANT_FI - T_TRANSICIO && hora < H_GEGANT_FI) {

    const t = suavitzar(limitar01((hora - (H_GEGANT_FI - T_TRANSICIO)) / T_TRANSICIO));     // Calculem quan ha avançat la transició --> 0 acaba de començar i 1 ja ha acabat
    return barrejarEstats(estatGegant(hora), estatNana(H_GEGANT_FI), t);                    // Retornem l'estat barrejat entre les dues fases
  }

  return base;
}



/***************   FUNCIÓ PER DIBUIXAR L'ESTRELLA CENTRAL   **********************/

function dibuixarNucliEstrella(cx, cy, base, estat) {

  const r = base * estat.radi;                                // Radi de l'estrella calculat a partir del radi de la fase actual
  const cBase = estat.color;                                  // Color base de l'estrella segons la fase en que es troba                         
  const cNucli = lerpColor(cBase, color(255), 0.35);          // Color del nucli central amb mescla per donar-li mes lluminositat al centre        
  const cVora = lerpColor(cBase, color(0), 0.80);             // COlor de la vora exterior amb negre per donar-li profunditat      

  noStroke();

  for (let i = 100; i >= 1; i--) {                                      // Dibuixem 100 cercles concèntrics de de l'exterior fins al centre
    const cc = lerpColor(cVora, cNucli, pow(1 - i / 100, 0.80));        // Interpolem el color de la vora cap al nucli 
    fill(red(cc), green(cc), blue(cc));                                 // Apliquem el color senser opacitat
    circle(cx, cy, r * (i / 100) * 2);                                  // Fem que cada cercle sigui mes petit que l'anterior per donar un efecte de degradat radial
  }
}



// *************************************************************************************************************
//                                            CRONÒMETRE
// *************************************************************************************************************

function _tickCronometre() {                                              // Funció que s'executa cada segon per actualitzar el dispaly

  if (!cronCorrent) return;                                               // Si cronometre està aturat                             

  const segmentsActual = (millis() - cronStartMs) / 1000;                 // Calculem els segons transcorreguts de de l'inci del segment actual
  const totalTranscorregut = cronTranscorregut + segmentsActual;          // Sumem els segons acumulats als segments anteriors

  if (cronMode === "amunt") {                                   
    _actualitzarDisplay(totalTranscorregut);                              // Mode de compte endavant --> Mostrem el temps total transcorregut

  } else {    
    const restant = cronDuracio - totalTranscorregut;                     // Mode de compte enrrera --> Calculem el temps que ens queda

    if (restant <= 0) {                                 // Si el temps restant ha arribat a 0 del compte enrrera vol dir que ha finalitzat                     
      cronTranscorregut = cronDuracio;                  // Fixem el temps acumulat a la durada màxima
      cronCorrent = false;                              // Aturem el cronometre
      cronStartMs = null;                               // Resetejem la marca del temps
      _guardarEstat();                                  // Guardem l'estat al localStorage
      _actualitzarDisplay(0);                           // Mostrem 00:00 al display
      _marcarFinalitzat();                              // Apliquem l'estil visual de finalitzat al dispaly
      return;
    }
    _actualitzarDisplay(restant);                       // Si encara ens queda temps mostrem el temps restant al display
  }
}


// Actualitzar el display

function _actualitzarDisplay(segons) {                            // Funció que reb els segons totals i actualitza el text de MM:SS al popup
  const s = Math.floor(segons);                                   // Convertim els segons en un nombre enter per eliminar els decimals        
  const mm = String(Math.floor(s / 60)).padStart(2, "0");         // Calculem els minuts restants i els transformem amb dos digits
  const ss = String(s % 60).padStart(2, "0");                     // Calculem els segons restants i els transformem amb dos digits
  elDisplay.textContent = mm + ":" + ss;                          // Actualitzem el text del display amb MM:SS
}


// Actualitzar el text i el color al DOM

let _ultimaFaseId = null;                                         // Guardem el id de la ultima fase mostrada per detectar els canvis

function _actualitzarFaseLabel(estat) {  

  if (estat.id === _ultimaFaseId) return;                         // Si la fase no ha canviat no modifiquem el DOM        
  _ultimaFaseId = estat.id;                                       // Actualitzem el id de la fase actual
  elFaseLabel.textContent = estat.nom;                            // Actualitzem el text de la fase de l'estrella
  elFaseLabel.className = "fase-label fase-" + estat.id;          // Actualitzem la classe al CSS per canviar de color el text
}


// Inicia o pausa el cronometre

function _toggleCronometre() {

  if (cronCorrent) {                                                              // Si el cronometre esta funcionant el pausem
    const segmentsActual = (millis() - cronStartMs) / 1000;                       // Calculem els segons transcorreguts en aquest segment de temps
    cronTranscorregut += segmentsActual;                                          // Acumulem els segons totals transcorreguts
    cronStartMs = null;                                                           // Resetegem la marca del temps
    cronCorrent = false;                                                          // Aturem el cronometre
    elDisplay.classList.remove("running");                                        // Triem l'estil visual "en marxa" al display
    elStartStop.textContent = "▶ INICIA";                                        // Canviem el text del botó a "Inicia"
    elStartStop.classList.remove("active");                                       // Treiem l'estil visual del botó actiu

  } else {                                                                        // Si el cronometre esta aturat l'iniciem
    if (cronMode === "avall" && cronTranscorregut >= cronDuracio) return;         // Si el compte enrrera ja ha finalitzat no fem res
    cronCorrent = true;                                                           // Posem el cronometre en funcionament
    cronStartMs = millis();                                                       // Guardem la marca del temps actual com a inici del nou segment
    elDisplay.classList.add("running");                                           // Afegim l'estil visual de "en marxa" al display
    elDisplay.classList.remove("finished");                                       // Treiem l'estil visual de "finalitzat"
    elStartStop.textContent = "⏸ PAUSA";                                         // Canviem el text del botó a "Inicia"
    elStartStop.classList.add("active");                                          // Afegim l'estil visual del botó actiu
  }
  _guardarEstat();
}


// Reiniciem el cronometre a 0 sense canviar el mode ni la durada

function _resetCronometre() {

  cronCorrent = false;                                                  // Aturem el cornometre
  cronTranscorregut = 0;                                                // Reiniciem el temps acumulat a 0
  cronStartMs = null;                                                   // Resetejem la marca de temps
  elDisplay.classList.remove("running", "finished");                    // Treiem els estils visuals del display
  elStartStop.textContent = "▶ INICIA";                                // Reiniciem el text del boto
  elStartStop.classList.remove("active");                               // Treiem l'estil visual actiu del botó
  _actualitzarDisplay(cronMode === "avall" ? cronDuracio : 0);          // Mode avall --> Mostrem la durada complerta ---- Mode amunt --> Mostrem 00:00 
  _guardarEstat();                                                      // Guardem l'estat al localStorage
}


// Alternem entre els modes compte amunt i compte enrrera i reniciem el cronometre

function _canviarMode() {

  cronMode = (cronMode === "amunt") ? "avall" : "amunt";       // Si estem en mode amunt canviem a avall i viceversa
  _resetCronometre();                                          // Reiniciem el cronometre al canviar de mode                              
  _actualitzarUI();                                            // Actualitzem la interficie per mostrar el nou mode
  _guardarEstat();                                             // Guardem el nou mode al localStorage
}


// Aplliquem l'estil visual de finalitzat quan el compte ha arribat a 0

function _marcarFinalitzat() {

  elDisplay.classList.remove("running");            // Treiem l'estil visual "en marxa"
  elDisplay.classList.add("finished");              // Afegin l'estil visual "finalitzat"
  elStartStop.textContent = "▶ INICIA";             // Reiniciem el text del botó
  elStartStop.classList.remove("active");           // Treiem l'estil visual d'actiu al botó
}


// Sincronitzem els elements visuals del cronometre al popup

function _actualitzarUI() {                     
  if (cronMode === "amunt") {                           // Mode compte amunt
    elBtnMode.textContent = "▲ AMUNT";                  // Actualitzem el text del botó
    elBtnMode.classList.remove("mode-down");            // Canviem el botó a blau
    elSliderRow.classList.add("hidden");                // Amaguem el Slider
    _actualitzarDisplay(cronTranscorregut);             // Mostrem el temps transcorregut al display
    
  } else {                                                                                      // Mode compte enrrera
    elBtnMode.textContent = "▼ AVALL";                                                          // Actualitzem el text del botó
    elBtnMode.classList.add("mode-down");                                                       // Canvime el botó a vermell
    elSliderRow.classList.remove("hidden");                                                     // Mostrem el Slider per poder configurar la durada
    _actualitzarDisplay(cronCorrent ? (cronDuracio - cronTranscorregut) : cronDuracio);         // Si esta funcionant mostrem el temps restant --- Si esta aturat mostrem la durada complerta
  }

  const mins = Math.round(cronDuracio / 60);              // Convertim la durada de segons a minuts per sincronitzar el Slider
  elSlider.value = mins;                                  // Actualitzem la posició del Slider amb la durada en minuts
  elSliderVal.textContent = mins + " min";                // Actualitzem el text que mostra el valor del Slider

  if (cronCorrent) {                                      // Si el cronometre està en marxa
    elStartStop.textContent = "⏸ PAUSA";                  // Mostrem el botó de pausa
    elStartStop.classList.add("active");                  // Afegim l'estil visual d'actiu al botó
    elDisplay.classList.add("running");                   // Afegim l'estil visual en marxa al display

  } else {                                                // Si el cronometre està aturat
    elStartStop.textContent = "▶ INICIA";                 // Mostrem el botó iniciar
    elStartStop.classList.remove("active");               // Treiem l'estil visual d'actiu del botó
    elDisplay.classList.remove("running");                // Treiem l'estil visual de en marxa al display
  }
}



// *************************************************************************************************************
//                                            GUARDAR ESTAT
// *************************************************************************************************************   


// Guardem l'estat de totes les variables al localStorage

function _guardarEstat() {   

  storeItem("cronMode", cronMode);                          // Guardem el mode actiu (amunt o avall)
  storeItem("cronTranscorregut", cronTranscorregut);        // Guardem el temps acumulat
  storeItem("cronDuracio", cronDuracio);                    // Guardem la durada configurada del compte enrrerea
  storeItem("cronCorrent", cronCorrent);                    // Guardem si el cronometre estava funcionant
  storeItem("cronCloseMs", Date.now());                     // Guardem el temps en el moment de tancar el popup
}


// Recuperem l'estat de totes les variables en obrir el popup

function _carregarEstat() {                                 

  const mode = getItem("cronMode");                         // Recuperem el mode del cronometre (amunt o avall)
  const elapsed = getItem("cronTranscorregut");             // Recuperem el temps acumulat
  const dur = getItem("cronDuracio");                       // Recuperem la durada configurada del compte enrrera 
  const wasRun = getItem("cronCorrent");                    // Recuperem si el cronometre estava funcionant quan es va tancar el popup
  const closeMs = getItem("cronCloseMs");                   // Recuperem el temps en el moment de tancar el popup

  
  // Apliquem els valors guardats o els valors per defecte si no existeixen al localStorage

  cronMode = mode !== null ? mode : "amunt";                                  // Per defecte mode amunt
  cronTranscorregut = elapsed !== null ? parseFloat(elapsed) : 0;             // Per defecte 0 segons
  cronDuracio = dur !== null ? parseFloat(dur) : 30 * 60;                     // Per defecte 30 minuts


  // Si el cronometre estava en marxa quan es va tancar el popup, calculem els segons que han passat i els afegim als segons acumulats

  if (wasRun === true && closeMs !== null) {                                   
    const segmentsOffline = (Date.now() - parseFloat(closeMs)) / 1000;        // Calculem els segons transcorreguts mentres el popup estava tancat
    cronTranscorregut += segmentsOffline;                                     // Afegim el temps offline al temps acumulat

    if (cronMode === "avall" && cronTranscorregut >= cronDuracio) {           // Si en mode avall el temps offline transcorregut ha superat la durada configurada 
      cronTranscorregut = cronDuracio;                                        // Fixem el temps acumulat a la durada maxima per evitar valors negatius
      cronCorrent = false;                                                    // Aturem el cronometre

    } else {
      cronCorrent = true;                 // Si el cronometre estava en marxa el reactivem 
      cronStartMs = millis();             // Inicime un nou segment des del moment actual
    }

  } else {
    cronCorrent = false;                  // Si el cronometre estava aturat el deixem aturat
    cronStartMs = null;                   // No tenim cap segment actiu
  }
}
