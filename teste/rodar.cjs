// Testa o leitor num navegador de verdade. Uso: npm test (Edge) ou npm run test:firefox.
// Usa o Edge instalado; sem ele, o Chromium do Playwright (npx playwright install chromium).
// No Firefox: npx playwright install firefox. Os PDFs de teste continuam sendo gerados pelo Chromium.
const { chromium, firefox } = require('playwright');
const assert = require('assert');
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
    getVoices: () => [{ name: 'Teste', lang: 'pt-BR', localService: true }],
    speak(u) {
      atual = u;
      window.falas.push({ t: u.text, r: u.rate });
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

(async () => {
  let edge;
  try { edge = await chromium.launch({ channel: 'msedge' }); } catch { edge = await chromium.launch(); }
  const navegador = process.argv.includes('firefox') ? await firefox.launch() : edge;
  console.log(`navegador: ${navegador.browserType().name()} ${navegador.version()}`);
  const gerador = await edge.newPage();
  await gerador.setContent('<h1 style="font:600 34px serif">Capítulo um</h1><p style="font:16px serif">Primeiro parágrafo, que termina em pala-<br>vra junta.</p><p style="font:16px serif"># import os</p><h1 style="font:600 34px serif">Capítulo dois</h1><p style="font:16px serif">Segundo capítulo do PDF.</p>');
  const pdf = { tamanho: await gerador.pdf({ format: 'A4' }) };
  // Títulos no tamanho do texto, como no padrão ABNT: só os marcadores do PDF dizem onde estão.
  await gerador.setContent('<h1 style="font:16px serif">1 INTRODUÇÃO</h1><p style="font:16px serif">Texto da introdução.</p><h1 style="font:16px serif;break-before:page">2 MÉTODO</h1><p style="font:16px serif">Texto do método.</p>');
  pdf.marcadores = await gerador.pdf({ format: 'A4', outline: true, tagged: true });
  await gerador.close();
  let falhas = 0;
  for (const [nome, fn] of casos) {
    const p = await navegador.newPage({ viewport: { width: 1440, height: 900 } });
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
      console.log(`FALHOU ${nome}\n     ${e.message.split('\n')[0]}`);
    }
    await p.close();
  }
  await navegador.close();
  if (navegador !== edge) await edge.close();
  console.log(falhas ? `${falhas} de ${casos.length} falharam` : `todos os ${casos.length} passaram`);
  process.exit(falhas ? 1 : 0);
})();
