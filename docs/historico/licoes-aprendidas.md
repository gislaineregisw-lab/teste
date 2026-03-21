# Lições Aprendidas — LEIA ANTES DE ALTERAR O CÓDIGO

> Estes são erros que já cometemos e as soluções encontradas. Ignorar este documento vai resultar em repetir os mesmos bugs.

---

## 1. NÃO remover autoplay do video3

**O que aconteceu:** Removemos `autoplay` do video3 e substituímos por Intersection Observer para economizar bandwidth. O Observer tinha um bug de race condition: o evento `canplay` disparava antes da flag `video3Visible` ser `true`, e o vídeo nunca dava play. Resultado: vídeo congelado como foto.

**A regra:** Video3 é apenas 1 MB. Use `autoplay` nativo. NÃO adicionar JavaScript de controle para este vídeo.

**Commits relacionados:** `0094399`, `ee32aa5`, `4bc3dc8`

---

## 2. Video2 (scroll-scrubbing) PRECISA de keyframes frequentes

**O que aconteceu:** O vídeo original tinha poucos keyframes. Ao fazer scroll, o browser não conseguia pular para o frame desejado (seeking falhava silenciosamente). O vídeo ficava travado.

**A regra:** Sempre comprimir video2 com `-g 15` (keyframe a cada 15 frames = 0.5 segundos). Isso permite seeking instantâneo.

```bash
ffmpeg -i input.mp4 -vf scale=1280:-2 -c:v libx264 -crf 28 -preset slow -g 15 -an output.mp4
```

**Commit relacionado:** `cd52293`

---

## 3. Imagens da galeria: máximo 800px de largura

**O que aconteceu:** As fotos originais eram de câmera profissional (4032x3024px, 6-8 MB cada). A galeria exibe em 250px. Carregar 30 MB de imagens pra mostrar thumbnails de 250px é absurdo.

**A regra:** Redimensionar pra 800px (2x o tamanho de exibição, cobre retina). Cada imagem fica ~100-200 KB.

```bash
sips --resampleWidth 800 -s formatOptions 80 imagem.jpg
```

---

## 4. Sempre comprimir vídeos ANTES de comitar

**O que aconteceu:** O primeiro deploy demorou muito porque o Dokploy clona o repo inteiro do GitHub. Com vídeos de 10-20 MB no repo, o clone fica lento.

**A regra:** Comprima com ffmpeg antes de `git add`. Mantenha backups como `*_original.mp4` se quiser.

---

## 5. O .dockerignore é obrigatório

**O que aconteceu:** Sem `.dockerignore`, o Docker envia o diretório `.git/` (~120 MB) como build context. O build fica pesado e lento sem necessidade.

**A regra:** Não deletar `.dockerignore`. Se adicionar novos diretórios que não devem ir pro container, inclua-os lá.

---

## 6. NÃO usar preload="none" em vídeos pequenos (<2 MB)

**O que aconteceu:** Usamos `preload="none"` + Intersection Observer no video3 (1 MB). O Observer adicionou complexidade (20+ linhas de JS) que causou bugs, sem benefício real — 1 MB carrega em <1 segundo.

**A regra:** Para vídeos muted menores que 2 MB, use `autoplay` nativo. Só use lazy-load (preload="none" + Observer) para vídeos >5 MB.

---

## 7. localStorage `currentBenzecaoPhone` conecta as duas páginas

**O que aconteceu:** O `index.html` salva o telefone do visitante como `currentBenzecaoPhone` no localStorage. O `benzecao-registrar.html` (via `cadastro.js`) lê essa mesma chave para identificar o visitante e mostrar dados de retorno.

**A regra:** Se mudar o nome da chave, **atualize os dois arquivos** (`script.js` e `cadastro.js`). Se mudar só um, o fluxo entre as páginas quebra silenciosamente. As rotas legadas `cadastro.html` e `registro.html` hoje só redirecionam para a URL canônica.

---

## 8. Arquivos no GitHub ≠ arquivos locais

**O que aconteceu:** Criamos Dockerfile, nginx.conf e .dockerignore localmente mas não fizemos push. O Dokploy clonou do GitHub e deu erro "Dockerfile not found".

**A regra:** O Dokploy clona do GitHub. Se o arquivo não está no repo, não existe pro Dokploy. Sempre verificar com `git status` antes de fazer deploy.
