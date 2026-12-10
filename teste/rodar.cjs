// Testa o leitor num navegador de verdade. Uso: npm test (Edge) ou npm run test:firefox.
// Usa o Edge instalado; sem ele, o Chromium do Playwright (npx playwright install chromium).
// No Firefox: npx playwright install firefox. Os PDFs de teste continuam sendo gerados pelo Chromium.
const { chromium, firefox, devices } = require('playwright');
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const zlib = require('zlib');
const { pathToFileURL } = require('url');

const PAGINA = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;

// Zip mínimo, para montar um .docx de teste sem dependência. [nome, texto, comprimir]
function zip(arquivos) {
  const locais = [];
  const centrais = [];
  let pos = 0;
  for (const [nome, texto, comprimir] of arquivos) {
    const n = Buffer.from(nome);
    const cru = Buffer.from(texto);
    const dados = comprimir ? zlib.deflateRawSync(cru) : cru;
    const crc = zlib.crc32(cru);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(comprimir ? 8 : 0, 8);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(dados.length, 18); local.writeUInt32LE(cru.length, 22); local.writeUInt16LE(n.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(comprimir ? 8 : 0, 10);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(dados.length, 20); central.writeUInt32LE(cru.length, 24); central.writeUInt16LE(n.length, 28);
    central.writeUInt32LE(pos, 42);
    locais.push(local, n, dados);
    centrais.push(central, n);
    pos += 30 + n.length + dados.length;
  }
  const dir = Buffer.concat(centrais);
  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50, 0); fim.writeUInt16LE(arquivos.length, 8); fim.writeUInt16LE(arquivos.length, 10);
  fim.writeUInt32LE(dir.length, 12); fim.writeUInt32LE(pos, 16);
  return Buffer.concat([...locais, dir, fim]);
}

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
// Estilos com os ids do Word em português ("Ttulo1"), que só o nome interno identifica como título.
const ESTILOS = `<?xml version="1.0"?><w:styles ${W}><w:style w:type="paragraph" w:styleId="Ttulo1"><w:name w:val="heading 1"/></w:style><w:style w:type="paragraph" w:styleId="Ttulo2"><w:name w:val="heading 2"/></w:style></w:styles>`;
const DOCUMENTO = `<?xml version="1.0"?><w:document ${W}><w:body>
<w:p><w:pPr><w:pStyle w:val="Ttulo1"/></w:pPr><w:r><w:t>Relatório do Word</w:t></w:r></w:p>
<w:p><w:r><w:t xml:space="preserve">Texto com </w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>negrito</w:t></w:r><w:r><w:t>.</w:t></w:r><w:del><w:r><w:delText>apagado</w:delText></w:r></w:del></w:p>
<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>item da lista</w:t></w:r></w:p>
<w:p><w:r><w:t># comentário, não título</w:t></w:r></w:p>
<w:p><w:pPr><w:pStyle w:val="Ttulo2"/></w:pPr><w:r><w:t>Tabela</w:t></w:r></w:p>
<w:tbl><w:tr><w:tc><w:p><w:r><w:t>célula a</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>célula b</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
</w:body></w:document>`;

// PowerPoint: a apresentação lista o slide2 antes do slide1; o número do slide (77) não deve aparecer.
const P = 'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const REL = 'xmlns="http://schemas.openxmlformats.org/package/2006/relationships"';
const TIPO = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
const forma = (ph, ...pars) => `<p:sp><p:nvSpPr><p:nvPr>${ph ? `<p:ph ${ph}/>` : ''}</p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="457200" y="457200"/><a:ext cx="8229600" cy="1143000"/></a:xfrm></p:spPr><p:txBody>${pars.map((x) => `<a:p><a:r><a:t>${x}</a:t></a:r></a:p>`).join('')}</p:txBody></p:sp>`;
const slide = (...formas) => `<p:sld ${P}><p:cSld><p:spTree>${formas.join('')}</p:spTree></p:cSld></p:sld>`;
const PPTX = [
  ['ppt/presentation.xml', `<p:presentation ${P}><p:sldIdLst><p:sldId id="256" r:id="rId3"/><p:sldId id="257" r:id="rId2"/></p:sldIdLst></p:presentation>`, true],
  ['ppt/_rels/presentation.xml.rels', `<Relationships ${REL}><Relationship Id="rId2" Type="${TIPO}slide" Target="slides/slide1.xml"/><Relationship Id="rId3" Type="${TIPO}slide" Target="slides/slide2.xml"/></Relationships>`, true],
  ['ppt/slides/slide1.xml', slide(forma('type="title"', 'Números'), forma('idx="1"', 'um', 'dois'), forma('type="sldNum"', '77')), true],
  ['ppt/slides/slide2.xml', slide(forma('type="ctrTitle"', 'Abertura'), forma('type="subTitle"', 'bem-vindos')), false],
  ['ppt/slides/_rels/slide1.xml.rels', `<Relationships ${REL}><Relationship Id="rId1" Type="${TIPO}notesSlide" Target="../notesSlides/notesSlide1.xml"/></Relationships>`, true],
  ['ppt/notesSlides/notesSlide1.xml', `<p:notes ${P}><p:cSld><p:spTree>${forma('type="sldImg"')}${forma('type="body" idx="1"', 'Fale devagar aqui.')}</p:spTree></p:cSld></p:notes>`, true],
];

const MD = `---\ntitle: cabeçalho que some\n---\n# Título\n\nOlá **mundo**, veja o [link](http://x.y).\n\n## Lista\n\n- um\n- dois\n\n\`\`\`js\nconst a = 1;\n\`\`\`\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n## Longa\n\n${'Esta é uma frase de enchimento para a rolagem. '.repeat(60)}\n`;
const HTML = '<!doctype html><html><head><style>p{}</style></head><body><nav>menu</nav><h1>Relatório</h1><div>Texto solto em div.</div><p>Um <b>parágrafo</b>.</p><ul><li>item</li></ul><script>window.hack=1</script><img src=x onerror="window.hack=2"></body></html>';

