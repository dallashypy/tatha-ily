const btnSim = document.getElementById('btnSim');
const btnNao = document.getElementById('btnNao');
const resposta = document.getElementById('resposta');
const coracoes = document.getElementById('coracoes');
const bgCanvas = document.getElementById('bgCanvas');
const bgCtx = bgCanvas.getContext('2d');
const abertura = document.getElementById('abertura');
const pedido = document.getElementById('pedido');
const introHeart = document.getElementById('introHeart');
const ictx = introHeart.getContext('2d');
const wordHeart = document.getElementById('wordHeart');
const wctx = wordHeart.getContext('2d');

const DPR = Math.min(window.devicePixelRatio || 1, 2);
let bgW = window.innerWidth;
let bgH = window.innerHeight;

function resizeBg() {
  bgW = window.innerWidth;
  bgH = window.innerHeight;
  bgCanvas.width = bgW * DPR;
  bgCanvas.height = bgH * DPR;
  bgCanvas.style.width = bgW + 'px';
  bgCanvas.style.height = bgH + 'px';
  bgCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
}

resizeBg();
window.addEventListener('resize', resizeBg);
window.addEventListener('orientationchange', () => setTimeout(resizeBg, 200));

const W = 800;
const H = 740;
const CX = W / 2;
const CY = H / 2 - 10;
const ESCALA = 20.5;

function configurarHeart(cv, ctx2d) {
  cv.width = W * DPR;
  cv.height = H * DPR;
  ctx2d.setTransform(DPR, 0, 0, DPR, 0, 0);
}

configurarHeart(introHeart, ictx);
configurarHeart(wordHeart, wctx);

const maskCanvas = document.createElement('canvas');
maskCanvas.width = W;
maskCanvas.height = H;
const maskCtx = maskCanvas.getContext('2d');

function pontoCurva(t) {
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return {
    x: CX + x * ESCALA,
    y: CY - y * ESCALA
  };
}

function desenharMascaraCoracao() {
  maskCtx.clearRect(0, 0, W, H);
  maskCtx.fillStyle = '#000';
  maskCtx.beginPath();
  const passos = 720;
  for (let i = 0; i <= passos; i++) {
    const t = (i / passos) * Math.PI * 2;
    const p = pontoCurva(t);
    if (i === 0) maskCtx.moveTo(p.x, p.y);
    else maskCtx.lineTo(p.x, p.y);
  }
  maskCtx.closePath();
  maskCtx.fill();
}

desenharMascaraCoracao();

const maskData = maskCtx.getImageData(0, 0, W, H).data;

function estaDentro(px, py) {
  const ix = Math.floor(px);
  const iy = Math.floor(py);
  if (ix < 0 || ix >= W || iy < 0 || iy >= H) return false;
  const idx = (iy * W + ix) * 4 + 3;
  return maskData[idx] > 128;
}

function gerarFaixas() {
  const faixas = [];
  const passoY = 28;

  for (let y = 0; y < H; y += passoY) {
    let dentro = false;
    let xInicio = 0;
    let xFim = 0;

    for (let x = 0; x < W; x++) {
      if (estaDentro(x, y)) {
        if (!dentro) {
          dentro = true;
          xInicio = x;
        }
        xFim = x;
      }
    }

    if (!dentro || xFim - xInicio < 42) continue;

    const largura = xFim - xInicio;
    const centroY = y + passoY * 0.45;
    const distCentro = Math.hypot((xInicio + largura / 2 - CX) / (15 * ESCALA), (y - CY) / (13 * ESCALA));
    const delay = Math.max(0, (1 - distCentro * 0.85) * 1600) + Math.random() * 200;

    faixas.push({
      x1: xInicio + 6,
      x2: xFim - 6,
      y: centroY,
      largura,
      alpha: 0,
      delay,
      apareceu: false,
      fase: Math.random() * Math.PI * 2,
      fraseIdx: faixas.length
    });
  }
  return faixas;
}

const faixasIntro = gerarFaixas();
const faixasPedido = gerarFaixas();

