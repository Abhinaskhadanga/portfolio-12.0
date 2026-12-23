import {useRef,useEffect} from 'react';
// Two projections share one visibility-aware render loop. No WebGL dependency.
export default function Particles({less=false,hero=false,mode=0}){
 const node=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
 const el=node.current!,c=el.getContext('2d');if(!c)return;
 let w=0,h=0,frame=0,visible=false,last=0,elapsed=0;
 let seed=843;const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 const stars=Array.from({length:390},()=>[random(),random(),random(),random()]);
 const motion=!less&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const sphere=Array.from({length:850},(_,i)=>{
   const z=1-2*i/850,a=i*2.39996,r=Math.sqrt(1-z*z);
   return mode===1?[(i%29-14)/13,(Math.floor(i/29)-14)/13,0]:mode===2?[Math.cos(a)*Math.sqrt(i/850),Math.sin(a)*Math.sqrt(i/850),.25*Math.sin(a*3)]:[r*Math.cos(a),r*Math.sin(a),z]
 });
 function draw(t:number){
  c!.clearRect(0,0,w,h);
  const ctx=c!;ctx.fillStyle=getComputedStyle(el).getPropertyValue('--p-accent');
  if(!hero){
   const a=t*.24,cs=Math.cos(a),sn=Math.sin(a),radius=Math.min(w,h)*.365;
   for(const [x,y,z] of sphere){
    const depth=mode===1?.26*Math.sin(x*4+t+y):z, near=depth*cs-x*sn;
    const px=w/2+radius*(x*cs+depth*sn),py=h/2+radius*y;
    ctx.globalAlpha=.55+.35*near;ctx.fillRect(px,py,1.6+near*.6,1.6+near*.6)
   }
   return;
  }
  for(const [x,y,z,k] of stars){
   const alpha=Math.sin(y*Math.PI);
   ctx.globalAlpha=(.12+.54*z)*alpha*(.75+.25*Math.sin(3*t+7*k));const s=.55+z*z*1.55;
   ctx.fillRect(w*x,h*y+6*Math.sin(t+k*20),s,s);
  }
  const narrow=w<650,space=narrow?5:6;
  // Interleaved points and contour lines trace a rolling surface.
  for(let j=0;j<37;j++){
    const u=j/36,amp=.9+.1*Math.sin(t*.26);
    const crest=(x:number)=>{
      const n=x/w;
      const fold=Math.sin(n*9.2+u*1.9-.8+t*.25);
      return h*(.505+(.19-u*.085)*Math.sin(n*8.7-2.32+u*2.5+t*.31)*amp+
         .067*Math.sin(n*17+u*1.8-t*.23)+.16*(u-.5)*fold+.036*Math.cos(n*22-.9*u+t*.38));
    };
    if(j%4===0){
      ctx.globalAlpha=(.105+.19*Math.pow(Math.cos(u*5),4))*(narrow?.7:1);
      ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=j===0?.9:.55;ctx.beginPath();
      for(let x=0;x<w+5;x+=4)ctx.lineTo(x,crest(x));
      ctx.stroke()
    }
    ctx.globalAlpha=.16+.54*Math.pow(Math.cos(u*4.9),4);
    const size=(j%6===0?1.45:.96)*(narrow?.92:1);
    for(let x=space*((u*1.5+t*.52)%1);x<w;x+=space){
      const y=crest(x);ctx.fillRect(x,y,size,size)
    }
  }
  ctx.globalAlpha=1;
 }
 function loop(now:number){
  if(!visible||document.hidden||!motion)return;
  if(now-last>=(w<700?62:40)){
   elapsed+=Math.min(80,now-last)/1000;last=now;draw(elapsed)
  }
  frame=requestAnimationFrame(loop)
 }
 function sync(){cancelAnimationFrame(frame);if(visible&&!document.hidden){draw(elapsed);if(motion)frame=requestAnimationFrame(loop)}}
 function resize(){
  w=el.clientWidth;h=el.clientHeight;const ratio=Math.min(devicePixelRatio,1.75);
  el.width=Math.round(w*ratio);el.height=Math.round(h*ratio);c!.setTransform(ratio,0,0,ratio,0,0);sync()
 }
 const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()});observer.observe(el);
 const sizing=new ResizeObserver(resize);sizing.observe(el);resize();
 const theme=new MutationObserver(sync);theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 document.addEventListener('visibilitychange',sync);
 return ()=>{observer.disconnect();sizing.disconnect();theme.disconnect();cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',sync)}
 },[hero,less,mode]);
 return <canvas aria-hidden="true" className="particles" ref={node}/>
}
