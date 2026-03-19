# Arquitetura dos Vídeos

O site usa 3 vídeos com comportamentos diferentes. Cada um tem sua lógica de carregamento.

---

## Video1 — Hero (autoplay)

| Propriedade | Valor |
|-------------|-------|
| Arquivo | `video/video1.mp4` |
| Tamanho | 19 MB (NÃO foi comprimido — é o primeiro elemento visual) |
| Resolução | 1920x1080 |
| Codec | H.264, 30fps, 8 segundos |
| Áudio | Sim (muted no HTML) |
| HTML | `index.html` linhas 18-22 |

```html
<video autoplay loop muted playsinline preload="metadata" poster="images/hero-poster.jpg">
    <source src="video/video1.mp4" type="video/mp4">
</video>
```

**Comportamento:** Autoplay nativo. O poster (196 KB) aparece enquanto o vídeo baixa. `preload="metadata"` faz o browser baixar só os headers primeiro.

---

## Video2 — Scroll-Scrubbing

| Propriedade | Valor |
|-------------|-------|
| Arquivo | `video/video2.mp4` |
| Tamanho | 1.8 MB (comprimido de 10 MB, original em `video2_original.mp4`) |
| Resolução | 1280x720 |
| Codec | H.264, 30fps, 8 segundos, **keyframe a cada 15 frames (0.5s)** |
| Áudio | Não (removido na compressão) |
| HTML | `index.html` linhas 52-54 |
| JS | `script.js` linhas 23-84 |
| CSS | `style.css` linhas 118-137 (container 350vh + sticky) |

```html
<video id="video2" muted playsinline preload="none" poster="images/video2-poster.jpg">
    <source src="video/video2.mp4" type="video/mp4">
</video>
```

**Comportamento:** NÃO tem autoplay. Carregado via Intersection Observer (`rootMargin: 800px`). O `currentTime` é controlado pela posição do scroll.

### Como funciona o scroll-scrubbing:
1. Container `#scroll-video-container-1` tem `height: 350vh`
2. Vídeo fica `position: sticky; top: 0` enquanto o container rola
3. JS calcula a fração do scroll (0 a 1) dentro do container
4. `targetTime = fração * video.duration`
5. `renderScrub()` usa `requestAnimationFrame` + lerp para suavizar o movimento

### Por que precisa de keyframes frequentes:
Scroll-scrubbing exige seeking instantâneo para qualquer ponto do vídeo. Sem keyframes a cada 0.5s, o browser precisa decodificar muitos frames e o vídeo "trava". Sempre comprimir com `-g 15`.

---

## Video3 — Atmosfera (autoplay)

| Propriedade | Valor |
|-------------|-------|
| Arquivo | `video/video3.mp4` |
| Tamanho | 1.0 MB (comprimido de 9.7 MB, original em `video3_original.mp4`) |
| Resolução | 1280x720 |
| Codec | H.264, 30fps, 8 segundos |
| Áudio | Não (removido na compressão) |
| HTML | `index.html` linhas 80-83 |
| JS | **NENHUM** — autoplay nativo, sem JS |

```html
<video autoplay loop muted playsinline poster="images/video3-poster.jpg">
    <source src="video/video3.mp4" type="video/mp4">
</video>
```

**Comportamento:** Autoplay nativo simples. Com apenas 1 MB, não precisa de lazy-load nem Intersection Observer. O overlay escuro (`video-overlay strong`) cobre 50% com preto.

> **AVISO:** NÃO adicionar JS de controle para este vídeo. Tentamos usar Intersection Observer e causou um bug de race condition onde o vídeo nunca dava play. Ver [licoes-aprendidas.md](../historico/licoes-aprendidas.md).

---

## Comandos para Vídeos Futuros

```bash
# Para vídeos de fundo (autoplay, com overlay por cima):
ffmpeg -i input.mp4 -vf scale=1280:-2 -c:v libx264 -crf 28 -preset slow -an output.mp4

# Para vídeos com scroll-scrubbing (PRECISA de keyframes frequentes):
ffmpeg -i input.mp4 -vf scale=1280:-2 -c:v libx264 -crf 28 -preset slow -g 15 -an output.mp4

# Para extrair poster (frame como imagem):
ffmpeg -i input.mp4 -ss 00:00:02 -frames:v 1 -q:v 3 -update 1 poster.jpg -y
```

| Flag | Significado |
|------|-------------|
| `-vf scale=1280:-2` | Reduz pra 720p (mantém proporção) |
| `-crf 28` | Qualidade média (bom pra fundos com overlay) |
| `-preset slow` | Melhor compressão (demora mais pra codificar) |
| `-g 15` | Keyframe a cada 15 frames (0.5s) — OBRIGATÓRIO para scroll |
| `-an` | Remove áudio (vídeos são muted) |
