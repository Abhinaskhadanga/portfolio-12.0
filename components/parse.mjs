// Local, deterministic English extraction. Partial dates stay partial.
const months='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const pad=n=>String(n).padStart(2,'0');
const empty={title:'',kind:'Other',when:'',organization:'',detail:'',tags:[],link:''};
export const blank=()=>({...empty,tags:[]});
export function parseNote(raw){
  const line=raw.replace(/\s+/g,' ').trim();
  const link=(line.match(/https:\/\/[^\s<>]+/i)?.[0]||'').replace(/[.,;!?)]+$/,'');
  const text=line.replace(/https?:\/\/\S+/gi,'').replace(/\s*(?:proof|link|evidence|credential url)\s*[:\-]?\s*$/i,'').trim();
  const iso=text.match(/\b(19\d\d|20\d\d)[-\/](\d{1,2})(?:[-\/](\d{1,2}))?\b/);
  const numeric=text.match(/\b(\d{1,2})[\/-](\d{1,2})[\/-]((?:19|20)\d\d)\b/);
  const full=text.match(/\b(?:(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?)?(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s*(?:(\d{1,2})(?:st|nd|rd|th)?\b)?[,\s]+((?:19|20)\d\d)\b/i);
  const year=text.match(/\b(?:19|20)\d\d\b/);
  const date=full||iso||numeric||year;
  let when='';
  if(full){const day=full[1]||full[3];when=full[4]+'-'+pad(1+months.indexOf(full[2].slice(0,3).toLowerCase()))+(day?'-'+pad(day):'')}
  else if(iso)when=iso[1]+'-'+pad(iso[2])+(iso[3]?'-'+pad(iso[3]):'');
  else if(numeric)when=numeric[3]+'-'+pad(numeric[2])+'-'+pad(numeric[1]);
  else if(year)when=year[0];
  const clean=s=>s.replace(/^[\s,.:;–—\"“”'-]+|[\s,.:;!–—\"“”'-]+$/g,'').trim();
  let core=text;
  if(date){
    const before=text.slice(0,date.index).replace(/\b(?:in|on|during|as of)\s*$/i,'');
    core=clean(before+' '+text.slice(date.index+date[0].length)).replace(/\s+/g,' ');
  }
  let kind=/\b(won|winner|award|awarded|prize|place|ranked|runner.up|medal|honour|honor|scholarship)\b/i.test(text)?'Award':
    /\b(certifi\w*|badge|credential)\b/i.test(text)?'Certification':
    /\b(joined|hired|intern(?:ship)?s?|promoted|working|job|role)\b/i.test(text)?'Experience':
    /\b(graduat\w*|degree|class (?:X|XII|10|12)|B\.?Tech|M\.?Tech|university|school|standard)\b/i.test(text)?'Education':
    /\b(published|publication|journal|paper|article)\b/i.test(text)?'Publication':
    /\b(built|created|developed|launched|project|deployed|released|shipped)\b/i.test(text)?'Project':
    /\b(course|training|workshop|program|completed|finished)\b/i.test(text)?'Course':'Other';
  core=clean(core.split(/[.!?]\s+/)[0].replace(/^(?:(?:I|we|our team|my team)\s+)?(?:have\s+|just\s+|successfully\s+|recently\s+)*/i,''));
  const joined=core.match(/^(?:joined|started (?:working )?at) (.+?) as (?:an? )?(.+)$/i);
  const org=core.match(/\s+(?:issued by|organized by|hosted by|awarded by|provided by|from|at|by|through|via)\s+(.+?)(?=\s+(?:for|with|using|after|during|where|as)\s+|[;,]|$)/i);
  let organization=clean(joined?.[1]||org?.[1]||'');
  let title=joined?.[2]||core.replace(org?.[0]||'','').replace(/^(?:earned|received|achieved|completed|obtained|secured|won|finished|got|passed|joined|built|created|developed|launched|published|deployed|released|shipped|was awarded|was promoted to|became)\s+(?:(?:my|a|an|the)\s+)?/i,'').replace(/\s+(?:with|using|where|after)\s+.*/i,'');
  title=clean(title.replace(/^(?:certification|certificate|badge|course) (?:in|on|for) /i,''));
  if(!organization&&kind==='Certification'){
    const issuer=title.match(/^(SAP|AWS|Microsoft|Google|IBM|Oracle|Cisco|Coursera|Salesforce)\b/i);if(issuer)organization=issuer[1];
  }
  title=title.charAt(0).toUpperCase()+title.slice(1);
  const keywords=['SAP','ABAP','Fiori','AWS','Azure','Python','Java','SQL','React','Spring Boot','DevOps','Docker','Kubernetes','AI','ML','Machine Learning','Data Analytics','GitHub','Cloud','JavaScript','TypeScript','Hackathon','OpenCV','Linux','Node.js'];
  const tags=keywords.filter(k=>new RegExp('\\b'+k.replace('.','\\.')+'\\b','i').test(text)).slice(0,8);
  return {title:title.slice(0,140),kind,when,organization:organization.slice(0,120),detail:text.slice(0,1000),tags,link:link.slice(0,800)};
}
export function dateLabel(when){
 if(!when||when.length===4)return when;
 const d=new Date(when+(when.length===7?'-01':'')+'T00:00:00Z');
 if(isNaN(d.valueOf()))return when;
 return d.toLocaleDateString('en-GB',{timeZone:'UTC',year:'numeric',month:'short',...(when.length===10?{day:'numeric'}:{})});
}
