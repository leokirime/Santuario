// GLSL da travessia entre Casas. A versão e a precisão são acrescentadas por criarPrograma (gl.ts).

const RUIDO = `
float acaso(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float ruido(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(acaso(i), acaso(i + vec3(1,0,0)), f.x), mix(acaso(i + vec3(0,1,0)), acaso(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(acaso(i + vec3(0,0,1)), acaso(i + vec3(1,0,1)), f.x), mix(acaso(i + vec3(0,1,1)), acaso(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float nuvem(vec3 p) { return ruido(p) * 0.55 + ruido(p * 2.03) * 0.28 + ruido(p * 4.1) * 0.17; }
`

export const TELA_CHEIA = `
out vec2 vUv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0, 1);
}`

export const CEU = `
in vec2 vUv;
out vec4 cor;
uniform vec2 uTamanho;
uniform float uFocal, uInclinacao, uTempo;
${RUIDO}
void main() {
  vec3 d = normalize(vec3((vUv - 0.5) * uTamanho / uFocal, -1.0));
  float c = cos(uInclinacao), s = sin(uInclinacao);
  d = vec3(d.x, c * d.y - s * d.z, s * d.y + c * d.z);
  float h = clamp(d.y, 0.0, 1.0);
  vec3 base = mix(vec3(0.075, 0.15, 0.32), vec3(0.008, 0.017, 0.06), smoothstep(0.02, 0.55, h));
  vec3 p = vec3(d.x, d.y * 2.6, d.z) / (0.35 + h) * 2.4 + vec3(uTempo * 0.015, 0, 0);
  float n = smoothstep(0.45, 0.8, nuvem(p));
  base = mix(base, vec3(0.17, 0.28, 0.52), n * (1.0 - h) * 0.8);
  float clarao = pow(max(dot(d, normalize(vec3(0.34, 0.2, -1.0))), 0.0), 18.0);
  base += vec3(0.16, 0.28, 0.55) * clarao * (0.6 + 0.6 * n);
  float estrela = step(0.9975, acaso(floor(d * 320.0))) * smoothstep(0.15, 0.4, h) * (1.0 - n);
  cor = vec4(base + estrela * 0.5, 1);
}`

// O céu fica no plano mais distante: só é calculado onde não há arquitetura na frente.
export const FUNDO_VERTICE = `
out vec2 vUv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 1, 1);
}`

// Pré-passagem de profundidade: o sombreamento caro roda uma vez por pixel visível.
export const PROFUNDIDADE_FRAGMENTO = `
in vec2 vUv;
flat in int vMat;
uniform sampler2D uEstandarte, uEmblemaOrigem, uEmblemaDestino;
void main() {
  if (vMat < 7 || vMat > 9) return;
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float a = vMat == 7 ? texture(uEstandarte, uv).a : vMat == 8 ? texture(uEmblemaOrigem, uv).a : texture(uEmblemaDestino, uv).a;
  if (a < 0.5) discard;
}`

export const CENA_VERTICE = `
invariant gl_Position;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;
layout(location = 3) in float aMat;
uniform mat4 uMatriz;
out vec3 vPos, vNormal;
out vec2 vUv;
flat out int vMat;
void main() {
  vPos = aPos; vNormal = aNormal; vUv = aUv; vMat = int(aMat + 0.5);
  gl_Position = uMatriz * vec4(aPos, 1);
}`

