import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import fs from 'node:fs'
const raw=await build({stdin:{contents:"import {linen} from './impasto.mjs';import {envelope} from './companion.mjs';import * as T from 'three'; window.grain=linen.image;window.letter=envelope(new T.Scene()).material.map.image",resolveDir:process.cwd()},write:false,bundle:true,platform:'browser',minify:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']})
const page=await browser.newPage({viewport:{width:1200,height:700}})
try{
await page.addScriptTag({content:raw.outputFiles[0].text})
const prefix='../snowxr/play/ui/'
fs.mkdirSync(prefix,{recursive:true})
const save=async(n,cnv)=>fs.writeFileSync(prefix+n+'.png',Buffer.from(await cnv,'base64'))
for(let id of ['grain','letter'])await save(id,page.evaluate(n=>window[n].toDataURL().split(',')[1],id))
const story={
 enablehand:'看向手套，开启手势',agree:'请在系统窗口选择手势权限',beginpad:'扳机开始  ·  也可以点头',mood:'看向星星，切换飞行强度',hintpad:'捏住或按扳机，向上轻提',warm:'轻捏启用麦克风  ·  握住召风',goheld:'松开后，向前挥出一捧雪',openpad:'短按启用麦克风  ·  长按召风',closepad:'手指松开，吹一口气',waitmic:'吹一口气  ·  也可以长按',runmic:'吹一口气，唤醒圣诞树',fin:'再走一次雪夜',feel:'飞行 · 舒缓',slow:'飞行 · 标准',notice:'左侧手套开启手势   ·   摇杆副键切换飞行',mback:'按扳机重玩',act:'看向雪地，轻轻点头',ghelp:'轻轻点头也可以',hop:'望向星光，点头投雪',drifts:'轻轻点头，吹落积雪',topen:'轻轻点头拆开礼物',tread:'点头，收下这封信',tsled:'点头，登上雪橇',tend:'轻轻点头，重玩',

 welcome:'白色平安夜',hello:'山那边的孩子，从未见过雪。',begin:'捏合手指，走进雪夜',hold:'看向小鹿，拇指和食指捏合，向上轻提',pad:'对准小鹿，按住扳机向上提',lift:'捏住，向上抬起一掌',up:'再提一点，就抱住它了',free:'松开手，让它带路',follow:'跟着小鹿走',
 hint:'可以试着在地上捧起什么，捏成球向远处砸去',aim:'握拳捧雪，朝金光挥手再张开',ctree:'按住扳机捧雪，朝金光松开',tree:'继续向松枝投雪，听完这句旋律',miss:'试着对准那一点金光',blow:'试着，吹一口气。',breath:'呼——',long:'没有麦克风时，握住一会儿',wind:'长按扳机，让风吹落积雪',on:'松开手指，吹一口气。',gift:'小鹿替你找到了一件礼物',open:'对准丝带，捏合松开',letter_hint:'握住信，再松开',gloves:'今夜，你是圣诞老人。',board:'握拳再松开，登上雪橇',take:'捏住车边的小雪人',takem:'按住小雪人，送给窗边的孩子',takep:'对准小雪人，按住扳机',takeh:'点头，拿起车边的小雪人',passh:'再点头，把它送给孩子',pass:'朝孩子伸手，再松开',passm:'拖到孩子窗前，松开手',receive:'「它也和我一样，第一次看雪吗？」',city:'山那边的孩子，从未见过雪。',cast:'握一捧雪，向窗外张开手掌',out:'朝窗外，张开手掌',again:'向两边的窗子，继续撒雪',more:'再撒一捧雪，点亮那扇窗',child:'窗边有孩子在等。',reply:'「快看，真的下雪了！」',end:'平安夜，山那边下雪了。',en:'Merry Christmas',replay:'握住再松开，重玩',click:'按住小鹿，向上拖动',clicks:'按住捧雪，朝金光松手投出',button:'按住 B 或鼠标，代替吹气',unwrap:'轻点，拆开礼物',read:'轻点，收下这封信',car:'轻点，登上雪橇',pour:'向窗外划出，松开手',reclick:'轻点，再看一次雪',away:'放松双手，让小鹿带路',gaze:'凝视金光，轻轻点头',nod:'轻轻点头，送出一捧雪',ready:'看向金光，点头开始',gblow:'看向树梢，轻轻点头',steady:'飞行 · 舒缓',fast:'飞行 · 标准',turn:'回到正前方，跟着鹿铃',mute:'麦克风关闭 · 握拳让风吹起来',mic:'松开，吹一口气',micask:'要用吹气吗？捏合开启，握住代替',noinput:'手势不可用时，看向前方，轻轻点头',tilt:'向左倾头切换飞行强度',sign:'平 安 夜   ·   初 雪 之 城',arrival:'靠近城市时，把雪撒向窗外。',cb:'按住扳机再松开，登上雪橇',copen:'对准丝带，按下扳机',cgrab:'按住扳机，朝窗外松开',peek:'低头看看，雪地里有个小家伙',thanks:'给第一次见雪的孩子',start:'轻点，走进雪夜',audio:'戴上耳机，听一听雪夜',tip:'捏合开始   ·   扳机也可以',mode:'望向左侧的月亮，切换飞行强度'}
const meta={}
for(let [id,title] of Object.entries(story)){
 const [url,w,h]=await page.evaluate(({id,title})=>{
   const tile=document.createElement('canvas'),c=tile.getContext('2d'),head=['welcome','end','en'].includes(id),font=head?136:62
   const styles=()=>{c.font=id==='en'?'italic 92px Georgia':('600 '+font+'px "Songti SC","STSong",serif');c.letterSpacing=(head?12:6)+'px';c.textAlign='center';c.textBaseline='middle'}
   styles();let w=tile.width=Math.ceil((c.measureText(title).width+font*2.14)/4)*4,h=tile.height=head?276:148;styles()
   if(id!=='en'||head){
    c.save();c.translate(w/2,h/2);c.scale(1,h/w)
    let grad=c.createRadialGradient(0,0,0,0,0,w*.557);grad.addColorStop(0,'rgba(3,13,35,.51)');grad.addColorStop(.58,'rgba(5,15,39,.37)');grad.addColorStop(1,'rgba(5,15,39,0)')
    c.fillStyle=grad;c.fillRect(-w/2,-w/2,w,w);c.restore()
    c.shadowColor='#051128';c.shadowBlur=10;c.shadowOffsetY=2;c.lineJoin='round';c.lineWidth=2.5;c.strokeStyle='rgba(6,20,39,.59)';c.strokeText(title,w/2,h*.51)
   }
   c.fillStyle=id==='en'?'#ffdb9f':id==='end'?'#fff6db':id==='welcome'||id==='steady'||id==='fast'?'#ffdfa1':'#fffaf1';c.fillText(title,w/2,h*.51)
   return [tile.toDataURL('image/png').split(',')[1],w,h]
 },{id,title})
 meta[id]=[w,h,title];await save(id,url)
}
fs.writeFileSync(prefix+'labels.json',JSON.stringify(meta))
console.log('Letter, grain and captions',Object.keys(meta).length)
}finally{await browser.close()}

