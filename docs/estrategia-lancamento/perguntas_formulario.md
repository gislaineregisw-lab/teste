# Relatório: Questionário Completo de Captação (Mestra Gi) - VERSÃO ERICO ROCHA 2.0 (COM GEOLOCALIZAÇÃO)

Para facilitar a sua revisão, aqui estão todas as perguntas e lógicas que foram implementadas no novo "Funil de Benzeção" hiper-otimizado (Inteligência Geográfica e Avatar).

---

## 🟢 Etapa Inicial (Pop-up Modal de Alta Retenção)

**1. "Para qual WhatsApp devemos enviar a sua confirmação?"**
- Campo: `Celular (WhatsApp com DDD) - Com Máscara Automática`

---

## 🟢 Bloco 1: Dados Vitais e Inteligência Geográfica
*(A pergunta "De onde você é?" foi deletada. O sistema rastreia o IP do usuário no exato segundo em que ele acessa o site e mede a distância em KM até a casa da Mestra Gi em Goiânia).*
- **Se < 250km:** Nenhuma opção aparece e ele é inserido compulsoriamente no evento **Presencial** (criando o Efeito Peregrinação / Alto Comprometimento).
- **Se > 250km:** A caixa surge oferecendo um benefício, sem revelar o rastreio: *"✨ Vagas Especiais (Brasil): Como o Instituto recebe solicitações de todo o país, a Mestra Gi liberou posições limitadas para consagração à distância. Como você prefere receber a sua?"*

**2. "Seu Nome Completo"**
- Campo: `Texto Curto`

**3. "Seu Melhor E-mail"**
- Campo: `E-mail`

**4. "Para quem é a benzeção?"**
- Opções de Avatar Focado: 
  - `Apenas para Mim` (Individual)
  - `Sou Gestante` (Foco na mãe/ventre)
  - `Bebê ou Criança` *(Se abrir, pergunta extra "Qual é o nome do pequeno(a)?")*
  - `Para nossa Família` 
  - `Grupo de Amigos` 

---

## 🟢 Bloco 2: Acompanhantes
*(Só se expande se selecionar 'Família' ou 'Amigos').*

**5. "Dados dos Acompanhantes"**
- Campos Dinâmicos (Nome + WhatsApp com máscara).

=> BOTÃO CTA: **"Quero Prosseguir com minha Aplicação ➔"**

---

## 🟢 Bloco 3: O Seu Coração (Pergunta Mágica Única)

*(Ancoragem de Autoria)*: **"A Mestra Gi medita em oração sobre cada relato submetido de forma totalmente individual. Antes de avançarmos, reserve 1 minuto de silêncio para responder à questão vital abaixo com toda a sinceridade."**

**6. "Qual desafio está tirando a sua paz hoje e o que precisaria acontecer na sua vida para você considerar este encontro com a Mestra Gi um verdadeiro divisor de águas?"**
- Campo: `Texto Longo` (O lead fornece a "Promessa de Vendas" que a Gi usará depois nos stories/cursos).

---

## 🟢 Consentimento Final e FOMO (Escassez)

**7. "Termos de Aceite de Imagem e Comunicação"**
- Checkbox Obrigatório (Pré-marcado).

*(Aviso em Vermelho - Escassez)*: **"⚠️ As vagas deste ciclo costumam se esgotar rapidamente pelas restrições de agenda da Mestra Gi. Se você não completar seu cadastro agora, o sistema repassará o seu lugar automaticamente."**

=> BOTÃO FINAL: **"GARANTIR MINHA VAGA AGORA (Vagas Limitadas)"**
