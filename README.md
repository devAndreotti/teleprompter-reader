# 🎙️ Teleprompter Reader

<p align="center">
  <img alt="GitHub top language" src="https://img.shields.io/github/languages/top/devAndreotti/teleprompter-reader?style=flat-square&labelColor=111827&color=22c55e">
  <img alt="GitHub repo size" src="https://img.shields.io/github/repo-size/devAndreotti/teleprompter-reader?style=flat-square&labelColor=111827&color=38bdf8">
  <img alt="GitHub stars" src="https://img.shields.io/github/stars/devAndreotti/teleprompter-reader?style=flat-square&labelColor=111827&color=f59e0b">
  <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-eab308?style=flat-square&labelColor=111827">
</p>

<p align="center">
  <img alt="HTML5" src="https://img.shields.io/badge/HTML5-e34f26?style=flat-square&logo=html5&logoColor=white">
  <img alt="CSS" src="https://img.shields.io/badge/CSS-663399?style=flat-square&logo=css&logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-f7df1e?style=flat-square&logo=javascript&logoColor=111827">
  <img alt="Web Speech API" src="https://img.shields.io/badge/Web%20Speech%20API-voz%20do%20sistema-7c3aed?style=flat-square&labelColor=111827">
  <img alt="pdf.js" src="https://img.shields.io/badge/pdf.js-Mozilla-ff7139?style=flat-square&logo=firefoxbrowser&logoColor=white">
  <img alt="Mermaid" src="https://img.shields.io/badge/Mermaid-diagramas-ff3670?style=flat-square&logo=mermaid&logoColor=white">
  <img alt="Playwright" src="https://img.shields.io/badge/Playwright-Edge%20e%20Firefox-2ead33?style=flat-square&labelColor=111827">
  <img alt="axe-core" src="https://img.shields.io/badge/axe--core-acessibilidade-663399?style=flat-square&labelColor=111827">
  <img alt="Testes" src="https://img.shields.io/github/actions/workflow/status/devAndreotti/teleprompter-reader/testes.yml?branch=main&label=testes&style=flat-square&labelColor=111827&logo=githubactions&logoColor=white">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white">
  <img alt="GitHub Pages" src="https://img.shields.io/website?url=https%3A%2F%2Fdevandreotti.github.io%2Fteleprompter-reader%2F&up_message=online&down_message=fora%20do%20ar&label=GitHub%20Pages&style=flat-square&labelColor=111827&logo=github">
</p>

<p align="left">
  <strong>Arraste um documento e ele rola sozinho e é lido em voz alta.</strong><br />
  Uma página só, sem instalar nada, que transforma Markdown, HTML, Word, PowerPoint, PDF ou texto num teleprompter com voz, mostrando o slide, a página, as imagens e as tabelas de cada trecho.
</p>

<p align="left">
  ▶️ <strong><a href="https://devandreotti.github.io/teleprompter-reader/">Abrir o leitor</a></strong> · funciona melhor no Microsoft Edge, que tem as vozes mais naturais
</p>

![Banner do Teleprompter Reader](./Banner.png)

