import sys, os
from playwright.sync_api import sync_playwright
url='file://'+os.path.abspath(sys.argv[1]);shots=sys.argv[2];errs=[]
SOLVE='''(wrong)=>{const D=window.ATLAS_DRILL_TEST,e=D.cur();if(!e)return 'none';const root=document.getElementById('main');const q=s=>root.querySelector(s);
 if(e.kind==='mc'){const i=wrong?(e.a+1)%e.o.length:e.a;root.querySelectorAll('[data-dr="pick"]')[i].click();}
 else if(e.kind==='multi'){e.a.forEach(i=>root.querySelectorAll('[data-dr="pick"]')[i].click());}
 else if(e.kind==='input'){const inp=q('#dr-input');inp.value=wrong?'zzz':e.i[0];inp.dispatchEvent(new Event('input',{bubbles:true}));}
 else if(e.kind==='build'){const used=[];for(const w of e.words){const k=e.bank.findIndex((b,j)=>b===w&&!used.includes(j));used.push(k);q(`[data-dr="word"][data-k="${k}"]`).click();}}
 else if(e.kind==='order'){for(let i=0;i<e.ord.length;i++)q(`[data-dr="orderpick"][data-v="${i}"]`).click();}
 else if(e.kind==='pairs'){for(let i=0;i<e.left.length;i++){q(`[data-dr="pl"][data-v="${i}"]`).click();q(`[data-dr="pr"][data-v="${i}"]`).click();}return e.kind;}
 q('[data-dr="check"]').click();return e.kind;}'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':1360,'height':900});pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(300)
    pg.click('[data-view="drill"]');pg.wait_for_timeout(200);pg.screenshot(path=f'{shots}/d1-path.png')
    pg.click('[data-dr="node"][data-node="Ln001"]');pg.wait_for_timeout(100);pg.click('[data-dr="start"][data-node="Ln001"]');pg.wait_for_timeout(150)
    kinds=[];steps=0
    while pg.locator('.dr-session:not(.dr-end)').count() and steps<40:
        steps+=1;wrong=(steps==2)
        k=pg.evaluate(SOLVE,wrong);kinds.append(k+('✗' if wrong else ''))
        pg.wait_for_timeout(80)
        if steps in (1,2): pg.screenshot(path=f'{shots}/d{steps+1}-ex.png')
        if steps==3:  # leave and resume
            pg.click('[data-dr="next"]');pg.wait_for_timeout(60);pg.click('[data-dr="close"]');pg.wait_for_timeout(100)
            print('resume banner:',pg.locator('.dr-resume').inner_text().replace('\n',' | ')[:90]);pg.click('[data-dr="resume"]');pg.wait_for_timeout(100);continue
        if pg.locator('#dr-next').count(): pg.click('#dr-next')
        pg.wait_for_timeout(60)
    print('exercise kinds:',kinds)
    pg.screenshot(path=f'{shots}/d4-end.png')
    print('end:',pg.locator('.dr-end-in').inner_text().replace('\n',' | ')[:200])
    pg.click('[data-dr="done"]');pg.wait_for_timeout(100)
    st=pg.evaluate("(()=>{const s=ATLAS_DRILL_TEST.state();return {lvl:s.nodes.Ln001,xp:s.xp,streak:s.streak,cards:Object.keys(s.cards).length,mist:s.mistakes.length}})()")
    print('state:',st)
    # speed round: answer 4 then let it run out quickly by fast-forwarding the clock
    pg.click('[data-dr="speed"]');pg.wait_for_timeout(100)
    for i in range(4):
        pg.evaluate(SOLVE,False);pg.wait_for_timeout(50);pg.screenshot(path=f'{shots}/d5-speed.png') if i==1 else None;pg.click('#dr-next');pg.wait_for_timeout(50)
    pg.evaluate("ATLAS_DRILL_TEST.state().session.speed.left=300");pg.wait_for_timeout(700)
    print('speed end:',pg.locator('.dr-end-in h2').inner_text() if pg.locator('.dr-end-in').count() else 'not ended')
    if pg.locator('[data-dr="done"]').count(): pg.click('[data-dr="done"]')
    pg.evaluate("ATLAS_DRILL_TEST.state().open='Ln002'");pg.click('[data-view="home"]');pg.click('[data-view="drill"]');pg.wait_for_timeout(150)
    pg.screenshot(path=f'{shots}/d6-path-after.png')
    # exam lobby honesty note
    pg.evaluate("Object.assign(ATLAS_DRILL_TEST.state().cards,{'b:trunks:A0':{b:1,due:0}})");pg.click('[data-view="final"]');pg.wait_for_timeout(100)
    print('exam note shown:',pg.locator('.fx-note').count())
    pg.set_viewport_size({'width':390,'height':844});pg.evaluate("document.querySelector('[data-view=drill]').click()");pg.wait_for_timeout(150);pg.screenshot(path=f'{shots}/d7-mobile.png')
    pg.click('[data-dr="review"]') if pg.locator('[data-dr="review"]:not([disabled])').count() else pg.click('[data-dr="go"]')
    pg.wait_for_timeout(150);pg.screenshot(path=f'{shots}/d8-mobile-ex.png')
    print('errors:',errs);b.close()