const casos = [];
const caso = (nome, fn) => casos.push([nome, fn]);
const secoes = (n, frase = 'Frase para encher a parte. ') => Array.from({ length: n }, (_, i) => `## Seção ${i + 1}\n\n${frase.repeat(20)}\n\n`).join('');
const parteAtual = (p, nome) => p.waitForFunction((n) => document.querySelector('.indice .is-atual')?.textContent.includes(n), nome);

// Servidor local, para o que só funciona por http: abrir por link e o service worker.
let SITE = '';
const RAIZ = path.join(__dirname, '..');
const NO_SITE = {
  '/doc-link.md': '# Do link\n\nVeio pela internet.\n\n![Ícone do leitor](icone.svg)\n',
  '/outro.md': '# Colado\n\nVeio de um link colado.\n',
  '/multi.md': '# Um\n\nPrimeira.\n\n# Dois\n\nSegunda.\n\n# Três\n\nTerceira.\n',
};
function servidor() {
  return new Promise((ok) => {
    const s = http.createServer((req, res) => {
      const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const tipo = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.md': 'text/markdown' }[path.extname(u) || '.html'];
      let corpo = NO_SITE[u];
      if (corpo === undefined) {
        const f = path.join(RAIZ, u === '/' ? 'index.html' : u);
        if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
        corpo = fs.readFileSync(f);
      }
      res.writeHead(200, { 'content-type': `${tipo || 'application/octet-stream'}; charset=utf-8`, etag: '"v1"' });
      res.end(req.method === 'HEAD' ? undefined : corpo);
    });
    s.listen(0, '127.0.0.1', () => ok(s));
  });
}

caso('markdown vira partes, sem links nem cabeçalho YAML', async (p, abrir) => {
  await abrir('doc.md', MD);
  assert.strictEqual(await p.locator('.cena').count(), 3);
  const t = await p.textContent('#texto');
  assert(t.includes('Olá mundo, veja o link.'), t.slice(0, 200));
  assert(!t.includes('http://x.y') && !t.includes('---') && !t.includes('cabeçalho que some'));
  assert.strictEqual(await p.locator('.codigo').count(), 1);
  assert.strictEqual(await p.locator('.bloco--item').count(), 2);
  // A tabela vira tabela de verdade: cabeçalho e uma linha, cada linha lida como um trecho.
  assert.deepStrictEqual(await p.locator('.tabela th').allTextContents(), ['a', 'b']);
  assert.deepStrictEqual(await p.locator('.tabela td').allTextContents(), ['1', '2']);
  assert.strictEqual(await p.locator('.tabela tr.bloco').count(), 2);
});

caso('rola com Espaço e muda velocidade e letra', async (p, abrir) => {
  await abrir('doc.md', MD);
  const y0 = await p.$eval('#rolo', (e) => e.scrollTop);
  await p.keyboard.press('Space');
  await p.waitForFunction((y) => document.querySelector('#rolo').scrollTop > y, y0);
  await p.keyboard.press('Space');
  await p.keyboard.press('ArrowUp');
  assert.strictEqual(await p.textContent('#vVel'), '110%');
  await p.keyboard.press('ArrowDown');
  const letra = Number(await p.textContent('#vLetra'));
  await p.keyboard.press('+');
  assert.strictEqual(Number(await p.textContent('#vLetra')), letra + 4);
  await p.keyboard.press('-');
});

caso('clicar num parágrafo traz ele para a faixa', async (p, abrir) => {
  await abrir('doc.md', MD);
  const alvo = p.locator('.bloco').nth(6);
  await alvo.click();
  await p.waitForFunction(() => document.querySelectorAll('.bloco')[6].classList.contains('is-atual'));
});

caso('HTML: pega o texto e não roda scripts da página', async (p, abrir) => {
  await abrir('pagina.html', HTML);
  const t = await p.textContent('#texto');
  assert(t.includes('Texto solto em div.') && t.includes('Um parágrafo.') && !t.includes('menu') && !t.includes('hack'), t);
  assert.strictEqual(await p.evaluate(() => window.hack), undefined);
});

caso('Word: títulos do Word em português viram partes', async (p, abrir) => {
  await abrir('relatorio.docx', zip([['word/document.xml', DOCUMENTO, true], ['word/styles.xml', ESTILOS, false]]));
  assert.deepStrictEqual(await p.locator('.cena__tag').evaluateAll((els) => els.map((e) => e.childNodes[1].textContent)), ['Relatório do Word', 'Tabela']);
  const t = await p.textContent('#texto');
  assert(t.includes('Texto com negrito.') && t.includes('item da lista'), t);
  assert.deepStrictEqual(await p.locator('.tabela td').allTextContents(), ['célula a', 'célula b']);
  assert(!t.includes('apagado') && t.includes('# comentário, não título'));
  assert.strictEqual(await p.textContent('#texto strong'), 'negrito');
});

caso('arquivo quebrado dá aviso, sem trocar o texto', async (p, abrir) => {
  await abrir('doc.md', MD);
  await abrir('quebrado.docx', 'isto não é um zip', false);
  await p.waitForFunction(() => document.querySelector('#aviso').textContent.includes('Não consegui'));
  await abrir('quebrado.pptx', 'nem isto', false);
  await abrir('foto.png', 'png', false);
  await p.waitForFunction(() => document.querySelector('#aviso').textContent.includes('.pptx e .pdf'));
  assert.strictEqual(await p.locator('.cena').count(), 3);
});

caso('PowerPoint: slides na ordem da apresentação, com as anotações', async (p, abrir) => {
  await abrir('aula.pptx', zip(PPTX));
  assert.deepStrictEqual(await p.locator('.cena__tag').evaluateAll((els) => els.map((e) => e.childNodes[1].textContent)), ['Abertura', 'Números']);
  const t = await p.textContent('#texto');
  assert(t.includes('bem-vindos') && t.includes('dois') && t.includes('Fale devagar aqui.'), t);
  assert(!t.includes('77'));
  // O slide do trecho aparece ao lado, e o S abre em tamanho grande; as setas trocam de slide.
  await p.waitForSelector('#mini:not([hidden]) .slide-desenho');
  assert(await p.isVisible('#btnVisual'));
  await p.keyboard.press('s');
  assert.strictEqual(await p.textContent('#visorN'), 'Slide 1 de 2');
  assert((await p.textContent('#visorTela')).includes('Abertura'));
  await p.keyboard.press('ArrowRight');
  assert.strictEqual(await p.textContent('#visorN'), 'Slide 2 de 2');
  assert((await p.textContent('#visorTela')).includes('dois'));
  await p.click('#visorIr');
  assert(await p.isHidden('#veuVisor'));
  await p.waitForFunction(() => document.querySelector('.bloco.is-atual')?.dataset.v === '2');
});

