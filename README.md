# 🎙️ Teleprompter Reader

<p align="center">
  <img alt="Top language" src="https://img.shields.io/badge/language-HTML-22c55e?style=flat-square&labelColor=111827">
  <img alt="Repo size" src="https://img.shields.io/badge/repo%20size-844%20KiB-38bdf8?style=flat-square&labelColor=111827">
  <img alt="Stars" src="https://img.shields.io/badge/stars-0-f59e0b?style=flat-square&labelColor=111827">
  <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-eab308?style=flat-square&labelColor=111827">
</p>

<p align="center">
  <img alt="HTML5" src="https://img.shields.io/badge/HTML5-e34f26?style=flat-square&logo=html5&logoColor=white">
  <img alt="CSS" src="https://img.shields.io/badge/CSS-663399?style=flat-square&logo=css&logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-f7df1e?style=flat-square&logo=javascript&logoColor=111827">
  <img alt="Web Speech API" src="https://img.shields.io/badge/Web%20Speech%20API-voz%20do%20sistema-7c3aed?style=flat-square&labelColor=111827">
  <img alt="pdf.js" src="https://img.shields.io/badge/pdf.js-Mozilla-ff7139?style=flat-square&logo=firefoxbrowser&logoColor=white">
  <img alt="Mermaid" src="https://img.shields.io/badge/Mermaid-diagramas-ff3670?style=flat-square&logo=mermaid&logoColor=white">
  <img alt="Playwright" src="https://img.shields.io/badge/Playwright-testes-2ead33?style=flat-square&labelColor=111827">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white">
</p>

<p align="left">
  <strong>Arraste um documento e ele rola sozinho e é lido em voz alta.</strong><br />
  Uma página só, sem instalar nada, que transforma Markdown, HTML, Word, PowerPoint, PDF ou texto num teleprompter com velocidade, letra e voz ajustáveis, mostrando o slide, a página, as imagens e as tabelas de cada trecho.
</p>

![Banner do Teleprompter Reader](./Banner.png)

