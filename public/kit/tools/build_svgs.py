# Generates kit/svg/*.svg. Run: python3 tools/build_svgs.py
import os
OUT=os.path.join(os.path.dirname(__file__),'..','svg')
def grain(p, op=.18):
    return f'''<pattern id="{p}-grain" width="80" height="80" patternUnits="userSpaceOnUse"><image href="/kit/grain.png" width="80" height="80" opacity="{op*3:.2f}"/></pattern>'''
def w(name, s): open(os.path.join(OUT,name+'.svg'),'w').write(s.strip()+'\n')

# ---------------- keypad phone ----------------
P='kp'
keys=[('1','.,'),('2','abc'),('3','def'),('4','ghi'),('5','jkl'),('6','mno'),('7','pqrs'),('8','tuv'),('9','STOP'),('*',''),('0','+'),('#','')]
kx=[44,104,164]; ky=[262,302,342,382]
kh=''
for i,(n,l) in enumerate(keys):
    x=kx[i%3]; y=ky[i//3]
    if n=='9':
        kh+=f'''<g class="kp-nine"><rect x="{x-6}" y="{y-5}" width="64" height="40" rx="17" fill="#C62828" class="kp-glow" filter="url(#{P}-glow)"/>
<rect x="{x}" y="{y}" width="52" height="32" rx="14" fill="url(#{P}-red)"/><rect x="{x}" y="{y}" width="52" height="32" rx="14" fill="none" stroke="#FF8A80" stroke-opacity=".6"/><path d="M{x+8} {y+4}h36" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>
<text x="{x+18}" y="{y+23}" font-family="Baloo 2,Mukta,sans-serif" font-weight="800" font-size="20" fill="#fff" text-anchor="middle">9</text><text x="{x+38}" y="{y+21}" font-family="Mukta,sans-serif" font-weight="700" font-size="7.5" fill="#FFE3E0" text-anchor="middle" letter-spacing=".4">STOP</text></g>'''
    else:
        kh+=f'''<g><rect x="{x}" y="{y+2}" width="52" height="32" rx="14" fill="#0A1326"/><rect x="{x}" y="{y}" width="52" height="32" rx="14" fill="url(#{P}-key)"/><path d="M{x+8} {y+3.5}h36" stroke="#fff" stroke-opacity=".18" stroke-width="1.5" stroke-linecap="round"/><text x="{x+18 if l else x+26}" y="{y+22}" font-family="Baloo 2,Mukta,sans-serif" font-weight="700" font-size="17" fill="#FFFDF8" text-anchor="middle">{n}</text>{f'<text x="{x+37}" y="{y+21}" font-family="Mukta,sans-serif" font-weight="600" font-size="8" fill="#9FB0D3" text-anchor="middle">{l}</text>' if l else ''}</g>'''
w('keypad-phone',f'''
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 470" fill="none">
<defs>
<linearGradient id="{P}-body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2A3A60"/><stop offset=".55" stop-color="#17244A"/><stop offset="1" stop-color="#0B142C"/></linearGradient>
<linearGradient id="{P}-rim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5A6E9C"/><stop offset=".5" stop-color="#22325A"/><stop offset="1" stop-color="#3D5080"/></linearGradient>
<linearGradient id="{P}-key" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F4170"/><stop offset="1" stop-color="#1B2950"/></linearGradient>
<linearGradient id="{P}-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EF5350"/><stop offset=".6" stop-color="#C62828"/><stop offset="1" stop-color="#961B1B"/></linearGradient>
<linearGradient id="{P}-scr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6DC"/><stop offset="1" stop-color="#FFE7A8"/></linearGradient>
<radialGradient id="{P}-shine" cx=".3" cy=".1" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient>
<filter color-interpolation-filters="sRGB" id="{P}-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
<filter color-interpolation-filters="sRGB" id="{P}-blur" x="-20%" y="-10%" width="140%" height="120%"><feGaussianBlur stdDeviation="14"/></filter>
{grain(P,.22)}
<style>.kp-glow{{animation:kp-glow 2.2s ease-in-out infinite}}@keyframes kp-glow{{0%,100%{{opacity:.25}}50%{{opacity:.8}}}}.kp-ping{{transform-box:fill-box;transform-origin:center;animation:kp-ping 1.6s cubic-bezier(.22,1,.36,1) infinite}}@keyframes kp-ping{{from{{transform:scale(.8);opacity:.55}}to{{transform:scale(1.3);opacity:0}}}}</style>
</defs>
<ellipse cx="130" cy="455" rx="88" ry="10" fill="#14213D" opacity=".18"/>
<rect x="26" y="34" width="208" height="420" rx="50" fill="#14213D" opacity=".35" filter="url(#{P}-blur)"/>
<rect x="18" y="10" width="224" height="440" rx="52" fill="url(#{P}-rim)"/>
<rect x="22" y="14" width="216" height="432" rx="48" fill="url(#{P}-body)"/>
<rect x="22" y="14" width="216" height="432" rx="48" fill="url(#{P}-grain)"/>
<rect x="22" y="14" width="216" height="432" rx="48" fill="url(#{P}-shine)"/>
<rect x="104" y="30" width="52" height="6" rx="3" fill="#0A1326"/><g fill="#3D5080"><circle cx="112" cy="33" r="1"/><circle cx="120" cy="33" r="1"/><circle cx="128" cy="33" r="1"/><circle cx="136" cy="33" r="1"/><circle cx="144" cy="33" r="1"/></g>
<text x="130" y="54" font-family="Baloo 2,sans-serif" font-weight="700" font-size="10" fill="#9FB0D3" text-anchor="middle" letter-spacing="3">SAHARA</text>
<rect x="40" y="64" width="180" height="128" rx="14" fill="#0A1326"/>
<rect x="46" y="70" width="168" height="116" rx="10" fill="url(#{P}-scr)"/>
<g font-family="Mukta,sans-serif" fill="#14213D">
<path d="M54 80h8M54 83h6M54 86h4" stroke="#14213D" stroke-width="1.6" stroke-linecap="round"/>
<text x="206" y="85" font-size="9" font-weight="700" text-anchor="end">7:30</text>
<rect x="176" y="78" width="12" height="7" rx="1.5" stroke="#14213D" stroke-width="1.2"/><rect x="178" y="80" width="7" height="3" fill="#0F7B4F"/>
<circle cx="76" cy="122" r="17" fill="#0F7B4F"/><circle cx="76" cy="122" r="22" fill="none" stroke="#0F7B4F" stroke-width="2" class="kp-ping"/>
<path d="M69 116c0 7 6 13 13 13l3-3-4-3-2 2c-2-1-4-3-5-5l2-2-3-4z" fill="#FFFDF8"/>
<text x="102" y="116" font-size="15" font-weight="800" font-family="Baloo 2,Mukta,sans-serif">सहारा</text>
<text x="102" y="130" font-size="10" font-weight="600" fill="#3A4664">Sahara calling…</text>
<rect x="56" y="150" width="148" height="26" rx="8" fill="#14213D" fill-opacity=".08"/>
<text x="66" y="167" font-size="10" font-weight="600">Press</text><rect x="95" y="156" width="15" height="14" rx="4" fill="#C62828"/><text x="102.5" y="167" font-size="10" font-weight="800" fill="#fff" text-anchor="middle">9</text><text x="116" y="167" font-size="10" font-weight="600">to stop anytime</text>
</g>
<rect x="88" y="204" width="84" height="46" rx="23" fill="#0A1326"/><rect x="90" y="202" width="80" height="44" rx="22" fill="url(#{P}-key)"/><rect x="116" y="213" width="28" height="22" rx="10" fill="#22325A" stroke="#3D5080"/>
<path d="M130 207v3M130 238v3M95 224h3M162 224h3" stroke="#9FB0D3" stroke-width="1.6" stroke-linecap="round"/>
<rect x="38" y="208" width="42" height="30" rx="14" fill="#0F7B4F"/><path d="M52 216c0 6 5 11 11 11l3-3-4-3-2 2c-2-1-3-2-4-4l2-2-3-4z" fill="#fff"/>
<rect x="180" y="208" width="42" height="30" rx="14" fill="#7A1A1A"/><path d="M191 226c6-6 14-6 20 0l-2 3-4-1v-3c-3-1-5-1-8 0v3l-4 1z" fill="#fff"/>
{kh}
<circle cx="130" cy="430" r="2" fill="#3D5080"/>
</svg>''')

# ---------------- smartphone in call ----------------
P='sp'
w('smartphone-call',f'''
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 500" fill="none">
<defs>
<linearGradient id="{P}-scr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0F7B4F"/><stop offset=".55" stop-color="#0B5E3D"/><stop offset="1" stop-color="#14213D"/></linearGradient>
<linearGradient id="{P}-frame" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E8E1D2"/><stop offset=".5" stop-color="#B9B0A0"/><stop offset="1" stop-color="#8F8778"/></linearGradient>
<radialGradient id="{P}-halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#F6C343" stop-opacity=".55"/><stop offset="1" stop-color="#F6C343" stop-opacity="0"/></radialGradient>
<filter color-interpolation-filters="sRGB" id="{P}-blur" x="-20%" y="-10%" width="140%" height="120%"><feGaussianBlur stdDeviation="16"/></filter>
<clipPath id="{P}-clip"><rect x="24" y="22" width="212" height="456" rx="36"/></clipPath>
{grain(P,.14)}
<style>.sp-bar{{transform-box:fill-box;transform-origin:center;animation:sp-bar 1s ease-in-out infinite alternate}}@keyframes sp-bar{{from{{transform:scaleY(.15)}}to{{transform:scaleY(1)}}}}.sp-ping{{transform-box:fill-box;transform-origin:center;animation:sp-ping 2s cubic-bezier(.22,1,.36,1) infinite}}@keyframes sp-ping{{from{{transform:scale(.95);opacity:.6}}to{{transform:scale(1.35);opacity:0}}}}</style>
</defs>
<rect x="22" y="36" width="216" height="460" rx="46" fill="#14213D" opacity=".3" filter="url(#{P}-blur)"/><g><rect x="14" y="12" width="232" height="476" rx="46" fill="url(#{P}-frame)"/><rect x="19" y="17" width="222" height="466" rx="41" fill="#0B0F1A"/></g>
<g clip-path="url(#{P}-clip)">
<rect x="24" y="22" width="212" height="456" fill="url(#{P}-scr)"/>
<rect x="24" y="22" width="212" height="456" fill="url(#{P}-grain)"/>
<circle cx="130" cy="150" r="90" fill="url(#{P}-halo)"/>
<path d="M24 400c60-30 150-30 212 0v78H24z" fill="#0B142C" opacity=".55"/>
</g>
<rect x="100" y="30" width="60" height="18" rx="9" fill="#0B0F1A"/>
<g font-family="Mukta,sans-serif" fill="#FFFDF8">
<text x="44" y="44" font-size="11" font-weight="700">7:30</text>
<circle cx="130" cy="150" r="46" fill="#F6C343"/><circle cx="130" cy="150" r="52" fill="none" stroke="#F6C343" stroke-width="2" class="sp-ping"/>
<text x="130" y="166" font-family="Baloo 2,Mukta,sans-serif" font-weight="800" font-size="44" fill="#14213D" text-anchor="middle">स</text>
<text x="130" y="230" font-family="Baloo 2,Mukta,sans-serif" font-weight="700" font-size="24" text-anchor="middle">Sahara</text>
<text x="130" y="252" font-size="12.5" text-anchor="middle" fill-opacity=".8">Morning exercise, 02:14</text>
<g fill="#FFFDF8">{''.join(f'<rect class="sp-bar" style="animation-duration:{.9+(i%5)*.13:.2f}s;animation-delay:-{(i*.17)%1:.2f}s" x="{62+i*7}" y="{273}" width="4" height="34" rx="2" opacity="{.55+.45*(h/34):.2f}"/>' for i,h in enumerate([6,12,20,30,18,26,34,22,14,28,32,16,10,24,18,8,12,6,4]))}</g>
<g transform="translate(0 330)">
<circle cx="74" cy="22" r="22" fill="#FFFDF8" fill-opacity=".14"/><path d="M70 14a4 4 0 018 0v8a4 4 0 01-8 0zM65 21a9 9 0 0018 0M74 30v4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
<circle cx="130" cy="22" r="22" fill="#FFFDF8" fill-opacity=".14"/>{''.join(f'<circle cx="{122+(k%3)*8}" cy="{14+(k//3)*8}" r="2" fill="#fff"/>' for k in range(9))}
<circle cx="186" cy="22" r="22" fill="#FFFDF8" fill-opacity=".14"/><path d="M178 18h4l6-5v18l-6-5h-4zM192 17c2 3 2 7 0 10M196 14c4 5 4 11 0 16" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
<text x="74" y="62" font-size="10" text-anchor="middle" fill-opacity=".75">mute</text><text x="130" y="62" font-size="10" text-anchor="middle" fill-opacity=".75">keypad</text><text x="186" y="62" font-size="10" text-anchor="middle" fill-opacity=".75">speaker</text>
</g>
<circle cx="130" cy="438" r="26" fill="#C62828"/><path d="M116 440c8-8 20-8 28 0l-3 4-5-1v-4c-4-1-8-1-12 0v4l-5 1z" fill="#fff"/>
</g>
<rect x="98" y="470" width="64" height="4" rx="2" fill="#FFFDF8" fill-opacity=".5"/>
</svg>''')

# ---------------- elder couple stretching ----------------
P='ec'
w('elder-couple',f'''
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 460" fill="none">
<defs>
<radialGradient id="{P}-sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE7A8"/><stop offset=".7" stop-color="#FFEFD3"/><stop offset="1" stop-color="#FFEFD3" stop-opacity="0"/></radialGradient>
<linearGradient id="{P}-saree" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#138A5A"/><stop offset="1" stop-color="#0B5E3D"/></linearGradient>
<linearGradient id="{P}-kurta" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF8"/><stop offset="1" stop-color="#EDE3CF"/></linearGradient>
<linearGradient id="{P}-vest" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2B3B63"/><stop offset="1" stop-color="#14213D"/></linearGradient>
<pattern id="{P}-rug" width="28" height="14" patternUnits="userSpaceOnUse"><rect width="28" height="14" fill="#E9B949"/><path d="M0 7l7-5 7 5-7 5zM14 7l7-5 7 5-7 5z" fill="#C62828" opacity=".55"/><circle cx="7" cy="7" r="1.6" fill="#FFFDF8"/><circle cx="21" cy="7" r="1.6" fill="#14213D"/></pattern>
<pattern id="{P}-border" width="12" height="8" patternUnits="userSpaceOnUse"><rect width="12" height="8" fill="#F6C343"/><path d="M0 8l6-6 6 6" stroke="#B8860B" stroke-width="1.2" fill="none"/></pattern>
{grain(P,.2)}
<style>.ec-arc{{animation:ec-arc 1.6s linear infinite}}@keyframes ec-arc{{to{{stroke-dashoffset:-26}}}}.ec-w{{transform-box:view-box;transform-origin:208px 392px;animation:ec-sway 5s ease-in-out infinite}}.ec-m{{transform-box:view-box;transform-origin:379px 392px;animation:ec-sway 5s ease-in-out infinite reverse}}@keyframes ec-sway{{0%,100%{{transform:rotate(0)}}50%{{transform:rotate(1.4deg)}}}}</style>
</defs>
<circle cx="280" cy="200" r="190" fill="url(#{P}-sun)"/>
<g stroke="#F6C343" stroke-width="3" stroke-linecap="round" opacity=".55"><path d="M280 18v22M150 70l14 16M410 70l-14 16M96 196h22M442 196h22"/></g>
<path d="M60 404c60-14 380-14 440 0l-14 30H74z" fill="#14213D" opacity=".08"/>
<path d="M90 392h380l20 32H70z" fill="url(#{P}-rug)"/><path d="M90 392h380l3 6H87z M70 418h420l4 6H66z" fill="#C62828"/>
<g id="{P}-woman" class="ec-w">
<!-- arms raised overhead (namaste stretch) -->
<path d="M178 212c-14-40-20-82-6-120" stroke="#A9683F" stroke-width="17" stroke-linecap="round"/>
<path d="M238 212c14-40 18-84 0-120" stroke="#B97A56" stroke-width="17" stroke-linecap="round"/>
<path d="M170 96c6-14 20-22 34-20 14-2 26 4 36 18-10 0-20-2-30-8-12 6-26 10-40 10z" fill="#B97A56"/>
<path d="M196 88l12-14 10 14-10 6z" fill="#A9683F"/>
<g stroke="#F6C343" stroke-width="3"><path d="M175 120l14 3M231 120l-14 3"/></g>
<!-- body / saree -->
<path d="M176 214c6-20 18-30 32-30s26 10 32 30l18 178H160z" fill="url(#{P}-saree)"/>
<path d="M240 214c-30 22-52 60-58 100l-22 78h22c10-40 30-96 72-130z" fill="#0B5E3D" opacity=".5"/>
<path d="M232 196c-22 30-46 70-52 110-4 28-12 60-20 86" stroke="url(#{P}-border)" stroke-width="10"/>
<path d="M160 386h98" stroke="url(#{P}-border)" stroke-width="10"/>
<path d="M186 200c8 8 36 8 44 0" stroke="#C62828" stroke-width="4" stroke-linecap="round"/>
<!-- head -->
<rect x="200" y="166" width="16" height="22" rx="6" fill="#A9683F"/>
<ellipse cx="208" cy="150" rx="25" ry="28" fill="#B97A56"/>
<path d="M183 146c0-20 12-30 25-30s25 10 25 30c-4-10-12-16-25-16s-20 6-25 16z" fill="#D9D4CC"/>
<circle cx="208" cy="112" r="11" fill="#C9C3BA"/><path d="M200 108c5-3 11-3 16 0" stroke="#A9A39A" stroke-width="2"/>
<circle cx="208" cy="141" r="2.6" fill="#C62828"/>
<path d="M197 154q4 3 8 0M211 154q4 3 8 0" stroke="#3A2418" stroke-width="2" stroke-linecap="round"/>
<path d="M201 166q7 5 14 0" stroke="#7A3A28" stroke-width="2.2" stroke-linecap="round"/>
<circle cx="184" cy="156" r="3" fill="#F6C343"/><circle cx="232" cy="156" r="3" fill="#F6C343"/>
<path d="M186 160c-2 6 0 12 6 14" stroke="#A9683F" stroke-width="2" opacity=".5"/>
<!-- feet -->
<path d="M176 392h22l4 8h-30zM218 392h22l6 8h-30z" fill="#A9683F"/>
</g>
<g id="{P}-man" class="ec-m">
<!-- side stretch: left arm overhead, right hand on hip -->
<path d="M350 214c-20-30-36-64-44-104" stroke="#9E6444" stroke-width="18" stroke-linecap="round"/>
<path d="M300 112c-4-10 0-20 8-22 8 0 12 8 10 16z" fill="#9E6444"/>
<path d="M404 218c22 14 30 36 16 56-8 10-22 10-30 4" stroke="#9E6444" stroke-width="17" stroke-linecap="round"/>
<!-- legs: pyjama -->
<path d="M346 300h30l-2 92h-22zM378 300h30l4 92h-22z" fill="#FFFDF8"/><path d="M346 300h62l-2 14h-58z" fill="#E7DCC6"/>
<!-- kurta -->
<path d="M346 216c4-18 18-28 32-28s30 10 34 28l8 104h-82z" fill="url(#{P}-kurta)"/>
<path d="M352 216c4-14 14-24 26-26s26 8 30 26l-6 50c-16 6-32 6-46 0z" fill="url(#{P}-vest)"/>
<path d="M379 192v80" stroke="#F6C343" stroke-width="2"/><g fill="#F6C343"><circle cx="379" cy="214" r="2.2"/><circle cx="379" cy="232" r="2.2"/><circle cx="379" cy="250" r="2.2"/></g>
<path d="M360 224h10M388 224h10" stroke="#3A4C7A" stroke-width="3" stroke-linecap="round"/>
<!-- head -->
<rect x="371" y="168" width="16" height="22" rx="6" fill="#8E5A3C"/>
<ellipse cx="379" cy="148" rx="25" ry="28" fill="#9E6444"/>
<path d="M354 144c0-16 10-28 25-28 16 0 25 12 25 28-4-6-8-10-12-12-6 4-18 6-30 4-4 2-6 4-8 8z" fill="#E8E4DD"/>
<ellipse cx="353" cy="150" rx="4" ry="7" fill="#8E5A3C"/><ellipse cx="405" cy="150" rx="4" ry="7" fill="#8E5A3C"/>
<g stroke="#14213D" stroke-width="2.2"><circle cx="369" cy="150" r="8" fill="#FFFDF8" fill-opacity=".25"/><circle cx="390" cy="150" r="8" fill="#FFFDF8" fill-opacity=".25"/><path d="M377 150h5M361 148l-7-2M398 148l7-2"/></g>
<path d="M366 151q3 2 6 0M387 151q3 2 6 0" stroke="#2A160E" stroke-width="1.8" stroke-linecap="round"/>
<path d="M366 164c4-4 9-4 13-1 4-3 9-3 13 1-4 3-9 4-13 2-4 2-9 1-13-2z" fill="#E8E4DD"/>
<path d="M372 170q7 4 14 0" stroke="#5A2C1E" stroke-width="2" stroke-linecap="round"/>
<!-- feet -->
<path d="M350 392h24l4 8h-32zM388 392h24l6 8h-32z" fill="#8E5A3C"/><path d="M346 396h32M384 396h34" stroke="#7A1A1A" stroke-width="3"/>
</g>
<!-- motion arcs (draw-on) -->
<g stroke="#0F7B4F" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 9" opacity=".7">
<path class="ec-arc" d="M148 92c-12-26-2-50 22-62"/><path class="ec-arc" d="M282 98c-6-30 8-52 34-58"/>
</g>
<!-- counted numerals -->
<g font-family="Baloo 2,Mukta,sans-serif" font-weight="800" fill="#14213D">
<g transform="translate(470 120)"><circle r="26" fill="#F6C343"/><text y="11" font-size="30" text-anchor="middle">३</text></g>
<g transform="translate(90 250)" opacity=".85"><circle r="20" fill="#FFFDF8" stroke="#EBDDC2" stroke-width="2"/><text y="8" font-size="22" text-anchor="middle" fill="#0F7B4F">२</text></g>
</g>
<rect x="0" y="0" width="560" height="460" fill="url(#{P}-grain)" opacity=".55"/>
</svg>''')

# ---------------- family member reading WhatsApp ----------------
P='fw'
w('family-whatsapp',f'''
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 440" fill="none">
<defs>
<linearGradient id="{P}-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6C343"/><stop offset="1" stop-color="#E9A91C"/></linearGradient>
<filter color-interpolation-filters="sRGB" id="{P}-sh" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#14213D" flood-opacity=".22"/></filter>
{grain(P,.2)}
<style>.fw-float{{animation:fw-f 5s ease-in-out infinite}}.fw-heart{{animation:fw-h 3s ease-in-out infinite}}@keyframes fw-f{{50%{{transform:translateY(-6px)}}}}@keyframes fw-h{{0%,100%{{transform:translateY(0) scale(1)}}12%{{transform:translateY(-6px) scale(1.12)}}24%{{transform:translateY(-10px) scale(1)}}}}</style>
</defs>
<path d="M40 340c0-150 110-290 260-290s190 120 190 220-60 150-200 150H80c-26 0-40-40-40-80z" fill="#FFEFD3"/>
<!-- city window -->
<rect x="330" y="70" width="130" height="150" rx="10" fill="#E9F7EF" stroke="#14213D" stroke-width="3"/>
<path d="M395 70v150M330 145h130" stroke="#14213D" stroke-width="3"/>
<g fill="#14213D" opacity=".18"><rect x="342" y="160" width="18" height="60"/><rect x="364" y="176" width="22" height="44"/><rect x="406" y="150" width="16" height="70"/><rect x="426" y="168" width="24" height="52"/></g>
<!-- desk -->
<path d="M60 330h420v16H60z" fill="#14213D"/><path d="M90 346h12v80H90zM438 346h12v80h-12z" fill="#22325A"/>
<rect x="390" y="300" width="40" height="30" rx="4" fill="#C62828"/><path d="M430 308c12 0 12 16 0 16" stroke="#C62828" stroke-width="5"/><path d="M402 290c-4-8 4-10 0-18M416 290c-4-8 4-10 0-18" stroke="#3A4664" stroke-width="2" stroke-linecap="round" opacity=".5"/>
<rect x="100" y="250" width="120" height="80" rx="8" fill="#22325A"/><rect x="106" y="256" width="108" height="66" rx="4" fill="#3A4C7A"/><path d="M80 330h160l-10-8H90z" fill="#2B3B63"/>
<!-- person -->
<path d="M230 330c0-70 30-110 70-110s70 40 70 110z" fill="url(#{P}-top)"/>
<path d="M276 226l24 36 24-36" stroke="#C99418" stroke-width="3" fill="none"/>
<rect x="290" y="190" width="20" height="34" rx="8" fill="#8E5A3C"/>
<ellipse cx="300" cy="166" rx="34" ry="38" fill="#A9683F"/>
<path d="M264 168c-6-40 18-62 40-62 30 0 46 24 40 60-6-18-20-30-40-32-14 8-26 18-40 34z" fill="#1B1210"/>
<path d="M340 150c14 20 14 60-4 82-4-24 0-50 4-82z" fill="#1B1210"/>
<path d="M286 172q5 3 10 0M308 172q5 3 10 0" stroke="#1B1210" stroke-width="2.4" stroke-linecap="round"/>
<path d="M290 188q12 10 24 0" stroke="#6B2E1F" stroke-width="2.6" stroke-linecap="round"/>
<circle cx="268" cy="178" r="3.5" fill="#F6C343"/>
<!-- arms holding phone -->
<path d="M262 290c14-30 28-50 52-58" stroke="#A9683F" stroke-width="18" stroke-linecap="round"/>
<path d="M340 292c-8-24-14-40-26-52" stroke="#8E5A3C" stroke-width="18" stroke-linecap="round"/>
<g transform="rotate(-8 312 236)"><rect x="294" y="204" width="38" height="66" rx="8" fill="#14213D"/><rect x="298" y="210" width="30" height="54" rx="4" fill="#0F7B4F"/><rect x="301" y="216" width="20" height="8" rx="3" fill="#D9FDD3"/><rect x="305" y="228" width="20" height="8" rx="3" fill="#FFFDF8"/><rect x="301" y="240" width="16" height="8" rx="3" fill="#D9FDD3"/></g>
<!-- floating whatsapp report -->
<g filter="url(#{P}-sh)">
<g class="fw-float">
<path d="M60 70h200a14 14 0 0114 14v62a14 14 0 01-14 14H86l-14 12v-12h-12a14 14 0 01-14-14V84a14 14 0 0114-14z" fill="#D9FDD3"/>
<text x="64" y="96" font-family="Mukta,sans-serif" font-size="13" font-weight="700" fill="#111B21">Papa finished today's session</text>
<text x="64" y="116" font-family="Mukta,sans-serif" font-size="12" fill="#111B21">12 min, 8 stretches, felt "achha" 🙂</text>
<g transform="translate(64 128)"><rect width="150" height="6" rx="3" fill="#0F7B4F" opacity=".2"/><rect width="118" height="6" rx="3" fill="#0F7B4F"/></g>
<text x="236" y="152" font-family="Mukta,sans-serif" font-size="10" fill="#667781" text-anchor="end">7:44</text>
<g transform="translate(240 143)" fill="none" stroke="#53BDEB" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6l3.2 3.2L11 2"/><path d="M6.2 9.2L7 10l7.5-8"/></g>
</g></g>
<g transform="translate(420 260)"><g class="fw-heart"><circle r="20" fill="#C62828"/><path d="M0 8l-9-9a5 5 0 017-7l2 2 2-2a5 5 0 017 7z" fill="#fff"/></g></g>
<rect width="520" height="440" fill="url(#{P}-grain)" opacity=".5"/>
</svg>''')

# ---------------- morning window ----------------
P='mw'
jaali=''.join(f'<circle cx="{x}" cy="{y}" r="9" fill="none" stroke="#7A4E21" stroke-width="2.2"/>' for x in range(150,341,18) for y in range(118,330,18))
w('morning-window',f'''
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 460" fill="none">
<defs>
<linearGradient id="{P}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC970"/><stop offset=".6" stop-color="#FFE7A8"/><stop offset="1" stop-color="#FFF6E4"/></linearGradient>
<linearGradient id="{P}-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3D9A4"/><stop offset="1" stop-color="#E8C383"/></linearGradient>
<linearGradient id="{P}-beam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF3C4" stop-opacity=".75"/><stop offset="1" stop-color="#FFF3C4" stop-opacity="0"/></linearGradient>
<linearGradient id="{P}-brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#B8860B"/><stop offset=".45" stop-color="#F6C343"/><stop offset="1" stop-color="#A0700A"/></linearGradient>
<clipPath id="{P}-arch"><path d="M140 340V170c0-62 52-104 110-104s110 42 110 104v170z"/></clipPath>
{grain(P,.22)}
<style>.mw-sun{{animation:mw-sun 14s ease-in-out infinite}}@keyframes mw-sun{{0%,100%{{transform:translateY(10px)}}50%{{transform:translateY(-18px)}}}}.mw-steam{{opacity:0;animation:mw-st 3s ease-out infinite}}@keyframes mw-st{{0%{{opacity:0;transform:translateY(4px)}}40%{{opacity:.9}}100%{{opacity:0;transform:translateY(-8px)}}}}</style>
</defs>
<rect width="520" height="460" fill="url(#{P}-wall)"/>
<g clip-path="url(#{P}-arch)">
<rect x="130" y="60" width="240" height="290" fill="url(#{P}-sky)"/>
<g class="mw-sun"><circle cx="290" cy="240" r="70" fill="#F6C343" opacity=".2"/><circle cx="290" cy="240" r="44" fill="#F6C343"/></g>
<path d="M130 290c40-20 70-16 100-4s60 14 90-4 50-10 60-6v64H130z" fill="#E9A91C" opacity=".45"/>
<path d="M130 312h240v40H130z" fill="#C99418" opacity=".5"/>
<path d="M170 300v-26M164 282l6-8 6 8M186 304v-36M178 280l8-12 8 12" stroke="#7A4E21" stroke-width="3"/>
<path d="M198 150c4-3 8-3 12 0 4-3 8-3 12 0M230 132c3-2 6-2 9 0 3-2 6-2 9 0" stroke="#3A4664" stroke-width="2" stroke-linecap="round"/>
<g opacity=".35">{jaali}</g>
</g>
<path d="M140 340V170c0-62 52-104 110-104s110 42 110 104v170" stroke="#7A4E21" stroke-width="14"/>
<path d="M132 340V170c0-68 56-114 118-114s118 46 118 114v170" stroke="#5C3A16" stroke-width="3"/>
<path d="M250 66v274" stroke="#7A4E21" stroke-width="6"/>
<!-- light beam onto floor -->
<path d="M150 340l-90 120h320l-30-120z" fill="url(#{P}-beam)" opacity=".7"/>
<!-- curtain -->
<path d="M96 40c20 0 40 0 56 4-4 60 4 140 16 220-20 50-40 90-80 110z" fill="#C62828"/><path d="M110 46c-2 90 4 190 22 284M128 48c0 80 10 170 26 240" stroke="#8E1515" stroke-width="3" opacity=".6"/>
<path d="M84 34h352" stroke="#5C3A16" stroke-width="6" stroke-linecap="round"/>
<!-- sill -->
<path d="M118 340h264l12 18H106z" fill="#9A6A33"/><path d="M106 358h288v8H106z" fill="#7A4E21"/>
<!-- tulsi pot -->
<g transform="translate(176 270)"><path d="M0 52l6 18h40l6-18z" fill="#C2552D"/><path d="M-4 46h60v8H-4z" fill="#A9431F"/><path d="M8 58h36" stroke="#F6C343" stroke-width="3" stroke-dasharray="4 4"/>
<g fill="#2E8B57"><path d="M26 46c0-20-2-34 0-44"/><ellipse cx="14" cy="18" rx="10" ry="5" transform="rotate(-30 14 18)"/><ellipse cx="38" cy="14" rx="10" ry="5" transform="rotate(30 38 14)"/><ellipse cx="20" cy="34" rx="9" ry="4.5" transform="rotate(-20 20 34)"/><ellipse cx="34" cy="30" rx="9" ry="4.5" transform="rotate(25 34 30)"/><ellipse cx="26" cy="2" rx="6" ry="9"/></g>
<path d="M26 46V4" stroke="#1F6B42" stroke-width="2.5"/></g>
<!-- brass lota -->
<g transform="translate(286 290)"><ellipse cx="22" cy="12" rx="12" ry="4" fill="#A0700A"/><path d="M14 12c-2 6-14 10-14 24 0 10 10 14 22 14s22-4 22-14c0-14-12-18-14-24z" fill="url(#{P}-brass)"/><path d="M8 30c8 4 20 4 28 0" stroke="#FFF3C4" stroke-width="2" opacity=".6"/></g>
<!-- steel chai glass with steam -->
<g transform="translate(336 296)"><path d="M0 4h26l-3 40H3z" fill="#D7DCE4"/><path d="M2 14h22l-2 30H4z" fill="#C9874A"/><path d="M5 6v36" stroke="#fff" stroke-width="2" opacity=".7"/>
<g stroke="#FFFDF8" stroke-width="3" stroke-linecap="round" opacity=".8"><path class="mw-steam" d="M8 -4c-4-8 4-10 0-18"/><path class="mw-steam" style="animation-delay:1.2s" d="M18 -6c-4-8 4-10 0-18"/></g></g>
<!-- keypad phone on sill -->
<g transform="translate(230 318) rotate(-6)"><rect width="34" height="22" rx="6" fill="#14213D"/><rect x="4" y="4" width="14" height="8" rx="2" fill="#FFE7A8"/><circle cx="26" cy="8" r="3" fill="#C62828"/></g>
<!-- rangoli on floor -->
<g transform="translate(400 420)" opacity=".9"><ellipse rx="70" ry="22" fill="#FFFDF8" opacity=".55"/><ellipse rx="52" ry="16" fill="none" stroke="#C62828" stroke-width="4"/><ellipse rx="34" ry="10" fill="none" stroke="#0F7B4F" stroke-width="4"/><ellipse rx="16" ry="5" fill="#F6C343"/></g>
<rect width="520" height="460" fill="url(#{P}-grain)" opacity=".6"/>
</svg>''')

# ---------------- devanagari numerals ----------------
w('deva-numerals','''
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 160" fill="none">
<g font-family="Baloo 2,Mukta,Noto Sans Devanagari,sans-serif" font-weight="800" text-anchor="middle">
<g transform="translate(70 80)"><circle r="56" fill="#F6C343"/><circle r="56" fill="none" stroke="#14213D" stroke-width="2" stroke-dasharray="2 7"/><text y="30" font-size="88" fill="#14213D">१</text><text x="40" y="-34" font-size="16" font-family="Mukta,sans-serif" fill="#14213D" opacity=".6">1</text></g>
<g transform="translate(210 80)"><circle r="56" fill="#0F7B4F"/><text y="30" font-size="88" fill="#FFFDF8">२</text><text x="40" y="-34" font-size="16" font-family="Mukta,sans-serif" fill="#FFFDF8" opacity=".7">2</text></g>
<g transform="translate(350 80)"><circle r="56" fill="#14213D"/><circle r="64" fill="none" stroke="#F6C343" stroke-width="3" stroke-dasharray="1 10" stroke-linecap="round"/><text y="30" font-size="88" fill="#F6C343">३</text><text x="40" y="-34" font-size="16" font-family="Mukta,sans-serif" fill="#F6C343" opacity=".7">3</text></g>
</g>
<path d="M126 80h28M266 80h28" stroke="#14213D" stroke-width="3" stroke-linecap="round" stroke-dasharray="3 7" opacity=".5"/>
</svg>''')

w('wa-ticks','''
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 17 11" fill="none" stroke="#53BDEB" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6l3.2 3.2L11 2"/><path d="M6.2 9.2L7 10l7.5-8"/></svg>''')

w('temple-bell','''
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
<defs><linearGradient id="tb-g" x1="0" x2="1"><stop offset="0" stop-color="#B8860B"/><stop offset=".45" stop-color="#F6C343"/><stop offset="1" stop-color="#9A6A0A"/></linearGradient></defs>
<path d="M32 2v8" stroke="#7A4E21" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="12" r="4" fill="url(#tb-g)"/>
<style>.tb-swing{transform-box:view-box;transform-origin:32px 12px;animation:tb-s 3s ease-in-out infinite}@keyframes tb-s{0%,60%,100%{transform:rotate(0)}10%{transform:rotate(9deg)}25%{transform:rotate(-7deg)}40%{transform:rotate(4deg)}50%{transform:rotate(-1deg)}}</style><g class="tb-swing">
<path d="M20 44c0-14 2-28 12-28s12 14 12 28z" fill="url(#tb-g)"/><path d="M14 44h36a3 3 0 010 6H14a3 3 0 010-6z" fill="#B8860B"/><circle cx="32" cy="54" r="4" fill="#7A4E21"/><path d="M26 22c-2 6-2 14-2 20" stroke="#FFF3C4" stroke-width="2" stroke-linecap="round" opacity=".7"/></g>
</svg>''')

w('diya','''
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
<defs><radialGradient id="dy-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#F6C343" stop-opacity=".6"/><stop offset="1" stop-color="#F6C343" stop-opacity="0"/></radialGradient>
<linearGradient id="dy-f" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#E65100"/><stop offset=".5" stop-color="#F6C343"/><stop offset="1" stop-color="#FFF3C4"/></linearGradient></defs>
<style>.dy-glow{transform-box:fill-box;transform-origin:center;animation:dy-g 2.4s ease-in-out infinite}@keyframes dy-g{0%,100%{transform:scale(.92);opacity:.85}40%{transform:scale(1.08);opacity:1}70%{transform:scale(.98)}}.dy-flame{transform-box:fill-box;transform-origin:50% 100%;animation:dy-f 1.6s ease-in-out infinite}@keyframes dy-f{0%,100%{transform:skewX(0) scaleY(1)}30%{transform:skewX(3deg) scaleY(1.06)}60%{transform:skewX(-2deg) scaleY(.96)}}</style><circle class="dy-glow" cx="32" cy="26" r="20" fill="url(#dy-glow)"/>
<path d="M32 12c5 6 7 11 5 16-1 4-4 6-5 6s-4-2-5-6c-2-5 0-10 5-16z" fill="url(#dy-f)" class="dy-flame"/>
<path d="M6 38c8 12 44 12 52 0l-6 10c-6 8-34 8-40 0z" fill="#C2552D"/><path d="M6 38c8 6 44 6 52 0-8-4-44-4-52 0z" fill="#E07A4B"/><path d="M14 46h36" stroke="#F6C343" stroke-width="2" stroke-dasharray="2 4"/>
</svg>''')

# ---------------- icon sprite (24, 24x24, 1.75 stroke, round) ----------------
I={
'call':'<path d="M5 4h3l2 5-2.5 1.5a11 11 0 005 5L14 13l5 2v3a2 2 0 01-2 2A15 15 0 013 6a2 2 0 012-2z"/>',
'stop':'<rect x="4" y="4" width="16" height="16" rx="5"/><path d="M10.5 9.5a1.8 1.8 0 113 1.3c-1 1-1.5 1.7-1.5 3.7M12 17h.01"/>',
'heart':'<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/><path d="M8 11h2l1-2 2 4 1-2h2"/>',
'calm':'<circle cx="12" cy="12" r="8"/><path d="M8.5 10.5q1 1 2 0M13.5 10.5q1 1 2 0M9 15q3 2 6 0"/>',
'rest':'<path d="M19 14.5A7.5 7.5 0 019.5 5a7.5 7.5 0 109.5 9.5z"/><path d="M15 4h3l-3 3h3"/>',
'missed-call':'<path d="M5 9h3l1.5 3.5L8 14a10 10 0 004 4l1.5-1.5L17 18v3a1.5 1.5 0 01-1.5 1.5A13 13 0 013.5 10.5 1.5 1.5 0 015 9z"/><path d="M14 3l3 3 4-4M21 6V2h-4" />',
'report':'<path d="M7 3h7l4 4v14H7a1 1 0 01-1-1V4a1 1 0 011-1z"/><path d="M14 3v4h4M9.5 17v-3M12.5 17v-5M15.5 17v-2"/>',
'language':'<path d="M3 5h9M7.5 3v2M5 5c0 4 3 7 6 8M10 5c0 3-3 7-6 8"/><path d="M13 21l4-9 4 9M14.5 18h5"/>',
'keypad':'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M9 6h6M9.5 11h.01M12 11h.01M14.5 11h.01M9.5 14h.01M12 14h.01M14.5 14h.01M9.5 17h.01M12 17h.01M14.5 17h.01"/>',
'shield':'<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
'family':'<circle cx="8" cy="7" r="2.5"/><circle cx="16" cy="7" r="2.5"/><circle cx="12" cy="13" r="2"/><path d="M3.5 20v-3a4.5 4.5 0 014.5-4.5M20.5 20v-3a4.5 4.5 0 00-4.5-4.5M8.5 21v-1.5a3.5 3.5 0 017 0V21"/>',
'sparkle-ai':'<path d="M11 3l1.6 4.4L17 9l-4.4 1.6L11 15l-1.6-4.4L5 9l4.4-1.6z"/><path d="M18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8zM5.5 16l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5L3.5 18l1.5-.5z"/>',
'mic':'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M9 21h6"/>',
'wave':'<path d="M3 12h1.5M6.5 8v8M10 5v14M13.5 9v6M17 7v10M20.5 11v2"/>',
'clock':'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
'calendar':'<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M8.5 14h.01M12 14h.01M15.5 14h.01M8.5 17h.01M12 17h.01"/>',
'chat':'<path d="M4 18.5l1.3-3.8A8 8 0 1112 20a8 8 0 01-3.7-.9z"/><path d="M9 11.5h.01M12 11.5h.01M15 11.5h.01"/>',
'check':'<path d="M2.5 12.5l4 4L14 9M9.5 16.5l.5.5L20 7"/>',
'alert':'<path d="M10.3 4.2L2.8 17.5A2 2 0 004.5 20.5h15a2 2 0 001.7-3L13.7 4.2a2 2 0 00-3.4 0z"/><path d="M12 9.5v4M12 17h.01"/>',
'sun':'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
'moon':'<path d="M19.5 14.5A8 8 0 019.5 4.5a8 8 0 1010 10z"/><path d="M16 4.5v3M14.5 6h3"/>',
'leaf':'<path d="M5 19c0-9 5-14 15-15-1 10-6 15-15 15z"/><path d="M5 19l8-8"/>',
'walk':'<circle cx="13" cy="4.5" r="1.8"/><path d="M9 21l2.5-6 2.5 2v4M11.5 15l1-5 3 3h3M12.5 10L9 11.5 7.5 14.5"/><path d="M17 21l1-2"/>',
'chair':'<path d="M7 3v9h10V3M6 12h12l-1 3H7zM7.5 15L6 21M16.5 15L18 21M9 7h6"/>',
}
sym=''.join(f'<symbol id="i-{k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">{v}</symbol>' for k,v in I.items())
w('icons',f'<svg xmlns="http://www.w3.org/2000/svg" style="display:none">{sym}</svg>')
print('icons',len(I))