caso('PowerPoint: o texto alternativo das imagens é lido; nome de arquivo não', async (p, abrir) => {
  const pic = (descr) => `<p:pic><p:nvPicPr><p:cNvPr id="4" name="Imagem 1" descr="${descr}"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill/><p:spPr/></p:pic>`;
  const soImagem = PPTX.map(([n, t, c]) => [n, n === 'ppt/slides/slide2.xml' ? slide(pic('Gráfico de barras com as vendas do mês. Descrição gerada automaticamente'), pic('02.png')) : t, c]);
  await abrir('so-imagem.pptx', zip(soImagem));
  const t = await p.textContent('#texto');
  assert(t.includes('Imagem: Gráfico de barras com as vendas do mês') && !t.includes('02.png') && !t.includes('gerada automaticamente'), t);
  assert.strictEqual(await p.locator('.cena__tag').first().evaluate((e) => e.childNodes[1].textContent), 'Gráfico de barras com as vendas do mês');
});

caso('PowerPoint: slide sem título usa o começo das anotações no índice', async (p, abrir) => {
  const semTitulo = PPTX.map(([n, t, c]) => [n, n === 'ppt/slides/slide1.xml' ? slide(forma('type="sldNum"', '77')) : t, c]);
  await abrir('imagens.pptx', zip(semTitulo));
  assert.deepStrictEqual(await p.locator('.cena__tag').evaluateAll((els) => els.map((e) => e.childNodes[1].textContent)), ['Abertura', 'Fale devagar aqui']);
});

caso('PDF: títulos pelo tamanho da letra, hífen de fim de linha junta (precisa de internet)', async (p, abrir, pdf) => {
  await abrir('relatorio.pdf', pdf.tamanho);
  assert.deepStrictEqual(await p.locator('.cena__tag').evaluateAll((els) => els.map((e) => e.childNodes[1].textContent)), ['Capítulo um', 'Capítulo dois']);
  const t = await p.textContent('#texto');
  assert(t.includes('termina em palavra junta') && t.includes('Segundo capítulo do PDF.') && t.includes('# import os'), t);
  await p.waitForSelector('#mini:not([hidden]) img', { timeout: 30000 });
  await abrir('falso.pdf', '%PDF-1.4 lixo', false);
  await p.waitForFunction(() => document.querySelector('#aviso').textContent.includes('Não consegui'));
  assert.strictEqual(await p.locator('.cena').count(), 2);
});

caso('PDF escaneado: o texto da imagem é reconhecido (precisa de internet)', async (p, abrir, pdf) => {
  await abrir('escaneado.pdf', pdf.escaneado, false);
  await p.waitForFunction(() => document.querySelector('#texto').textContent.includes('scanner'), null, { timeout: 180000 });
  assert((await p.textContent('.cena__tag')).includes('Relatorio escaneado'));
});

caso('PDF com marcadores: títulos do mesmo tamanho do texto viram partes (precisa de internet)', async (p, abrir, pdf) => {
  await abrir('marcadores.pdf', pdf.marcadores);
  assert.deepStrictEqual(await p.locator('.cena__tag').evaluateAll((els) => els.map((e) => e.childNodes[1].textContent)), ['1 INTRODUÇÃO', '2 MÉTODO']);
});

caso('Markdown: imagem solta junto aparece, a que falta avisa, diagrama vira desenho', async (p) => {
  await p.keyboard.press('a').catch(() => {});
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
  const cerca = '```';
  const md = `# Figuras

![Gráfico de vendas](img/grafico.png)

![](sumiu.png)

${cerca}mermaid
flowchart LR
  A --> B
${cerca}
`;
  await p.setInputFiles('#arquivo', [{ name: 'fig.md', mimeType: 'text/markdown', buffer: Buffer.from(md) }, { name: 'grafico.png', mimeType: 'image/png', buffer: PNG }]);
  await p.waitForSelector('.figura img[src^="blob:"]');
  assert.strictEqual(await p.textContent('.figura figcaption'), 'Gráfico de vendas');
  assert((await p.textContent('.figura__falta')).includes('sumiu.png'));
  // Com internet o diagrama vira SVG; sem, fica o código com um aviso.
  await p.waitForSelector('.figura--diagrama svg, .figura--diagrama pre', { timeout: 30000 });
});

// Voz de mentira: registra cada fala e avisa a palavra "mundo" como o Edge faz (evento boundary).
function vozFalsa() {
  window.falas = [];
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; this.rate = 1; } };
  let atual = null; let fim;
  const sintese = new EventTarget();
  Object.assign(sintese, {
    getVoices: () => [{ name: 'Teste', lang: 'pt-BR', localService: true }, { name: 'Test English', lang: 'en-US', localService: true }],
    speak(u) {
      atual = u;
      window.falas.push({ t: u.text, r: u.rate, l: u.lang });
      setTimeout(() => u.onstart?.(), 10);
      const i = u.text.indexOf('mundo');
      if (i >= 0) setTimeout(() => u.onboundary?.({ name: 'word', charIndex: i, charLength: 5 }), 40);
      fim = setTimeout(() => { atual = null; u.onend?.(); }, 5000);
    },
    cancel() { clearTimeout(fim); const u = atual; atual = null; if (u) setTimeout(() => u.onerror?.({ error: 'interrupted' }), 0); },
  });
  Object.defineProperty(window, 'speechSynthesis', { value: sintese, configurable: true });
}

caso('voz: a palavra falada fica destacada no texto', async (p, abrir) => {
  await p.addInitScript(vozFalsa);
  await p.reload();
  await abrir('doc.md', MD);
  await p.keyboard.press('n');
  await p.waitForFunction(() => CSS.highlights.has('palavra'));
  assert.strictEqual(await p.evaluate(() => [...CSS.highlights.get('palavra')][0].toString()), 'mundo');
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => !CSS.highlights.has('palavra'));
});

