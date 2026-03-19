# Arquitetura das Imagens

---

## Galeria (10 imagens)

Todas as imagens da galeria foram redimensionadas para **800px de largura** (exibidas em ~250px no CSS grid). 800px cobre telas retina (2x).

| # | Arquivo | Tamanho atual | Tamanho original | Caminho |
|---|---------|--------------|-----------------|---------|
| 1 | 1.jpg | 161 KB | 6.3 MB | `images/escolhidas-por-rafael/` |
| 2 | 2.png | 83 KB | 83 KB | `images/` (raiz, não foi alterada) |
| 3 | 3.JPG | 139 KB | 139 KB | `images/escolhidas-por-rafael/` |
| 4 | 4.jpg | 98 KB | 8.4 MB | `images/escolhidas-por-rafael/` |
| 5 | 5.JPEG | 210 KB | 763 KB | `images/escolhidas-por-rafael/` |
| 6 | 6.jpg | 140 KB | 5.2 MB | `images/escolhidas-por-rafael/` |
| 7 | 7.JPEG | 211 KB | 692 KB | `images/escolhidas-por-rafael/` |
| 8 | 8.JPEG | 188 KB | 481 KB | `images/escolhidas-por-rafael/` |
| 9 | 9.jpg | 82 KB | 7.6 MB | `images/escolhidas-por-rafael/` |
| 10 | 10.jpg | 187 KB | 187 KB | `images/escolhidas-por-rafael/` |

**Total galeria:** ~1.5 MB (era 29.5 MB antes da otimização)

Todas têm `loading="lazy"` no HTML (linhas 97-108 do `index.html`).

---

## Posters dos Vídeos

Extraídos com ffmpeg como fallback visual enquanto os vídeos carregam.

| Arquivo | Tamanho | Usado em |
|---------|---------|----------|
| `images/hero-poster.jpg` | 196 KB | video1 (hero) |
| `images/video2-poster.jpg` | 257 KB | video2 (scroll-scrubbing) |
| `images/video3-poster.jpg` | 167 KB | video3 (atmosfera) |

---

## Como Adicionar/Otimizar Imagens

### Redimensionar (macOS nativo):
```bash
sips --resampleWidth 800 -s formatOptions 80 nova-imagem.jpg
```

### Regras:
- Largura máxima: **800px** (galeria exibe em 250px, 2x pra retina)
- Formato: JPG preferível (menor que PNG)
- Qualidade: 80% (`formatOptions 80`)
- Sempre usar `loading="lazy"` no HTML
- Nomear sequencialmente (11.jpg, 12.jpg...)

### Extrair poster de novo vídeo:
```bash
ffmpeg -i video/novo.mp4 -ss 00:00:02 -frames:v 1 -q:v 3 -update 1 images/novo-poster.jpg -y
```
