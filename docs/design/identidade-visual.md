# Identidade Visual

---

## Paleta de Cores

| Variável CSS | Hex | Uso |
|-------------|-----|-----|
| `--color-primary` | `#1A3025` | Verde escuro — backgrounds, textos, botões |
| `--color-primary-light` | `#2c4f3e` | Verde claro — hover states |
| `--color-accent` | `#CFA65B` | Dourado — CTAs, destaques, badges |
| `--color-accent-hover` | `#b38b42` | Dourado escuro — hover do accent |
| `--color-text` | `#333333` | Cinza escuro — corpo do texto |
| `--color-bg-white` | `#FFFFFF` | Branco — fundo principal |
| `--color-bg-light` | `#F9F9F7` | Off-white quente — seções alternadas |

As variáveis estão definidas no `:root` do `style.css`.

---

## Tipografia

| Fonte | Variável CSS | Uso | Pesos |
|-------|-------------|-----|-------|
| Cinzel | `--font-serif` | Títulos, headlines, CTAs | 400, 500, 600, 700 |
| Inter | `--font-sans` | Corpo, labels, botões | 300, 400, 500, 600 |

Carregadas via Google Fonts CDN com `preconnect` para performance.

---

## Breakpoints Responsivos

| Dispositivo | Breakpoint | Galeria | Tipografia |
|-------------|-----------|---------|------------|
| Desktop | > 768px | Grid auto-fill 250px (3-4 colunas) | Tamanho padrão |
| Tablet | ≤ 768px | 2 colunas | Reduzida |
| Mobile | ≤ 480px | 1 coluna | Compacta |

---

## Elementos Visuais Chave

| Elemento | Estilo |
|----------|--------|
| Botão "Quero Benzer" | Fixo no topo, backdrop-blur, verde com borda dourada |
| Video overlays | `.subtle` = gradiente lateral, `.strong` = 50% preto uniforme |
| Drop cap | Primeira letra grande no início do texto (seção 2) |
| Highlight box | Fundo verde escuro com texto dourado (citações) |
| Gallery grid | CSS Grid auto-fill, aspect-ratio 4/5, gap 1rem |
| Modal form | Backdrop blur, animação popIn (scale 0.9→1) |
