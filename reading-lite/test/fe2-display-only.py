"""Construct the exact self-contained FE2 display-only/degraded PDF in a new temporary path."""
from hashlib import sha256
from pathlib import Path
import sys

EXPECTED = 'f6550e9e3393ee3f509d9db6d6bc7697732101e2170d6585a26a3c33ea0e9277'
chars = sorted(set('Display only X'))
pairs = '\n'.join('<%02X> <%04X>' % (ord(c), 0xe123 if c == 'X' else ord(c)) for c in chars)
cmap = ('/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n'
        '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n'
        '/CMapName /LocalDisplay def\n/CMapType 2 def\n1 begincodespacerange\n<00> <FF>\n'
        'endcodespacerange\n%d beginbfchar\n%s\nendbfchar\nendcmap\n'
        'CMapName currentdict /CMap defineresource pop\nend\nend\n' % (len(chars), pairs)).encode()
def stream(b): return b'<< /Length ' + str(len(b)).encode() + b' >>\nstream\n' + b + b'endstream'
objects = [b'<< /Type /Catalog /Pages 2 0 R >>', b'<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
           b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 6 0 R >>',
           b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding /ToUnicode 5 0 R >>',
           stream(cmap), stream(b'BT /F1 12 Tf 40 160 Td (Display only X) Tj ET\n')]
data, offsets = b'%PDF-1.4\n', []
for i, obj in enumerate(objects, 1):
    offsets.append(len(data)); data += f'{i} 0 obj\n'.encode() + obj + b'\nendobj\n'
xref = len(data)
data += b'xref\n0 7\n0000000000 65535 f \n' + b''.join(f'{x:010d} 00000 n \n'.encode() for x in offsets)
data += f'trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n'.encode()
assert len(data) == 1150 and sha256(data).hexdigest() == EXPECTED
if len(sys.argv) != 2: raise SystemExit('one unoccupied output path required')
with Path(sys.argv[1]).open('xb') as out: out.write(data)
print('DISPLAY_ONLY synthetic diagnostic only: 1 page, 1150 bytes, SHA ' + EXPECTED)
