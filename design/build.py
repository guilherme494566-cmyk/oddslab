#!/usr/bin/env python3
"""Junta design/rd.src.css + design/pitch.part.css e injeta em index.html (<style id="rd-css">). Só tema escuro."""
import re,sys
P=':root[data-tema="escuro"]'
src=open('design/rd.src.css',encoding='utf-8').read()
pit=open('design/pitch.part.css',encoding='utf-8').read()
tok=src.split('@@TOKENS')[1].split('@@RULES')[0].strip()
rules=src.split('@@RULES')[1]
media=''
if '@@MEDIA' in rules: rules,media=rules.split('@@MEDIA')
def scope(block):
    out=[]
    for m in re.finditer(r'([^{}]+)\{([^{}]*)\}',block):
        sel=[s.strip() for s in m.group(1).split(',') if s.strip()]
        sel=[s for s in sel]
        out.append(','.join((P+' '+s) if not s.startswith(':root') else s for s in sel)+'{'+m.group(2)+'}')
    return '\n'.join(out)
def scope_media(block):
    res=[]
    for m in re.finditer(r'(@media[^{]+)\{((?:[^{}]*\{[^{}]*\})*)\}',block):
        res.append(m.group(1)+'{'+scope(m.group(2))+'}')
    return '\n'.join(res)
css=P+tok+'\n'+scope(rules)+'\n'+scope_media(media)+'\n'+':root[data-tema="claro"] .rd-pitch{display:none}\n'+pit.replace('.rd-pitch','.rd-pitch')
mo=open('design/rd.motion.css',encoding='utf-8').read()+open('design/rd.intro.css',encoding='utf-8').read()
css+='\n'+mo
css=css.replace('\\','\\\\')
h=open('index.html',encoding='utf-8').read()
h=re.sub(r'<style id="rd-css">.*?</style>','<style id="rd-css">'+css+'</style>',h,flags=re.S)
js=open('design/rd.motion.js',encoding='utf-8').read()+'\n'+open('design/rd.intro.js',encoding='utf-8').read()
h=re.sub(r'<script id="rd-motion">.*?</script>','',h,flags=re.S)
h=h.replace('</body>','<script id="rd-motion">'+js+'</script>\n</body>',1) if False else re.sub(r'(</body>)(?![\s\S]*</body>)',lambda m:'<script id="rd-motion">'+js+'</script>\n</body>',h,count=1)
sec=open('design/feat/meu.html',encoding='utf-8').read()
h=re.sub(r'  <section id="pg-meu" hidden>.*?</section>\n\n','',h,flags=re.S)
h=h.replace('  <section id="pg-tools" hidden>',sec+'  <section id="pg-tools" hidden>',1)
h=re.sub(r'<style id="meu-css">.*?</style>\n?','',h,flags=re.S)
h=re.sub(r'<script id="meu-js">.*?</script>\n?','',h,flags=re.S)
add='<style id="meu-css">'+open('design/feat/meu.css',encoding='utf-8').read()+'</style>\n<script id="meu-js">'+open('design/feat/meu.js',encoding='utf-8').read()+'</script>\n'
h=re.sub(r'<style id="why-css">.*?</style>\n?','',h,flags=re.S)
add+='<style id="why-css">'+open('design/feat/why.css',encoding='utf-8').read()+'</style>\n'
h=h.replace('<style id="rd-css">',add+'<style id="rd-css">',1)
open('index.html','w',encoding='utf-8').write(h)
print('ok',len(css))