caso('voz: mudar a velocidade no meio recomeça a frase já com a nova', async (p, abrir) => {
  await p.addInitScript(vozFalsa);
  await p.reload();
  await abrir('doc.md', MD);
  await p.keyboard.press('n');
  await p.waitForFunction(() => window.falas.length === 1);
  await p.keyboard.press('o');
  await p.click('[data-taxa="1"]');
  await p.waitForFunction(() => window.falas.length === 2);
  const [a, b] = await p.evaluate(() => window.falas);
  assert.strictEqual(b.t, a.t);
  assert.strictEqual(b.r, 1.1);
});

caso('cores: vermelho e marrom', async (p, abrir) => {
  await abrir('doc.md', MD);
  await p.click('#btnCor');
  assert.strictEqual(await p.locator('[data-cor]').count(), 8);
  await p.click('[data-cor="marrom"]');
  assert.strictEqual(await p.evaluate(() => document.documentElement.style.getPropertyValue('--accent')), '#8f5b34');
  await p.click('[data-cor="vermelho"]');
  assert.strictEqual(await p.evaluate(() => document.documentElement.style.getPropertyValue('--accent')), '#c83c47');
});

caso('setas seguidas avançam várias partes', async (p, abrir) => {
  await abrir('grande.md', Array.from({ length: 6 }, (_, i) => `## Seção ${i + 1}

${'Frase para encher a parte. '.repeat(20)}

`).join(''));
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('ArrowRight');
  await p.waitForFunction(() => document.querySelector('.indice .is-atual')?.textContent.includes('Seção 4'));
});

caso('texto sem títulos vira partes de ~1 minuto', async (p, abrir) => {
  await abrir('solto.txt', `${'palavra '.repeat(100)}\n\n`.repeat(6));
  assert(await p.locator('.cena').count() > 1);
});

caso('arrastar um arquivo abre ele', async (p) => {
  const dt = await p.evaluateHandle(() => { const d = new DataTransfer(); d.items.add(new File(['# Arrastado\n\nchegou'], 'a.md')); return d; });
  await p.dispatchEvent('body', 'drop', { dataTransfer: dt });
  await p.waitForFunction(() => document.querySelector('#texto').textContent.includes('chegou'));
});

caso('colar HTML (web, Word, Docs) mantém os títulos', async (p) => {
  await p.evaluate(() => {
    const d = new DataTransfer();
    d.setData('text/html', '<h2>Colado A</h2><p>um</p><h2>Colado B</h2><p>dois</p>');
    d.setData('text/plain', 'Colado A um Colado B dois');
    // O Firefox esvazia o clipboardData de um ClipboardEvent criado por script; um Ctrl+V real traz os dados.
    const e = new Event('paste');
    Object.defineProperty(e, 'clipboardData', { value: d });
    window.dispatchEvent(e);
  });
  await p.waitForFunction(() => document.querySelectorAll('.cena').length === 2);
});

caso('baixar .md leva as edições, a tabela e o código', async (p, abrir) => {
  await abrir('doc.md', MD);
  await p.keyboard.press('e');
  await p.locator('.bloco').first().fill('editado aqui');
  await p.keyboard.press('Escape');
  const [baixado] = await Promise.all([p.waitForEvent('download'), p.keyboard.press('b')]);
  assert.strictEqual(baixado.suggestedFilename(), 'doc (editado).md');
  const md = require('fs').readFileSync(await baixado.path(), 'utf8');
  assert(md.includes('## Título') && md.includes('editado aqui') && !md.includes('Olá') && md.includes('| a | b |') && md.includes('const a = 1;'), md.slice(0, 300));
});

caso('edição e documento sobrevivem a recarregar', async (p, abrir) => {
  await abrir('doc.md', MD);
  await p.keyboard.press('e');
  await p.locator('.bloco').first().fill('editado');
  await p.keyboard.press('Escape');
  await p.reload();
  await p.waitForSelector('.cena');
  assert.strictEqual(await p.locator('.cena').count(), 3);
  assert((await p.textContent('#texto')).includes('editado'));
});

caso('painel da voz, narração e cor abrem sem erro', async (p, abrir) => {
  await abrir('doc.md', MD);
  await p.keyboard.press('o');
  assert(await p.isVisible('#gavetaVoz'));
  await p.keyboard.press('Escape');
  await p.keyboard.press('n');
  await p.waitForTimeout(300);
  await p.keyboard.press('Escape');
  await p.keyboard.press('k');
});

caso('documento grande e tela de celular', async (p, abrir) => {
  const grande = Array.from({ length: 40 }, (_, i) => `## Seção ${i + 1}\n\n${'Uma frase qualquer para encher. '.repeat(30)}`).join('\n\n');
  await abrir('grande.md', grande);
  assert.strictEqual(await p.locator('.cena').count(), 40);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.keyboard.press('ArrowRight');
  assert(await p.isVisible('#btnPlay'));
});

