"""Optional visual + text check: python tests/check-pdf.py path/to/pdf/test/outputs"""
from pathlib import Path
import sys
import fitz

root = Path(sys.argv[1])
for name in ['short', 'long', 'preview']:
    doc = fitz.open(root / (name+'.pdf'))
    lang = 'en' if name == 'long' else 'fr'
    label = 'Exported with Trace' if lang == 'en' else 'Exporté avec Trace'
    text = ''
    for i, page in enumerate(doc):
        assert len(page.get_links()) == 1
        link = page.get_links()[0]
        assert link['uri'] == 'https://trace.nurturingravioli64.chatgpt.site/?lang='+lang
        assert page.search_for(label)[0] in link['from']
        assert all(x0 >= 36 and x1 < 560 and y0 > 15 and y1 < 824
                   for x0,y0,x1,y1,*_ in page.get_text('words'))
        text += page.get_text()
        page.get_pixmap(matrix=fitz.Matrix(1.3,1.3)).save(root / f'{name}-{i+1}.png')
    assert '\x00' not in text
    if name == 'short':
        assert 'Évolution des ventes' in text and '31 380 €' in text
    if name == 'long':
        assert '€ ß Й Ψ Ω ✓ ≠ ≤ Δ l’été Œuvre → Café' in text
        for i in range(156):
            assert text.count(f'Entry-{i:03d}') == 1
        assert text.count('X') == 850 and 'tail-marker' in text
    if name == 'preview':
        assert '10 sur 100 000 lignes' in text and '10 sur 200 lignes' in text
    print(name, len(doc), 'pages checked')
