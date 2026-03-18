# Benzeção Sagrada do Cantuá - Site

## Sobre o Projeto
Site estático da "Benzeção Sagrada do Cantuá" com a Mestra Gislaine Wahbe. Landing page de serviço espiritual de benzeção para famílias, bebês, grávidas e pessoas de todas as idades.

## Stack
- HTML5 + CSS3 + JavaScript vanilla (sem frameworks)
- Google Fonts: Cinzel (títulos) + Inter (corpo)
- Paleta: verde escuro (#1A3025) e dourado (#CFA65B)

## Estrutura
```
index.html          → Página principal (landing page)
style.css           → Estilos com responsividade (breakpoints: 768px, 480px)
script.js           → Scroll-scrubbing de vídeo, formatação de telefone, formulário
docs/produto.md     → Descrição do serviço/produto
images/             → Fotos da galeria (gallery_1/2/3.png)
video/              → Vídeos do site (video1/2/3.mp4)
video/nao-vou-usar/ → Vídeos descartados (naouse1/2.mp4)
```

## Funcionalidades
- Hero com vídeo autoplay em fullscreen
- Vídeo com scroll-scrubbing (video2 avança conforme o scroll)
- Galeria de fotos
- Formulário de captura com formatação de telefone BR: (00) 00000-0000
- Botão fixo "Quero Benzer" no topo

## Como rodar
Abrir `index.html` no navegador ou usar qualquer servidor HTTP estático:
```bash
npx serve .
# ou
python3 -m http.server 8000
```

## Repositório
https://github.com/gislaineregisw-lab/Benze-o-by-RAFAEl