caso('interface em inglês com o navegador em inglês, sem traduzir o documento; volta ao português pela Aparência', async (p) => {
  const en = await p.context().browser().newPage({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
  try {
    await en.goto(PAGINA);
    assert.strictEqual((await en.textContent('#btnEscolher')).trim(), 'Choose file');
    await en.setInputFiles('#arquivo', { name: 'ensaio.md', mimeType: 'text/markdown', buffer: Buffer.from('# Ensaio\n\nTexto em português que não muda.\n') });
    await en.waitForSelector('.cena');
    assert.strictEqual((await en.textContent('#btnPlay')).trim(), 'Scroll');
    assert.strictEqual(await en.textContent('.agora__titulo'), 'Ensaio');
    assert((await en.textContent('#texto')).includes('Texto em português que não muda.'));
    await en.hover('#btnBaixar');
    await en.waitForSelector('#dica.is-visivel');
    assert((await en.textContent('#dica')).startsWith('Download the text as .md'));
    await en.click('#btnCor');
    await Promise.all([en.waitForEvent('load'), en.click('[data-valor="pt"]')]);
    await en.waitForSelector('.cena');
    assert.strictEqual((await en.textContent('#btnPlay')).trim(), 'Rolar');
  } finally { await en.close(); }
});

caso('faixa de leitura: 30% no celular, ajustável na Aparência; barra de partes só com números', async (p, abrir) => {
  await abrir('grande.md', secoes(6));
  const faixa = () => p.$eval('.faixa', (f) => Math.round((f.getBoundingClientRect().top - f.offsetParent.getBoundingClientRect().top) / f.offsetParent.clientHeight * 100));
  assert.strictEqual(await faixa(), 40);
  await p.click('#btnCor');
  await p.$eval('#rFaixa', (e) => { e.value = '25'; e.dispatchEvent(new Event('input', { bubbles: true })); });
  assert.strictEqual(await faixa(), 25);
  assert.strictEqual(await p.textContent('#vFaixa'), '25% da altura');
  await p.click('#btnFaixaAuto');
  await p.keyboard.press('Escape');
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue('--faixa').trim() === '0.3');
  assert.strictEqual(await faixa(), 30);
  assert(await p.isHidden('.trilha__seg span'));
});

caso('ensaio: baixa a tabela em CSV, com ponto e vírgula', async (p, abrir) => {
  await abrir('grande.md', secoes(3));
  await p.keyboard.press('g');
  await p.click('#btnEnsaiar');
  await p.waitForTimeout(1100);
  await p.keyboard.press('Escape');
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('g');
  await p.click('#btnEnsaiar');
  const [arquivo] = await Promise.all([p.waitForEvent('download'), p.click('#btnEnsaioCsv')]);
  assert.strictEqual(arquivo.suggestedFilename(), 'grande - ensaio.csv');
  const csv = fs.readFileSync(await arquivo.path(), 'utf8');
  assert(csv.startsWith('﻿"Parte";"Título";"Plano";"Real";"Diferença"'), csv);
  assert(/"01";"Seção 1";"0:\d\d";"0:0[12]"/.test(csv), csv);
});

caso('celular com toque (Pixel 7): tocar no texto pausa e deslizar troca de parte', async (p) => {
  const navegador = p.context().browser();
  const { defaultBrowserType, ...aparelho } = devices['Pixel 7'];
  // O Firefox não emula celular (isMobile); lá fica só o toque e a tela pequena.
  if (navegador.browserType().name() === 'firefox') delete aparelho.isMobile;
  const ctx = await navegador.newContext({ ...aparelho, locale: 'pt-BR' });
  try {
    const t = await ctx.newPage();
    await t.goto(PAGINA);
    await t.setInputFiles('#arquivo', { name: 'grande.md', mimeType: 'text/markdown', buffer: Buffer.from(secoes(4)) });
    await t.waitForSelector('.cena');
    await t.tap('#btnPlay');
    await t.waitForFunction(() => document.body.classList.contains('is-rolando'));
    await t.tap('#texto .bloco.is-atual');
    await t.waitForFunction(() => !document.body.classList.contains('is-rolando'));
    // Deslizar o dedo para a esquerda, rápido, leva para a próxima parte.
    await t.$eval('#rolo', (rolo) => {
      const ev = (tipo, x) => rolo.dispatchEvent(new PointerEvent(tipo, { pointerType: 'touch', clientX: x, clientY: 400, bubbles: true }));
      ev('pointerdown', 320); ev('pointerup', 80);
    });
    await t.waitForFunction(() => document.querySelector('.trilha__seg.is-atual b')?.textContent === '02');
  } finally { await ctx.close(); }
});

caso('painel no computador: o X fica no canto do cartão e recolhe o painel', async (p, abrir) => {
  await abrir('grande.md', secoes(3));
  const x = await p.locator('.lado__fechar').boundingBox();
  const cartao = await p.locator('.card--agora').boundingBox();
  const olho = await p.locator('.agora__olho').boundingBox();
  assert(x, 'o X aparece no computador');
  assert(Math.abs(cartao.x + cartao.width - (x.x + x.width) - 10) <= 2 && Math.abs(x.y - cartao.y - 10) <= 2, 'X no canto de cima, à direita');
  assert(olho.y < x.y + x.height, 'o X não empurra o título para baixo');
  await p.click('.lado__fechar');
  await p.waitForFunction(() => document.body.classList.contains('is-sem-lado'));
  assert.strictEqual(await p.evaluate(() => document.activeElement.id), 'btnLado', 'o foco vai para o botão que reabre');
  await p.click('#btnLado');
  await p.waitForFunction(() => !document.body.classList.contains('is-sem-lado'));
});

caso('dica aparece ao passar o mouse, com a tecla de atalho', async (p, abrir) => {
  await abrir('doc.md', MD);
  await p.hover('#btnBaixar');
  await p.waitForSelector('#dica.is-visivel');
  assert.strictEqual(await p.textContent('#dica'), 'Baixar o texto em .md, com as ediçõesB');
  await p.mouse.move(700, 450);
  await p.waitForSelector('#dica:not(.is-visivel)', { state: 'attached' });
});

caso('painel do lado recolhe com L, e a escolha fica salva', async (p, abrir) => {
  await abrir('doc.md', MD);
  const largura = () => p.$eval('#rolo', (e) => e.clientWidth);
  const antes = await largura();
  await p.keyboard.press('l');
  assert(await p.isHidden('#lado'));
  assert(await largura() > antes + 300);
  await p.reload();
  await p.waitForSelector('.cena');
  assert(await p.isHidden('#lado'));
  await p.click('#btnLado');
  assert(await p.isVisible('#lado'));
});

caso('celular: painel vira gaveta e a barra guarda o resto em Mais', async (p, abrir) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await abrir('grande.md', secoes(8));
  await p.waitForFunction(() => getComputedStyle(document.querySelector('#lado')).visibility === 'hidden');
  assert(await p.isHidden('#btnAbrir'));
  assert((await p.locator('.tp__base').boundingBox()).height < 64, 'a barra fica numa linha só');
  await p.click('#btnMais');
  assert(await p.isVisible('#btnAbrir'));
  assert.strictEqual(await p.textContent('#btnCor .rotulo'), 'Aparência');
  // Escolher na folha fecha ela e abre a gaveta; Esc fecha a folha.
  await p.click('#btnEnsaio');
  await p.waitForSelector('#gavetaEnsaio:not([hidden])');
  assert(!(await p.evaluate(() => document.body.classList.contains('is-mais'))));
  await p.keyboard.press('Escape');
  await p.click('#btnMais');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#btnAbrir', { state: 'hidden' });
  // Na tela larga os botões voltam para a barra, na ordem de antes.
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.waitForFunction(() => document.querySelector('#btnAbrir').parentElement.matches('.tp__base'));
  assert(await p.evaluate(() => document.querySelector('#btnAbrir').nextElementSibling.id === 'btnEditar'));
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click('#btnLado');
  await p.waitForFunction(() => getComputedStyle(document.querySelector('#lado')).visibility === 'visible');
  await p.click('.indice button:nth-child(4)');
  await p.waitForFunction(() => !document.body.classList.contains('is-lado-aberto'));
  await parteAtual(p, 'Seção 4');
});

