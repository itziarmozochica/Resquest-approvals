import{Ga as a,Qd as w,Ra as y,Rd as v,Sd as x,Ta as u,Za as b,ab as D,e as l,i as p,ra as m,xa as d}from"./chunk-5MLD63CR.js";function h(n){n||(n=a(u));let e=new l(t=>{if(n.destroyed){t.next();return}return n.onDestroy(t.next.bind(t))});return t=>t.pipe(m(e))}var f=class{source;destroyed=!1;destroyRef=a(u);constructor(e){this.source=e,this.destroyRef.onDestroy(()=>{this.destroyed=!0})}subscribe(e){if(this.destroyed)throw new d(953,!1);let t=this.source.pipe(h(this.destroyRef)).subscribe({next:r=>e(r)});return{unsubscribe:()=>t.unsubscribe()}}};function T(n,e){return new f(n)}function F(n){let e=w(n);return new l(t=>{let r=e?.onDestroy(()=>t.complete()),i=n.subscribe(o=>t.next(o));return()=>{i.unsubscribe(),r?.()}})}function L(n,e){let t=e?.injector??a(y),r=new p(1),i=D(()=>{let o;try{o=n()}catch(c){v(()=>r.error(c));return}v(()=>r.next(o))},{injector:t,manualCleanup:!0});return t.get(u).onDestroy(()=>{i.destroy(),r.complete()}),r.asObservable()}function $(n,e){let r=!e?.manualCleanup?e?.injector?.get(u)??a(u):null,i=j(e?.equal),o;e?.requireSync?o=b({kind:0},{equal:i}):o=b({kind:1,value:e?.initialValue},{equal:i});let c,g=n.subscribe({next:s=>o.set({kind:1,value:s}),error:s=>{o.set({kind:2,error:s}),c?.()},complete:()=>{c?.()}});if(e?.requireSync&&o().kind===0)throw new d(601,!1);return c=r?.onDestroy(g.unsubscribe.bind(g)),x(()=>{let s=o();switch(s.kind){case 1:return s.value;case 2:throw s.error;case 0:throw new d(601,!1)}},{equal:e?.equal})}function j(n=Object.is){return(e,t)=>e.kind===1&&t.kind===1&&n(e.value,t.value)}export{h as a,T as b,F as c,L as d,$ as e};
/*! Bundled license information:

@angular/core/fesm2022/rxjs-interop.mjs:
  (**
   * @license Angular v21.2.26
   * (c) 2010-2026 Google LLC. https://angular.dev/
   * License: MIT
   *)
*/