export const CENA_FRAGMENTO = `
in vec3 vPos, vNormal;
in vec2 vUv;
flat in int vMat;
out vec4 cor;
uniform vec3 uCamera;
uniform vec4 uLuzPos[24];
uniform vec3 uLuzCor[24];
uniform float uTempo;
uniform sampler2D uFriso, uEstandarte, uEmblemaOrigem, uEmblemaDestino;
${RUIDO}
vec3 linear(vec3 c) { return pow(c, vec3(2.2)); }
void main() {
  vec3 n = normalize(vNormal);
  vec3 olhar = normalize(uCamera - vPos);
  if (dot(n, olhar) < 0.0) n = -n;
  vec3 p = vPos;
  // Coordenadas no plano da face, para blocos e ladrilhos.
  vec2 face = abs(n.z) > 0.6 ? p.xy : abs(n.x) > 0.6 ? p.zy : p.xz;
  float grao = nuvem(p * 3.0);
  // Relevo fingido em rochas e ciprestes, para não ficarem facetados.
  if (vMat == 5 || vMat == 12) n = normalize(n + (vec3(nuvem(p * 2.3), nuvem(p * 2.3 + 7.0), nuvem(p * 2.3 + 13.0)) - 0.5) * 2.2);
  vec3 base = vec3(0.3); vec3 emissao = vec3(0); float brilho = 16.0; float reflexo = 0.12; vec3 tom = vec3(1);

  if (vMat == 0) {
    float veio = 1.0 - smoothstep(0.0, 0.045, abs(nuvem(p * vec3(2.2, 0.9, 2.2) + grao) - 0.5));
    float manchas = nuvem(p * vec3(1.4, 0.5, 1.4));
    base = linear(vec3(0.34, 0.34, 0.38) * (0.6 + 0.45 * grao + 0.35 * manchas) + veio * vec3(0.07, 0.06, 0.05));
    brilho = 30.0; reflexo = 0.3;
  } else if (vMat == 1) {
    vec2 b = face / vec2(1.15, 0.58);
    b.x += mod(floor(b.y), 2.0) * 0.5;
    vec2 f = fract(b);
    float junta = 1.0 - smoothstep(0.0, 0.025, min(f.x, 1.0 - f.x) * 1.15) * smoothstep(0.0, 0.025, min(f.y, 1.0 - f.y) * 0.58);
    float bloco = acaso(vec3(floor(b), 1.0));
    base = linear(vec3(0.4, 0.37, 0.35) * (0.72 + 0.22 * bloco + 0.3 * grao) * (1.0 - 0.45 * junta));
    float trinca = 1.0 - smoothstep(0.0, 0.012, abs(nuvem(p * 1.3) - 0.5));
    base *= 1.0 - 0.4 * trinca * step(0.6, ruido(p * 0.7));
  } else if (vMat == 2) {
    base = linear(vec3(0.82, 0.61, 0.29) * (0.8 + 0.35 * grao));
    brilho = 40.0; reflexo = 1.4; tom = vec3(1.0, 0.78, 0.42);
    emissao = base * 0.05;
  } else if (vMat == 3) {
    vec2 f = fract(p.xz / 1.15 + vec2(0.5, 0.0));
    float junta = 1.0 - smoothstep(0.0, 0.02, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
    base = linear(vec3(0.17, 0.19, 0.25) * (0.7 + 0.6 * grao) * (1.0 - 0.6 * junta));
    brilho = 70.0; reflexo = 0.55;
  } else if (vMat == 4) {
    base = linear(vec3(0.31, 0.33, 0.39) * (0.68 + 0.6 * grao));
    brilho = 30.0; reflexo = 0.28;
  } else if (vMat == 5) {
    float estrato = nuvem(p * vec3(2.6, 0.55, 2.6) + grao);
    float fenda = smoothstep(0.02, 0.09, abs(nuvem(p * vec3(1.5, 0.35, 1.5)) - 0.5));
    base = linear(vec3(0.44, 0.39, 0.37) * (0.2 + 1.2 * estrato) * (0.55 + 0.45 * fenda));
    reflexo = 0.05;
    // Fogo dos braseiros rebatido no pé dos paredões.
    emissao = base * vec3(0.34, 0.15, 0.05) * exp(-max(p.y - 1.2, 0.0) * 0.45) * smoothstep(-44.0, -20.0, p.z);
  } else if (vMat == 6) {
    base = linear(texture(uFriso, vec2(vUv.x, 1.0 - vUv.y)).rgb);
  } else if (vMat == 7 || vMat == 8 || vMat == 9) {
    vec4 t = vMat == 7 ? texture(uEstandarte, vec2(vUv.x, 1.0 - vUv.y))
           : vMat == 8 ? texture(uEmblemaOrigem, vec2(vUv.x, 1.0 - vUv.y))
           : texture(uEmblemaDestino, vec2(vUv.x, 1.0 - vUv.y));
    if (t.a < 0.5) discard;
    base = linear(t.rgb / t.a);
    brilho = 30.0; reflexo = 0.3; tom = vec3(1.0, 0.8, 0.5);
    emissao = base * (vMat == 7 ? 0.04 : 0.22);
  } else if (vMat == 10) {
    base = linear(vec3(0.22, 0.25, 0.34) * (0.7 + 0.5 * grao));
  } else if (vMat == 11) {
    emissao = vec3(0.55, 0.95, 1.9);
  } else if (vMat == 12) {
    base = linear(vec3(0.13, 0.17, 0.22) * (0.4 + 1.1 * nuvem(p * 6.0)));
    reflexo = 0.02;
  } else if (vMat == 13) {
    // Fundo do salão: os mesmos blocos, banhados pela luz fria do eixo central.
    vec2 q = vUv - vec2(0.5, 0.45);
    float clarao = exp(-dot(q * vec2(2.2, 1.5), q * vec2(2.2, 1.5)) * 2.0);
    vec2 b = vUv * vec2(5.5, 7.5);
    b.x += mod(floor(b.y), 2.0) * 0.5;
    vec2 f = fract(b);
    float junta = 1.0 - smoothstep(0.0, 0.035, min(f.x, 1.0 - f.x)) * smoothstep(0.0, 0.055, min(f.y, 1.0 - f.y));
    float manchas = nuvem(vec3(vUv * 7.0, 1.0));
    base = linear(vec3(0.32, 0.34, 0.4) * (0.7 + 0.5 * manchas) * (1.0 - 0.4 * junta));
    emissao = vec3(0.1, 0.24, 0.55) * clarao * (0.55 + 0.6 * nuvem(vec3(vUv * 4.0, uTempo * 0.2))) * (1.0 - 0.3 * junta);

  }

  // Luz: céu e chão, luar ao ar livre e os pontos de fogo e de luz fria.
  float fora = smoothstep(-8.6, -10.4, p.z) * (1.0 - smoothstep(-24.2, -25.4, p.z));
  vec3 luz = mix(vec3(0.02, 0.022, 0.035), vec3(0.09, 0.14, 0.27), n.y * 0.5 + 0.5) * (0.7 + 0.7 * fora);
  luz += vec3(0.2, 0.32, 0.62) * max(dot(n, normalize(vec3(0.35, 0.75, 0.45))), 0.0) * fora;
  vec3 especular = vec3(0);
  for (int i = 0; i < 24; i++) {
    vec3 l = uLuzPos[i].xyz - p;
    float d = length(l);
    float alcance = uLuzPos[i].w;
    if (d >= alcance) continue;
    l /= d;
    float queda = pow(1.0 - d / alcance, 2.0) * 3.2 / (1.0 + 0.18 * d * d);
    float chama = uLuzCor[i].r > uLuzCor[i].b ? 0.92 + 0.08 * ruido(vec3(uTempo * 7.0, float(i), 0)) : 1.0;
    vec3 luzDoPonto = uLuzCor[i] * queda * chama * 2.0;
    luz += luzDoPonto * max(dot(n, l) * 0.82 + 0.18, 0.0);
    especular += luzDoPonto * pow(max(dot(n, normalize(l + olhar)), 0.0), brilho) * reflexo;
  }
  // Sombra de contato junto ao piso de cada ambiente.
  float piso = p.z > -10.0 ? 0.0 : p.z < -22.0 ? 2.6 : 2.6 * (-10.0 - p.z) / 12.0;
  float contato = n.y > 0.6 ? 1.0 : mix(0.5, 1.0, smoothstep(0.0, 0.9, p.y - piso));
  vec3 c = base * luz * contato + especular * tom * 0.35 + emissao;
  // Reflexo fingido do ambiente no ouro e no piso polido.
  if (vMat == 2) c += base * vec3(0.3, 0.34, 0.5) * pow(1.0 - abs(dot(n, olhar)), 2.0);
  if (vMat == 3) c += vec3(0.02, 0.045, 0.1) * pow(1.0 - max(dot(n, olhar), 0.0), 4.0);

  float dist = length(uCamera - p);
  float longe = smoothstep(-8.0, -11.0, p.z);
  float neblina = 1.0 - exp(-max(dist - 2.0, 0.0) * mix(0.008, 0.03, longe));
  neblina += fora * 0.42 * exp(-max(p.y - piso, 0.0) * 0.75) * smoothstep(3.0, 14.0, dist) * (0.5 + nuvem(p * 0.45 + vec3(0, 0, uTempo * 0.25)));
  // Dentro do salão de destino a névoa se acende em volta do eixo central.
  float eixo = (1.0 - smoothstep(-23.5, -28.0, p.z)) * 0.0 + smoothstep(-24.0, -34.0, p.z) * exp(-p.x * p.x * 0.16);
  vec3 corDaNevoa = mix(vec3(0.045, 0.085, 0.17), vec3(0.1, 0.2, 0.42), eixo);
  cor = vec4(mix(c, corDaNevoa, clamp(neblina + eixo * 0.22, 0.0, 0.86)), 1);
}`