const paleta = [
  ['#ffe6f0', '#ff1e56'],
  ['#ffd4e4', '#ff3366'],
  ['#fff2f8', '#ff0055'],
  ['#ffc2d8', '#ff4d7d'],
  ['#ffffff', '#ff1e56']
];

function desenharFaixas(targetCtx, faixas, tempo, dt) {
  targetCtx.clearRect(0, 0, W, H);
  const pulso = 1 + Math.sin(tempo * 0.0045) * 0.025;
  const frase = 'Eu Te Amo Tatha ❤️   ';

  for (let i = 0; i < faixas.length; i++) {
    const f = faixas[i];
    if (!f.apareceu && tempo > f.delay) f.apareceu = true;
    if (f.apareceu && f.alpha < 1) f.alpha = Math.min(1, f.alpha + dt * 0.003);
    if (!f.apareceu || f.alpha <= 0) continue;

    const py = CY + (f.y - CY) * pulso;
    const px1 = CX + (f.x1 - CX) * pulso;
    const px2 = CX + (f.x2 - CX) * pulso;
    const largura = px2 - px1;
    const flutua = Math.sin(tempo * 0.0035 + f.fase) * 0.7;

    let texto = frase.repeat(10);
    let tamanho = 22;
    targetCtx.font = `bold ${tamanho}px 'Segoe UI', Arial, sans-serif`;

    let med = targetCtx.measureText(texto).width;
    if (med > largura * 2.2) {
      const fator = (largura * 2.2) / med;
      tamanho = Math.max(11, tamanho * fator);
    }

    tamanho = Math.min(tamanho, Math.max(12, largura * 0.11));
    targetCtx.font = `bold ${tamanho}px 'Segoe UI', Arial, sans-serif`;
    targetCtx.textAlign = 'center';
    targetCtx.textBaseline = 'middle';

    const par = paleta[i % paleta.length];
    const grad = targetCtx.createLinearGradient(px1, py, px2, py);
    grad.addColorStop(0, par[1]);
    grad.addColorStop(0.5, par[0]);
    grad.addColorStop(1, par[1]);

    targetCtx.save();
    targetCtx.beginPath();
    targetCtx.rect(px1, py - tamanho * 1.2, largura, tamanho * 2.4);
    targetCtx.clip();

    targetCtx.globalAlpha = f.alpha * (0.9 + Math.sin(tempo * 0.006 + f.fase) * 0.1);
    targetCtx.fillStyle = grad;
    targetCtx.shadowColor = '#ff1e56';
    targetCtx.shadowBlur = 9;
    targetCtx.fillText(texto, (px1 + px2) / 2, py + flutua);
    targetCtx.restore();
  }

  targetCtx.globalAlpha = 1;
  targetCtx.shadowBlur = 0;
}

const particulas = [];
const NUM_PARTICULAS = 65;

class Particula {
  constructor() { this.reset(); }
  reset() {
    this.x = Math.random() * bgW;
    this.y = Math.random() * bgH;
    this.size = Math.random() * 3.2 + 1;
    this.speedX = (Math.random() - 0.5) * 0.4;
    this.speedY = (Math.random() - 0.5) * 0.4 - 0.2;
    this.opacity = Math.random() * 0.6 + 0.2;
    this.cor = Math.random() > 0.5 ? '#ff1e56' : '#ff6b9d';
  }
  update() {
    this.x += this.speedX;
    this.y += this.speedY;
    if (this.x < 0) this.x = bgW;
    if (this.x > bgW) this.x = 0;
    if (this.y < 0) this.y = bgH;
    if (this.y > bgH) this.y = 0;
  }
  draw() {
    bgCtx.beginPath();
    bgCtx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    bgCtx.fillStyle = this.cor;
    bgCtx.globalAlpha = this.opacity;
    bgCtx.fill();
    bgCtx.globalAlpha = 1;
  }
}

for (let i = 0; i < NUM_PARTICULAS; i++) particulas.push(new Particula());