> Nasceu do teleprompter usado na defesa do TCC do [Escólio](https://github.com/devAndreotti/tcc-free-plaud). Ficou o motor (rolagem, faixa de leitura e voz) e o visual das apresentações; saiu tudo o que era do roteiro. A ideia é ajudar quem prefere ouvir a ler um `.md` ou um `.html`, e serve também como ferramenta de acessibilidade.

---

## Visão geral

**Teleprompter Reader** é um arquivo `index.html` que abre no navegador e transforma qualquer documento num roteiro dividido em partes.

1. **Abra um arquivo**: arraste, escolha no botão ou cole o texto com `Ctrl+V`.
2. **Cada título vira uma parte**, com tempo estimado a 150 palavras por minuto. No PowerPoint é um slide por parte, com as anotações do apresentador.
3. **Leia ou ouça**: `Espaço` faz o texto rolar; `N` liga a voz, que lê, faz o texto acompanhar e destaca a palavra que está falando.
4. **Veja o que o texto cita**: o slide do PowerPoint ou a página do PDF aparecem ao lado do trecho, e `S` mostra em tamanho grande. Imagens, tabelas e diagramas Mermaid aparecem no meio do texto, e o texto alternativo das imagens é lido.
5. **Ajuste no caminho**: velocidade, tamanho da letra, voz, velocidade da fala e pausas. A mudança vale na hora, até no meio da frase.
6. **Leve o texto embora**: `B` baixa tudo em `.md`, com as suas edições. Serve também para converter PowerPoint, PDF e Word em Markdown.

Para apresentar, ainda tem: ensaio com tempo-alvo e tempo de cada parte (a tabela sai em `.csv`), gravação da sua voz, slides numa segunda janela para o projetor, texto espelhado para vidro de teleprompter, contagem 3, 2, 1, tela cheia e modo foco. Para ler com conforto: tema claro e alto contraste, letra Atkinson Hyperlegible, entrelinha, largura da coluna e altura da faixa de leitura, vozes em outras línguas e o botão do fone pausando a voz. A interface também existe em inglês. Passe o mouse num botão para ver o que ele faz e a tecla dele.

Tudo roda no navegador. O arquivo não sai do computador: a internet só entra nas vozes online, em imagens que já apontam para a web, em documentos abertos por link e para baixar na hora o pdf.js (PDF), o Tesseract.js (PDF escaneado) e o Mermaid (diagramas). Depois da primeira visita, o leitor abre sem internet.

---

## Demo

<p align="center">
  <img src="./photo.png" alt="Teleprompter Reader com uma tabela e um diagrama no texto e o painel de Aparência aberto, com idioma, tema, letra e altura da faixa" width="92%" />
</p>

<p align="center">
  <img src="./photo-celular.png" alt="O leitor no celular: barra de baixo numa linha só e, ao lado, a folha do botão Mais com os botões e seus nomes" width="56%" />
</p>

---

## Fluxo

```mermaid
flowchart LR
    A["Arquivo ou texto colado"] --> B["Vira Markdown"]
    B --> C["Partes por título"]
    C --> D["Rolagem automática"]
    C --> E["Voz do navegador"]
    C --> G["Slide, página e figuras"]
    D --> F["Faixa de leitura"]
    E --> F
    G --> F
    F --> H["Baixar .md"]

    style A fill:#121117,color:#fff,stroke:#2d2c35
    style B fill:#1b1a21,color:#fff,stroke:#2d2c35
    style C fill:#3b2f86,color:#fff,stroke:#6d54e0
    style D fill:#6d54e0,color:#fff,stroke:#a590f6
    style E fill:#6d54e0,color:#fff,stroke:#a590f6
    style G fill:#6d54e0,color:#fff,stroke:#a590f6
    style F fill:#cbbfff,color:#111827,stroke:#a590f6
    style H fill:#a590f6,color:#111827,stroke:#6d54e0
    linkStyle default stroke:#a590f6,stroke-width:2px
```

---

## Para quem é

- Quem recebe documentação ou relatório em `.md` ou `.html` e prefere ouvir a ler.
- Quem tem dificuldade de leitura ou baixa visão: letra grande, uma frase por vez e a palavra falada destacada.
- Quem grava vídeo ou apresenta e precisa de um teleprompter que mostra o slide da vez.
- Quem quer revisar um texto ouvindo, para pegar frase truncada e repetição.
- Quem quer ensaiar uma fala no modo "fala, eu repito", ou cronometrar o ensaio parte por parte e ouvir a gravação.
- Quem apresenta com projetor (slides numa segunda janela) ou com vidro de teleprompter (texto espelhado).
- Quem lê no celular ou no tablet: o painel vira gaveta e deslizar o dedo troca de parte.

---

## Stack

- **HTML, CSS e JavaScript puro** num arquivo só, com as fontes embutidas.
- **Web Speech API** (`speechSynthesis`) para a voz, com as vozes que o navegador oferece.
- **CSS Custom Highlight API** para destacar a palavra falada sem mexer no texto.
- **DOMParser** para HTML, Word e PowerPoint. Os scripts da página aberta não rodam.
- **DecompressionStream** para abrir `.docx` e `.pptx` (zips com XML) sem biblioteca.
- **pdf.js** (Mozilla), versão fixa, carregado só quando um PDF é aberto. Também desenha a página do trecho.
- **Tesseract.js**, versão fixa, carregado só quando um PDF tem página que é só imagem, para ler o texto dela (OCR, em português).
- **Mermaid**, versão fixa, carregado só quando o texto tem um diagrama.
- **IndexedDB** para guardar os arquivos abertos, e o slide, a página e as imagens voltarem depois de recarregar ou de abrir um recente.
- **Service worker** e manifesto: o leitor abre sem internet e avisa quando há versão nova.
- **Media Session API** para o botão do fone e as teclas de mídia pausarem e retomarem a voz.
- **MediaRecorder** para gravar a voz no ensaio, sem sair do navegador.
- **Playwright** nos testes, no Edge e no Firefox, com **axe-core** conferindo a acessibilidade, e **GitHub Actions** rodando tudo em cada PR.

A página inteira tem cerca de 750 KB, quase tudo das fontes; o GitHub Pages entrega comprimida, com uns 460 KB. Um PDF de 300 páginas abre em pouco mais de 1 s e rola sem perder quadro.

---

## Pré-requisitos

*   [x] **Navegador atual** - o **Edge** é o recomendado, por causa das vozes online. Firefox, Chrome e Safari também funcionam, com as vozes do sistema (veja [Vozes por navegador](#vozes-por-navegador)).
*   [x] **Voz em português** - no Windows já vêm Daniel e Maria. Faltando, veja o passo a passo abaixo.
*   [x] **Internet só para PDF, PDF escaneado, diagramas, links e vozes online** - o resto funciona offline, e o leitor abre sem internet depois da primeira visita.
*   [x] **Node.js** - só para rodar os testes.

---

## Configuração

Para usar não há configuração: abra o [link do leitor](https://devandreotti.github.io/teleprompter-reader/), ou baixe o `index.html` e abra com dois cliques.

### Testar

```bash
npm install
npm test               # no Edge instalado
npm run test:firefox   # no Firefox (antes: npx playwright install firefox)
```

Sem o Edge, os testes usam o Chromium do Playwright (`npx playwright install chromium`). Os testes de PDF e de diagrama precisam de internet para baixar o pdf.js e o Mermaid. Para rodar só alguns casos, passe um trecho do nome: `SO=ensaio npm test`.

No GitHub, o workflow [Testes](./.github/workflows/testes.yml) roda a suíte no Chromium e no Firefox a cada PR e a cada push na `main`.

---

## Uso

### Fluxo diário

1. Abra o [leitor](https://devandreotti.github.io/teleprompter-reader/) no navegador.
2. Arraste o arquivo para a janela, ou clique em **Escolher arquivo**. Também dá para colar com `Ctrl+V`: vindo de página da web, Word ou Google Docs, os títulos viram partes. Colar um link (um `.md` do GitHub, por exemplo) abre o documento do link.
3. Aperte `Espaço` para rolar ou `N` para ouvir.
4. Clique num parágrafo para ir até ele. Se a voz estiver lendo, ela continua dali.
5. Aperte `S` para ver o slide ou a página do trecho em tamanho grande. No visor, as setas trocam e `Enter` lê a partir dali.
6. Aperte `B` para baixar o texto em `.md`, ou `A` para abrir outro arquivo ou um recente, que volta na parte onde você parou.

### Abrir por link

Ponha o endereço do documento depois de `?doc=` e mande o link pronto:

```text
https://devandreotti.github.io/teleprompter-reader/?doc=https://raw.githubusercontent.com/devAndreotti/teleprompter-reader/main/README.md
```

As imagens com caminho relativo vêm da mesma pasta do documento. O site do documento precisa liberar o acesso de outras páginas (o `raw.githubusercontent.com` libera).

Enquanto você lê, o endereço ganha `#parte-N` com a parte da vez. Copie o endereço da barra e quem abrir cai direto na mesma parte.

### Ensaiar

1. Aperte `G`, ponha o **Tempo-alvo** em minutos (vazio usa a estimativa do texto) e marque **Gravar minha voz**, se quiser.
2. Clique em **Começar o ensaio**. No topo aparece quanto falta, e o relógio fica amarelo perto do fim e vermelho quando passa da meta.
3. Avance as partes com `→` enquanto fala. `G` de novo encerra e mostra o tempo de cada parte contra o planejado, com a gravação para ouvir ou baixar.
4. **Baixar a tabela (.csv)** salva parte, título, plano, real e diferença, separados por ponto e vírgula: abre direto no Excel ou no Google Planilhas.

`M` marca o trecho da faixa, e a nota de cada marcador fica no painel do lado, salva por documento. `J` abre os slides ou as páginas numa segunda janela, que acompanha o texto: arraste para o projetor e aperte `F` nela.

### Celular e tablet

Abaixo de 1000 px de largura, o painel do lado vira gaveta (botão do painel ou `L`) e a barra de baixo fica numa linha só: o botão **Mais** abre uma folha com os outros botões, cada um com o nome escrito. Deslize o dedo para os lados no texto para trocar de parte, e toque no texto para pausar a rolagem.

No celular, a faixa de leitura fica a 30% da altura, para sobrar mais texto à vista, e a barra de partes mostra só os números. A altura da faixa muda em **Aparência → Altura da faixa de leitura**. Para usar como app, abra o menu do navegador e escolha **Adicionar à tela inicial** (no iPhone, no botão de compartilhar).

### Vozes por navegador

As vozes não vêm do leitor: cada navegador oferece as suas.

| Navegador | Vozes em português | O que saber |
|---|---|---|
| **Microsoft Edge** (recomendado) | Antônio, Francisca e Thalita (online) + Daniel e Maria (Windows) | as online são as mais naturais; vão até 2× e precisam de internet |
| **Firefox** | Daniel, Maria e Maria Desktop (Windows) | Antônio e Francisca **não aparecem**: são um serviço da Microsoft que só o Edge oferece às páginas |
| **Google Chrome** | Google português do Brasil (online) + Daniel e Maria | a voz do Google não avisa cada palavra, então não há palavra destacada com ela |
| **Safari** (Mac) | as vozes do macOS | instale mais em Ajustes do Sistema → Acessibilidade → Conteúdo Falado |

**Para ouvir o Antônio ou a Francisca, vindo do Firefox ou do Chrome:**

1. No leitor, aperte `O` para abrir o painel da voz e clique em **Copiar o endereço para abrir no Edge**.
2. Abra o **Microsoft Edge** (já vem no Windows) e cole o endereço na barra.
3. Abra o arquivo de novo, aperte `O` e escolha **Antônio** ou **Francisca** no grupo *Online, mais naturais*.
4. Clique em **Testar a voz com estas opções**. A escolha fica salva no Edge.

**Para continuar no Firefox:** escolha **Daniel** ou **Maria**. Se nenhuma voz em português aparecer, instale no Windows em *Configurações → Hora e idioma → Fala → Gerenciar vozes → Adicionar vozes → Português (Brasil)* e reabra o Firefox.

**Outras línguas:** a língua do texto é detectada sozinha e a voz segue ela. Um texto em inglês é lido com voz em inglês, se o navegador tiver uma. Para escolher outra, use **Língua do texto** no painel da voz (`O`).

### A voz não sai

1. Teste no painel da voz (`O`) com uma voz **deste computador**, como Daniel ou Maria. Se essa fala e a online não, falta internet. A voz online que não responde é trocada sozinha por uma do computador, com aviso.
2. As vozes online tocam pelo som do navegador: confira se a aba não está muda (clique direito na aba) e se o navegador não está no mínimo no Mixer de volume do Windows.
3. Feche e abra o navegador: às vezes a fala do Windows trava e só volta assim.

### Formatos

| Formato | O que vira parte | Observação |
|---|---|---|
| `.md` | cada título `#` | imagens, tabelas e blocos ` ```mermaid ` aparecem; para imagens locais, solte as imagens junto com o `.md`; código aparece, mas a voz pula |
| `.html` | cada `h1` a `h6` | imagens, SVGs grandes e tabelas aparecem; menus, scripts e estilos são ignorados |
| `.docx` | cada estilo de título | imagens e tabelas aparecem; funciona com o Word em português; trechos apagados no controle de alterações não entram |
| `.pptx` | cada slide, na ordem da apresentação | o slide redesenhado aparece ao lado; sem título, a parte usa o começo das anotações ou o texto alternativo da imagem; as anotações entram como texto |
| `.pdf` | marcadores do PDF; sem eles, uma parte por página (slides) ou a letra maior | a página do trecho aparece ao lado; página escaneada é lida por OCR (confira, pode errar); PDF com senha não abre |
| `.txt` | partes de cerca de 1 minuto | quando não há títulos |

O texto alternativo das imagens (o "alt" do Markdown e do HTML, a descrição no Word e no PowerPoint) é lido como "Imagem: …". Nomes de arquivo como `01.png` e o "Descrição gerada automaticamente" do Office são ignorados.

### Atalhos

| Tecla | Faz |
|---|---|
| `Espaço` | rolar ou pausar |
| `↑` `↓` | velocidade da rolagem (100% = 150 palavras por minuto) |
| `←` `→` | parte anterior ou próxima |
| `Home` `End` | começo ou fim do texto |
| `+` `−` | letra maior ou menor |
| `N` | narrar daqui em diante |
| `V` | ouvir o trecho da faixa, ou o que estiver selecionado |
| `O` | painel da voz: voz, velocidade, pausas e modo |
| `S` | ver o slide ou a página do trecho |
| `E` | editar o texto |
| `B` | baixar o texto em `.md`, com as edições |
| `K` | trocar a cor de destaque (tema, letra e linhas no botão da cor) |
| `A` | abrir outro arquivo, um link ou um recente |
| `F` | tela cheia |
| `Z` | modo foco: só o texto, as barras voltam quando o mouse mexe |
| `L` | mostrar ou esconder o painel do lado |
| `X` | espelhar o texto |
| `J` | slides ou páginas em outra janela |
| `G` | ensaio: tempo-alvo, tempo por parte e gravação |
| `M` | marcar o trecho da faixa |
| `Esc` | fechar o que estiver aberto, ou sair do modo foco |
| `?` | atalhos |

### O que fazer depois

- As edições ficam salvas no navegador, separadas por documento. **Restaurar original** desfaz.
- Recarregar a página reabre o último documento no mesmo ponto, com slides, páginas e imagens. Os documentos recentes ficam na tela de abrir (`A`), cada um com a parte onde você parou.
- Tema, letra, entrelinha, coluna, altura da faixa, painel recolhido e voz por língua ficam salvos neste navegador.
- A interface segue a língua do navegador: em português fica em português, nas outras aparece em inglês. Para trocar, use **Aparência → Idioma da interface**. O texto do documento nunca é traduzido.
- Para mandar para alguém, basta o [link](https://devandreotti.github.io/teleprompter-reader/) ou o `index.html`: o arquivo funciona sozinho.

---

## Estrutura do projeto

```text
teleprompter-reader/
├── .github/
│   ├── FUNDING.yml       # apoio ao projeto
│   └── workflows/
│       └── testes.yml    # testes no Chromium e no Firefox a cada PR
├── teste/rodar.cjs       # testes no navegador (Edge ou Firefox), um caso por formato e recurso
├── index.html            # o leitor inteiro: HTML, CSS, JavaScript e fontes
├── sw.js                 # service worker: abrir sem internet e avisar de versão nova
├── manifest.webmanifest  # nome, cores e ícone para instalar como app
├── icone.svg             # ícone da aba e do app
├── icone-*.png           # ícones em 180, 192 e 512 px para instalar no celular
├── Banner.png            # capa deste README
├── photo.png             # print da demo
├── photo-celular.png     # print da demo no celular
├── package.json          # só para os testes (Playwright e axe-core)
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

Antes do PR, rode `npm test` e `npm run test:firefox`.

---

## Licença

Este projeto está sob a licença **MIT**. Veja o arquivo [LICENSE](./LICENSE) para detalhes.

As fontes embutidas (IBM Plex Sans, IBM Plex Mono, Source Serif 4 e Atkinson Hyperlegible) seguem a SIL Open Font License. O pdf.js, carregado do jsDelivr ao abrir um PDF, é da Mozilla, sob a licença Apache 2.0. O Tesseract.js, carregado para ler PDF escaneado, também é Apache 2.0. O Mermaid, carregado quando há um diagrama, é MIT.

---

<p align="center">
  Desenvolvido com ☕ por <a href="https://github.com/devAndreotti">devAndreotti</a>
</p>
