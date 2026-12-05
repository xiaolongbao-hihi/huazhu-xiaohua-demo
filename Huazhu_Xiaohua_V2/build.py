from pathlib import Path
R=Path(__file__).resolve().parent
s=(R/'src/index.html').read_text().replace('<link rel="stylesheet" href="style.css">','<style>'+(R/'src/style.css').read_text()+'</style>')
for f in ['booking.js','app.js','data.js','member-context.js','core.js','connected-data.js','care.js','v2.js','care-ui.js']:
 s=s.replace(f'<script src="{f}"></script>','<script>'+(R/'src'/f).read_text().replace('</script','<\\/script')+'</script>')
(R/'dist/Huazhu_Xiaohua_V2.html').write_text(s)
print('Standalone built:',len(s.encode()),'bytes')