export const SPRITE_VERTICE = `
layout(location = 0) in vec3 aCentro;
layout(location = 1) in vec2 aCanto;
layout(location = 2) in vec4 aDados; // tamanho, tipo, semente, força
uniform mat4 uMatriz;
out vec2 vCanto;
flat out vec4 vDados;
void main() {
  vCanto = aCanto; vDados = aDados;
  vec2 d = aDados.y < 0.5 ? vec2(aCanto.x * 0.55, aCanto.y * 0.5 + 0.42) : aCanto;
  gl_Position = uMatriz * vec4(aCentro + vec3(d * aDados.x, 0), 1);
}`

export const SPRITE_FRAGMENTO = `
in vec2 vCanto;
flat in vec4 vDados;
out vec4 cor;
uniform float uTempo;
${RUIDO}
void main() {
  if (vDados.y < 0.5) {
    // Chama: gota distorcida por ruído que sobe.
    float y = vCanto.y * 0.5 + 0.5;
    float n = nuvem(vec3(vCanto.x * 2.6, y * 3.0 - uTempo * 3.2, vDados.z));
    float x = vCanto.x + (n - 0.5) * 0.75 * y;
    float largura = 0.62 * sin(3.14159 * clamp(y * 0.82 + 0.12, 0.0, 1.0)) * (1.0 - y * 0.55);
    float forma = smoothstep(largura, largura * 0.25, abs(x)) * smoothstep(1.0, 0.5, y + (n - 0.5) * 0.6) * smoothstep(0.0, 0.12, y);
    vec3 fogo = mix(vec3(2.4, 0.55, 0.06), vec3(3.4, 2.2, 0.9), smoothstep(0.35, 0.95, forma * (1.0 - y)));
    cor = vec4(fogo * forma, 0);
  } else {
    float r = length(vCanto);
    float halo = pow(max(1.0 - r, 0.0), 2.8) * vDados.w * 0.75;
    cor = vec4((vDados.y < 1.5 ? vec3(1.0, 0.45, 0.13) : vec3(0.22, 0.44, 1.0)) * halo, 0);
  }
}`