let tempoIntro = 0;
let tempoPedido = 0;
let tempoNaIntro = 0;
let fase = 'intro';
let transicionando = false;
let ultimoTempo = performance.now();
const DURACAO_INTRO = 5200;

function criarCoracaoVoando(x, y) {
  const emojis = ['❤️', '💖', '💕', '💗', '💓', '💞'];
  const c = document.createElement('div');
  c.className = 'coracao-voando';
  c.textContent = emojis[Math.floor(Math.random() * emojis.length)];
  const size = Math.random() * 25 + 20;
  c.style.left = x + 'px';
  c.style.top = y + 'px';
  c.style.fontSize = size + 'px';
  c.style.animationDuration = (Math.random() * 2 + 3) + 's';
  coracoes.appendChild(c);
  setTimeout(() => c.remove(), 5200);
}

function irParaPedido() {
  if (transicionando || fase !== 'intro') return;
  transicionando = true;
  abertura.classList.add('sair');
  setTimeout(() => {
    abertura.style.display = 'none';
    pedido.classList.add('visivel');
    fase = 'pedido';
    const rect = pedido.getBoundingClientRect();
    for (let i = 0; i < 10; i++) {
      criarCoracaoVoando(
        rect.left + Math.random() * rect.width,
        rect.top + Math.random() * Math.min(rect.height, 320)
      );
    }
  }, 750);
}

abertura.addEventListener('click', irParaPedido);
abertura.addEventListener('touchstart', (e) => {
  e.preventDefault();
  irParaPedido();
}, { passive: false });

function animar(agora) {
  const dt = Math.min(agora - ultimoTempo, 50);
  ultimoTempo = agora;

  bgCtx.clearRect(0, 0, bgW, bgH);
  for (let i = 0; i < particulas.length; i++) {
    particulas[i].update();
    particulas[i].draw();
  }

  if (fase === 'intro') {
    tempoIntro += dt;
    tempoNaIntro += dt;
    desenharFaixas(ictx, faixasIntro, tempoIntro, dt);
    if (tempoNaIntro > DURACAO_INTRO) {
      irParaPedido();
    }
  } else {
    tempoPedido += dt;
    desenharFaixas(wctx, faixasPedido, tempoPedido, dt);
  }

  requestAnimationFrame(animar);
}

requestAnimationFrame(animar);

let contadorNao = 0;
const frasesNao = [
  'Tem certeza? 🥺',
  'Pensa bem... ❤️',
  'Você vai mudar de ideia? 😢',
  'Não desiste de mim! 💔',
  'Tô aqui esperando... 🥹'
];

btnNao.addEventListener('click', () => {
  contadorNao++;
  resposta.textContent = frasesNao[Math.min(contadorNao - 1, frasesNao.length - 1)];
  const rect = btnNao.getBoundingClientRect();
  for (let i = 0; i < 6; i++) {
    criarCoracaoVoando(
      rect.left + Math.random() * rect.width,
      rect.top + Math.random() * rect.height
    );
  }
  if (contadorNao >= 4) btnNao.textContent = 'Tá bom, eu desisto 😅';
  const esc = Math.max(0.5, 1 - contadorNao * 0.08);
  btnNao.style.transform = `scale(${esc})`;
});

btnSim.addEventListener('click', () => {
  resposta.innerHTML = '💖 Sim!!! Eu sabia que você diria sim, Tatha! 💖<br><span style="font-size:0.7em;color:#ffd1e0">Você me deixa a pessoa mais feliz do mundo! ❤️</span>';
  btnSim.textContent = '❤️ Te amo ❤️';
  btnSim.disabled = true;
  btnNao.style.display = 'none';

  const intervalo = setInterval(() => {
    for (let i = 0; i < 4; i++) {
      criarCoracaoVoando(
        Math.random() * window.innerWidth,
        window.innerHeight - 80
      );
    }
  }, 250);

  setTimeout(() => clearInterval(intervalo), 8000);

  const hw = document.querySelector('.heart-wrapper');
  hw.style.animation = 'pulsar 0.6s ease-in-out infinite';
});