caso('toque: deslizar troca de parte, tocar no texto pausa', async (p, abrir) => {
  await abrir('grande.md', secoes(6));
  const toque = (tipo, x) => p.dispatchEvent('#rolo', tipo, { pointerType: 'touch', clientX: x, clientY: 500, isPrimary: true });
  await toque('pointerdown', 600);
  await toque('pointerup', 400);
  await parteAtual(p, 'Seção 2');
  await p.keyboard.press('Space');
  assert(await p.evaluate(() => document.body.classList.contains('is-rolando')));
  await toque('pointerdown', 500);
  await toque('pointerup', 500);
  await p.dispatchEvent('#texto .bloco.is-atual', 'click');
  assert(!(await p.evaluate(() => document.body.classList.contains('is-rolando'))));
});

caso('tela cheia (F) e modo foco (Z), que esconde as barras com o mouse parado', async (p, abrir) => {
  await abrir('doc.md', MD);
  await p.keyboard.press('f');
  await p.waitForFunction(() => document.fullscreenElement);
  await p.keyboard.press('f');
  await p.waitForFunction(() => !document.fullscreenElement);
  await p.mouse.move(700, 450);
  await p.keyboard.press('z');
  assert(await p.isHidden('#lado'));
  await p.waitForFunction(() => document.body.classList.contains('is-quieto'), null, { timeout: 5000 });
  await p.mouse.move(720, 470);
  await p.waitForFunction(() => !document.body.classList.contains('is-quieto'));
  await p.keyboard.press('Escape');
  assert(!(await p.evaluate(() => document.body.classList.contains('is-foco'))));
});

caso('Home e End vão ao começo e ao fim', async (p, abrir) => {
  await abrir('grande.md', secoes(6));
  await p.keyboard.press('End');
  await parteAtual(p, 'Seção 6');
  await p.keyboard.press('Home');
  await parteAtual(p, 'Seção 1');
});

caso('barra de partes: arrasta com inércia, a roda anda até a borda, arrastar não clica', async (p, abrir) => {
  await abrir('grande.md', secoes(40, 'Frase. '));
  const t = await p.$eval('#trilha', (e) => ({ w: e.scrollWidth, c: e.clientWidth }));
  assert(t.w > t.c * 1.5, JSON.stringify(t));
  const caixa = await p.locator('#trilha').boundingBox();
  const y = caixa.y + 24;
  await p.mouse.move(caixa.x + 600, y);
  await p.mouse.down();
  for (let x = 600; x >= 200; x -= 50) await p.mouse.move(caixa.x + x, y);
  await p.mouse.up();
  const solto = await p.$eval('#trilha', (e) => e.scrollLeft);
  assert(solto >= 380, `arrastou ${solto}`);
  await p.waitForTimeout(400);
  assert(await p.$eval('#trilha', (e) => e.scrollLeft) > solto, 'sem inércia');
  assert(await p.evaluate(() => document.querySelector('.indice .is-atual').textContent.includes('Seção 1')), 'o arraste virou clique');
  // Põe a barra no lugar e gira a roda no mesmo passo: a inércia que ainda estiver rodando não entra no meio.
  const roda = (x, dy) => p.$eval('#trilha', (e, [lugar, d]) => {
    e.scrollLeft = lugar === 'fim' ? e.scrollWidth : lugar;
    const ev = new WheelEvent('wheel', { deltaY: d, bubbles: true, cancelable: true });
    e.dispatchEvent(ev);
    return ev.defaultPrevented;
  }, [x, dy]);
  assert.strictEqual(await roda(0, -100), false, 'na borda esquerda a roda fica livre');
  assert.strictEqual(await roda(0, 100), true, 'com espaço, a roda anda na barra');
  assert.strictEqual(await roda('fim', 100), false, 'na borda direita a roda fica livre');
});