> Nasceu do teleprompter usado na defesa do TCC do [Escólio](https://github.com/devAndreotti/tcc-free-plaud). Ficou o motor (rolagem, faixa de leitura e voz) e saiu tudo o que era do roteiro. A ideia é ajudar quem prefere ouvir a ler um `.md` ou `.html` cru.

---

## Visão geral

**Teleprompter Reader** é um arquivo `index.html` que abre no navegador e transforma qualquer documento num roteiro dividido em partes.

1. **Abra um arquivo**: arraste, escolha no botão ou cole o texto com `Ctrl+V`.
2. **Cada título vira uma parte**, com tempo estimado a 150 palavras por minuto. No PowerPoint é um slide por parte, com as anotações do apresentador.
3. **Leia ou ouça**: `Espaço` faz o texto rolar, `N` liga a voz, que lê e faz o texto acompanhar.
4. **Veja o que o texto cita**: o slide do PowerPoint ou a página do PDF aparecem ao lado do trecho, e `S` mostra em tamanho grande. Imagens, tabelas e diagramas Mermaid aparecem no meio do texto.
5. **Ajuste no caminho**: velocidade, tamanho da letra, voz, velocidade da fala e pausas no ponto e na vírgula. A mudança vale na hora, até no meio da frase.

Tudo roda no navegador. O arquivo não sai do computador: a internet só entra nas vozes online, em imagens que já apontam para a web e para baixar na hora o pdf.js (PDF) e o Mermaid (diagramas).

---

## Demo

<p align="center">
  <img src="./photo.png" alt="Exemplo visual do Teleprompter Reader" width="92%" />
</p>

---

## Fluxo

```mermaid
flowchart LR
    A["Arquivo ou texto colado"] --> B["Vira Markdown"]
    B --> C["Partes por título"]
    C --> D["Rolagem automática"]
    C --> E["Voz do sistema"]
    C --> G["Slide, página e figuras"]
    D --> F["Faixa de leitura"]
    E --> F
    G --> F

    style A fill:#121117,color:#fff,stroke:#2d2c35
    style B fill:#1b1a21,color:#fff,stroke:#2d2c35
    style C fill:#3b2f86,color:#fff,stroke:#6d54e0
    style D fill:#6d54e0,color:#fff,stroke:#a590f6
    style E fill:#6d54e0,color:#fff,stroke:#a590f6
    style F fill:#cbbfff,color:#111827,stroke:#a590f6
    style G fill:#6d54e0,color:#fff,stroke:#a590f6
    linkStyle default stroke:#a590f6,stroke-width:2px
```

---

## Para quem é

- Quem recebe documentação ou relatório em `.md` ou `.html` e prefere ouvir a ler.
- Quem grava vídeo ou apresenta e precisa de um teleprompter.
- Quem quer revisar um texto ouvindo, para pegar frase truncada e repetição.
- Quem quer ensaiar uma fala no modo "fala, eu repito".

---

## Stack

- **HTML, CSS e JavaScript puro** num arquivo só, com as fontes embutidas.
- **Web Speech API** (`speechSynthesis`) para a voz, com as vozes instaladas no sistema.
- **DOMParser** para HTML, Word e PowerPoint. Os scripts da página aberta não rodam.
- **DecompressionStream** para abrir `.docx` e `.pptx` (zips com XML) sem biblioteca.
- **pdf.js** (Mozilla), versão fixa, carregado só quando um PDF é aberto. Também desenha a página do trecho.
- **Mermaid**, versão fixa, carregado só quando o texto tem um diagrama.
- **IndexedDB** para guardar o último arquivo aberto, e o slide, a página e as imagens voltarem depois de recarregar.
- **Playwright** nos testes, com o Edge instalado ou o Chromium do Playwright.

---

## Pré-requisitos

*   [x] **Navegador atual** - Edge ou Chrome são os recomendados. Firefox e Safari também abrem, com outras vozes.
*   [x] **Voz em português** - no Windows: Configurações → Hora e idioma → Fala. O Edge também traz vozes online, mais naturais.
*   [x] **Internet só para PDF, diagramas e vozes online** - o resto funciona offline.
*   [x] **Node.js** - só para rodar os testes.

---

## Configuração

Para usar não há configuração: abra o `index.html` com dois cliques.

### Testar

```bash
npm install
npm test
```

Os testes usam o Edge instalado. Sem ele, baixe o Chromium uma vez com `npx playwright install chromium`. Os testes de PDF e de diagrama precisam de internet para baixar o pdf.js e o Mermaid.

---

## Uso

### Fluxo diário

1. Abra o `index.html` no navegador.
2. Arraste o arquivo para a janela, ou clique em **Escolher arquivo**. Também dá para colar com `Ctrl+V`: vindo de página da web, Word ou Google Docs, os títulos viram partes.
3. Aperte `Espaço` para rolar ou `N` para ouvir.
4. Clique num parágrafo para ir até ele. Se a voz estiver lendo, ela continua dali.
5. Aperte `S` para ver o slide ou a página do trecho em tamanho grande. No visor, as setas trocam e `Enter` lê a partir dali.
6. Aperte `A` para abrir outro arquivo.

### Formatos

| Formato | O que vira parte | Observação |
|---|---|---|
| `.md` | cada título `#` | imagens, tabelas e blocos ` ```mermaid ` aparecem; para imagens locais, solte as imagens junto com o `.md`; código aparece, mas a voz pula |
| `.html` | cada `h1` a `h6` | imagens, SVGs grandes e tabelas aparecem; menus, scripts e estilos são ignorados |
| `.docx` | cada estilo de título | imagens e tabelas aparecem; funciona com o Word em português; trechos apagados no controle de alterações não entram |
| `.pptx` | cada slide, na ordem da apresentação | o slide redesenhado aparece ao lado; o título nomeia a parte (sem título, o começo das anotações); as anotações entram como texto |
| `.pdf` | marcadores do PDF; sem eles, uma parte por página (slides) ou a letra maior | a página do trecho aparece ao lado; PDF escaneado não tem texto para ler; PDF com senha não abre |
| `.txt` | partes de cerca de 1 minuto | quando não há títulos |

### Atalhos

| Tecla | Faz |
|---|---|
| `Espaço` | rolar ou pausar |
| `↑` `↓` | velocidade da rolagem |
| `←` `→` | parte anterior ou próxima |
| `+` `−` | letra maior ou menor |
| `N` | narrar daqui em diante |
| `V` | ouvir o trecho da faixa |
| `O` | painel da voz: voz, velocidade, pausas e modo |
| `K` | trocar a cor de destaque |
| `E` | editar o texto |
| `S` | ver o slide ou a página do trecho |
| `A` | abrir outro arquivo |
| `?` | ajuda |

### O que fazer depois

- As edições ficam salvas no navegador, separadas por documento. **Restaurar original** desfaz.
- Recarregar a página reabre o último documento no mesmo ponto, com slides, páginas e imagens.
- Escolhendo uma voz **online** (Antônio, Francisca, Thalita no Edge), a fala vai até 2×. Se ela não responder, o leitor troca sozinho por uma voz do computador e avisa.

### A voz não sai

1. Teste no painel da voz (`O`) com uma voz **deste computador**, como Daniel ou Maria. Se essa fala e a online não, falta internet.
2. As vozes online tocam pelo som do navegador: confira se a aba não está muda (clique direito na aba) e se o Edge não está no mínimo no Mixer de volume do Windows.
3. Feche e abra o navegador: às vezes a fala do Windows trava e só volta assim.
- Para mandar para alguém, basta o `index.html`: o arquivo funciona sozinho.

---

## Estrutura do projeto

```text
teleprompter-reader/
├── .github/FUNDING.yml   # apoio ao projeto
├── teste/rodar.cjs       # testes no navegador, um caso por formato e recurso
├── index.html            # o leitor inteiro: HTML, CSS, JavaScript e fontes
├── Banner.png            # capa deste README
├── photo.png             # print da demo
├── package.json          # só para os testes (Playwright)
├── LICENSE
└── README.md
```

---

## Contribuindo

Contribuições são bem-vindas!

1. Faça um fork do repositório
2. Crie uma branch: `git checkout -b feature/sua-feature`
3. Commit suas alterações: `git commit -m "feat: minha contribuição"`
4. Push da branch: `git push origin feature/sua-feature`
5. Abra um Pull Request com um resumo das alterações

Use [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `style:`, `refactor:`, `test:`, `chore:`.

Antes do PR, rode `npm test`.

---

## Licença

Este projeto está sob a licença **MIT**. Veja o arquivo [LICENSE](./LICENSE) para detalhes.

As fontes embutidas (IBM Plex Sans, IBM Plex Mono e Source Serif 4) seguem a SIL Open Font License. O pdf.js, carregado do jsDelivr ao abrir um PDF, é da Mozilla, sob a licença Apache 2.0. O Mermaid, carregado quando há um diagrama, é MIT.

---

<p align="center">
  Desenvolvido com ☕ por <a href="https://github.com/devAndreotti">devAndreotti</a>
</p>