export const BRILHO = `
in vec2 vUv;
out vec4 cor;
uniform sampler2D uImagem;
uniform vec2 uPasso;
uniform float uCorte;
void main() {
  vec3 soma = vec3(0);
  float pesos[5] = float[](0.227, 0.195, 0.122, 0.054, 0.016);
  for (int i = -4; i <= 4; i++) soma += max(texture(uImagem, vUv + uPasso * float(i)).rgb - uCorte, 0.0) * pesos[abs(i)];
  cor = vec4(soma, 1);
}`

export const COMPOSICAO = `
in vec2 vUv;
out vec4 cor;
uniform sampler2D uCena, uBrilho, uArteOrigem, uArteDestino;
uniform vec4 uRetOrigem, uRetDestino; // x, y, largura, altura em uv
uniform float uOrigem, uDestino;
const vec3 FUNDO = vec3(1.0, 6.0, 15.0) / 255.0;
vec3 arte(sampler2D s, vec4 r) {
  vec2 q = (vec2(vUv.x, 1.0 - vUv.y) - r.xy) / r.zw;
  return any(lessThan(q, vec2(0))) || any(greaterThan(q, vec2(1))) ? FUNDO : texture(s, q).rgb;
}
void main() {
  vec4 cena = texture(uCena, vUv);
  vec3 c = cena.rgb + texture(uBrilho, vUv).rgb * 1.15;
  c *= 1.18;
  c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
  c = pow(c, vec3(1.0 / 2.2));
  c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 0.88);
  c = c * 0.965 + vec3(0.008, 0.012, 0.022);
  vec2 v = vUv - 0.5;
  c *= 1.0 - 0.75 * dot(v, v);
  c = mix(c, arte(uArteOrigem, uRetOrigem), uOrigem);
  // A composição converge para o fundo oficial do destino, o mesmo da tela real.
  cor = vec4(mix(c, arte(uArteDestino, uRetDestino), uDestino), 1);
}`