caso('aparência: tema claro, letra legível, linhas, espelho e contagem 3, 2, 1', async (p, abrir) => {
  await abrir('doc.md', MD);
  await p.click('#btnCor');
  await p.click('[data-valor="claro"]');
  assert.strictEqual(await p.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(247, 246, 242)');
  await p.click('[data-valor="legivel"]');
  assert((await p.$eval('#rolo', (e) => getComputedStyle(e).fontFamily)).includes('Atkinson'));
  await p.$eval('#rEntrelinha', (e) => { e.value = '1.8'; e.dispatchEvent(new Event('input', { bubbles: true })); });
  const letra = Number(await p.textContent('#vLetra'));
  assert.strictEqual(parseFloat(await p.$eval('#rolo', (e) => getComputedStyle(e).lineHeight)).toFixed(1), (letra * 1.8).toFixed(1));
  await p.check('#chkContagem');
  await p.keyboard.press('Escape');
  await p.keyboard.press('x');
  assert(await p.evaluate(() => document.body.classList.contains('is-espelho')));
  await p.keyboard.press('Space');
  await p.waitForSelector('#contagem:not([hidden])');
  assert.strictEqual(await p.textContent('#contagem'), '3');
  assert(!(await p.evaluate(() => document.body.classList.contains('is-rolando'))));
  await p.waitForFunction(() => document.body.classList.contains('is-rolando'), null, { timeout: 5000 });
  await p.reload();
  await p.waitForSelector('.cena');
  assert.strictEqual(await p.evaluate(() => document.documentElement.dataset.tema), 'claro');
});

caso('voz: texto em inglês é lido com voz em inglês', async (p, abrir) => {
  await p.addInitScript(vozFalsa);
  await p.reload();
  await abrir('readme.md', '# Getting started\n\nThis is the guide for the project, and you can read it with the voice. It is not hard to use.\n');
  await p.keyboard.press('n');
  await p.waitForFunction(() => window.falas.length > 0);
  assert.strictEqual(await p.evaluate(() => window.falas[0].l), 'en-US');
  await p.keyboard.press('Escape');
  await p.keyboard.press('o');
  assert((await p.textContent('#selLingua option[value="auto"]')).includes('inglês'));
});

caso('voz: selecionar um trecho e ouvir só ele', async (p, abrir) => {
  await p.addInitScript(vozFalsa);
  await p.reload();
  await abrir('doc.md', MD);
  await p.evaluate(() => {
    const b = [...document.querySelectorAll('#texto p.bloco')].find((x) => x.textContent.startsWith('Olá'));
    const r = new Range();
    r.setStart(b.firstChild, 0);
    r.setEnd(b.querySelector('strong').firstChild, 5);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
  });
  await p.waitForSelector('#btnSelecao:not([hidden])');
  await p.click('#btnSelecao');
  await p.waitForFunction(() => window.falas.length === 1);
  assert.strictEqual(await p.evaluate(() => window.falas[0].t), 'Olá mundo');
});

caso('botão do fone (Media Session) pausa e retoma a narração', async (p, abrir) => {
  await p.addInitScript(() => {
    window.acoesMidia = {};
    if (navigator.mediaSession) navigator.mediaSession.setActionHandler = (a, fn) => { window.acoesMidia[a] = fn; };
  });
  await p.addInitScript(vozFalsa);
  await p.reload();
  await abrir('doc.md', MD);
  await p.keyboard.press('n');
  await p.waitForFunction(() => document.body.classList.contains('is-narrando'));
  await p.evaluate(() => window.acoesMidia.pause());
  await p.waitForFunction(() => !document.body.classList.contains('is-narrando'));
  await p.evaluate(() => window.acoesMidia.play());
  await p.waitForFunction(() => document.body.classList.contains('is-narrando'));
  assert.strictEqual(await p.evaluate(() => navigator.mediaSession.playbackState), 'playing');
});

caso('abrir por link: ?doc= no endereço e colando o link (servidor local)', async (p) => {
  await p.goto(`${SITE}/index.html?doc=doc-link.md`);
  await p.waitForFunction(() => document.querySelector('#texto').textContent.includes('Veio pela internet.'));
  // O endereço acompanha a parte; com #parte-N, o link abre já nela.
  await p.goto(`${SITE}/index.html?doc=multi.md#parte-3`);
  await p.waitForFunction(() => document.querySelector('.indice .is-atual')?.textContent.includes('Três'));
  await p.keyboard.press('ArrowLeft');
  await p.waitForFunction(() => location.hash === '#parte-2');
  await p.goto(`${SITE}/index.html?doc=doc-link.md`);
  await p.waitForFunction(() => document.querySelector('#texto').textContent.includes('Veio pela internet.'));
  assert((await p.getAttribute('.figura img', 'src')).endsWith('/icone.svg'));
  assert(p.url().includes('?doc='), p.url());
  await p.evaluate((u) => {
    const d = new DataTransfer();
    d.setData('text/plain', u);
    const e = new Event('paste');
    Object.defineProperty(e, 'clipboardData', { value: d });
    window.dispatchEvent(e);
  }, `${SITE}/outro.md`);
  await p.waitForFunction(() => document.querySelector('#texto').textContent.includes('Veio de um link colado.'));
});

caso('recentes: reabre o documento e volta onde parou', async (p, abrir) => {
  await abrir('primeiro.md', secoes(6));
  for (let i = 0; i < 3; i += 1) await p.keyboard.press('ArrowRight');
  await parteAtual(p, 'Seção 4');
  await abrir('segundo.md', '# Outro\n\nOutro texto.\n');
  await p.keyboard.press('a');
  await p.waitForSelector('#recentes:not([hidden])');
  assert((await p.textContent('#listaRecentes')).includes('parou na parte 4 de 6'));
  await p.click('[data-recente^="primeiro.md"]');
  await parteAtual(p, 'Seção 4');
});

caso('marcadores: M marca o trecho e a nota fica salva', async (p, abrir) => {
  await abrir('doc.md', MD);
  await p.keyboard.press('m');
  await p.waitForSelector('.bloco.is-marcado');
  await p.fill('.marcas__nota', 'respirar aqui');
  await p.reload();
  await p.waitForSelector('.cena');
  assert.strictEqual(await p.locator('.bloco.is-marcado').count(), 1);
  assert.strictEqual(await p.inputValue('.marcas__nota'), 'respirar aqui');
  await p.click('.marcas__tirar');
  assert.strictEqual(await p.locator('.bloco.is-marcado').count(), 0);
  assert(await p.isHidden('#cardMarcas'));
});

caso('ensaio: tempo de cada parte, meta e gravação da voz', async (p, abrir) => {
  await abrir('grande.md', secoes(4));
  await p.keyboard.press('g');
  await p.fill('#metaMin', '2');
  await p.check('#chkGravar');
  await p.click('#btnEnsaiar');
  await p.waitForSelector('#regressiva:not([hidden])');
  await p.waitForTimeout(1300);
  await p.keyboard.press('Escape');
  await p.keyboard.press('ArrowRight');
  await parteAtual(p, 'Seção 2');
  await p.waitForTimeout(600);
  await p.keyboard.press('g');
  await p.click('#btnEnsaiar');
  assert.strictEqual(await p.locator('.tabela-ensaio tr').count(), 4, 'cabeçalho, duas partes e a soma');
  const primeira = await p.textContent('.tabela-ensaio tr:nth-child(2)');
  assert(/^01 .*0:0[12]/.test(primeira), primeira);
  await p.waitForSelector('#ensaioAudio audio', { timeout: 8000 });
});

caso('slides em outra janela acompanham o texto (J)', async (p, abrir) => {
  await abrir('aula.pptx', zip(PPTX));
  const [janela] = await Promise.all([p.waitForEvent('popup'), p.keyboard.press('j')]);
  await janela.waitForSelector('.slide-desenho');
  assert((await janela.textContent('#tela')).includes('Abertura'));
  await p.keyboard.press('ArrowRight');
  await janela.waitForFunction(() => document.querySelector('#tela').textContent.includes('Números'));
});

caso('funciona sem internet depois da primeira visita (service worker)', async (p) => {
  await p.goto(`${SITE}/index.html`);
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.reload();
  await p.waitForFunction(() => navigator.serviceWorker.controller);
  await p.context().setOffline(true);
  await p.reload();
  assert.strictEqual(await p.title(), 'Teleprompter Reader');
  assert(await p.isVisible('#btnEscolher'));
  await p.context().setOffline(false);
});

// O texto fora da faixa fica apagado de propósito (é o que guia o olho), então o contraste é medido sem ele.
caso('acessibilidade: nenhum problema sério ou crítico no axe', async (p, abrir) => {
  await p.addScriptTag({ path: require.resolve('axe-core') });
  const checar = async (onde) => {
    const r = await p.evaluate(async () => {
      // Contraste medido no meio da animação de entrada sai errado: termina as animações antes.
      document.getAnimations().forEach((a) => { if (a.effect?.getComputedTiming().iterations !== Infinity) a.finish(); });
      const graves = (rs) => rs.violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
      const tudo = await axe.run(document, { rules: { 'color-contrast': { enabled: false } } });
      const contraste = await axe.run({ exclude: [['#texto']] }, { runOnly: ['color-contrast'] });
      return [...graves(tudo), ...graves(contraste)];
    });
    assert.deepStrictEqual(r, [], `${onde}: ${r.join(' ; ')}`);
  };
  await checar('entrada');
  await abrir('doc.md', MD);
  await checar('leitor');
  await p.keyboard.press('?');
  await checar('atalhos');
  await p.keyboard.press('Escape');
  await p.click('#btnCor');
  await checar('aparência');
  await p.keyboard.press('Escape');
  await p.keyboard.press('g');
  await checar('ensaio');
});

(async () => {
  const site = await servidor();
  SITE = `http://127.0.0.1:${site.address().port}`;
  // Microfone de mentira, para o ensaio gravar sem pedir permissão.
  const microfone = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'];
  let edge;
  try { edge = await chromium.launch({ channel: 'msedge', args: microfone }); } catch { edge = await chromium.launch({ args: microfone }); }
  const navegador = process.argv.includes('firefox')
    ? await firefox.launch({ firefoxUserPrefs: { 'media.navigator.streams.fake': true, 'media.navigator.permission.disabled': true } })
    : edge;
  console.log(`navegador: ${navegador.browserType().name()} ${navegador.version()}`);
  const gerador = await edge.newPage();
  await gerador.setContent('<h1 style="font:600 34px serif">Capítulo um</h1><p style="font:16px serif">Primeiro parágrafo, que termina em pala-<br>vra junta.</p><p style="font:16px serif"># import os</p><h1 style="font:600 34px serif">Capítulo dois</h1><p style="font:16px serif">Segundo capítulo do PDF.</p>');
  const pdf = { tamanho: await gerador.pdf({ format: 'A4' }) };
  // Títulos no tamanho do texto, como no padrão ABNT: só os marcadores do PDF dizem onde estão.
  await gerador.setContent('<h1 style="font:16px serif">1 INTRODUÇÃO</h1><p style="font:16px serif">Texto da introdução.</p><h1 style="font:16px serif;break-before:page">2 MÉTODO</h1><p style="font:16px serif">Texto do método.</p>');
  pdf.marcadores = await gerador.pdf({ format: 'A4', outline: true, tagged: true });
  // PDF escaneado: a página é só uma imagem com texto desenhado, sem texto de verdade.
  await gerador.setContent(`<canvas id="c" width="1240" height="520"></canvas><script>
    const c = document.getElementById('c').getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, 1240, 520); c.fillStyle = '#000';
    c.font = 'bold 72px Arial'; c.fillText('Relatorio escaneado', 60, 130);
    c.font = '40px Arial'; c.fillText('Este documento veio de um scanner', 60, 280); c.fillText('e nao tem texto para copiar.', 60, 345);
  </script>`);
  const imagem = await gerador.$eval('#c', (c) => c.toDataURL('image/png'));
  await gerador.setContent(`<img src="${imagem}" style="width:100%">`);
  pdf.escaneado = await gerador.pdf({ format: 'A4' });
  await gerador.close();
  let falhas = 0;
  // SO=trecho roda só os casos com esse trecho no nome.
  const escolhidos = casos.filter(([nome]) => !process.env.SO || nome.includes(process.env.SO));
  for (const [nome, fn] of escolhidos) {
    // Interface em português: o idioma automático segue o do navegador.
    const p = await navegador.newPage({ viewport: { width: 1440, height: 900 }, locale: 'pt-BR' });
    const erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(PAGINA);
    // espera = false: o arquivo pode ser recusado, então não espera o texto aparecer.
    const abrir = async (nome, conteudo, espera = true) => {
      if (await p.isHidden('#entrada')) await p.keyboard.press('a');
      const antes = await p.textContent('#texto');
      await p.setInputFiles('#arquivo', { name: nome, mimeType: 'application/octet-stream', buffer: Buffer.from(conteudo) });
      if (espera) await p.waitForFunction((a) => document.querySelector('#texto').textContent !== a && document.querySelector('.cena'), antes, { timeout: 60000 });
    };
    try {
      await fn(p, abrir, pdf);
      assert.deepStrictEqual(erros, [], 'erro de JavaScript na página');
      console.log(`ok   ${nome}`);
    } catch (e) {
      falhas += 1;
      const onde = (e.stack || '').split('\n').find((l) => l.includes('rodar.cjs')) || '';
      console.log(`FALHOU ${nome}\n     ${e.message.split('\n')[0]}\n     ${onde.trim()}`);
    }
    await p.close();
  }
  await navegador.close();
  if (navegador !== edge) await edge.close();
  site.close();
  console.log(falhas ? `${falhas} de ${escolhidos.length} falharam` : `todos os ${escolhidos.length} passaram`);
  process.exit(falhas ? 1 : 0);
})();
