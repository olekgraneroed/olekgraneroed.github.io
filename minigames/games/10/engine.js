/* Gratis parkering utløper NÅ · 10/10 · fast 60 Hz recommended */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Parkering=api})(globalThis,()=> {
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rules={finish:0.788,bayStart:0.825,bayEnd:0.945,bayLane:0.34,bayWidth:0.31,maxProgress:1.02,hold:0.55,stopped:0.007};
  const sofa={s:.43,lane:-.39,width:.35};
  const cans=[{s:.645,phase:0},{s:.682,phase:2.3},{s:.718,phase:4.8}];
  const canLane=(i,t)=>.82*Math.sin(t*3.05+cans[i].phase);
  function fresh(){return {s:0,lane:0,lateral:0,v:0,time:0,hold:0,phase:'ready',hits:0,touched:[],crossed:false,event:null,impact:0}}
  function step(g,input={},dt=1/60){
    g.event=null;
    if(g.phase!=='running')return g;
    dt=clamp(dt,0,.04);g.time+=dt;g.impact=Math.max(0,g.impact-dt*3.8);
    const steer=clamp(input.steer||0,-1,1), brake=!!input.brake, reverse=!!input.reverse;
    const accel=brake?-0.45:(g.s<.60?.094:g.s<rules.finish?.063:.014);
    if(reverse){g.v=Math.max(-.062,g.v-(brake?.30:.17)*dt)}
    else if(brake&&g.v<0){g.v=Math.min(0,g.v+.4*dt)}
    else{g.v=clamp(g.v+accel*dt,0,.31);}
    const last=g.s;
    g.s=clamp(g.s+g.v*dt,0,rules.maxProgress);
    g.lateral+=(steer*(.42+Math.abs(g.v)*4.8)-g.lateral)*Math.min(1,dt*(brake?8:5));
    g.lane+=g.lateral*dt;
    const hit=(id)=>{
      if(g.touched.includes(id))return;
      g.touched.push(id);g.hits++;g.event='impact';g.impact=1;g.v*=.45;
      g.lateral+=g.lane>.05?.48:-.48;
    };
    if(Math.abs(g.lane)>1){g.lane=clamp(g.lane,-1,1);if(Math.abs(g.lateral)>.4&&g.impact<.1){g.v*=.72;g.impact=.75;g.event='impact';g.hits++;}g.lateral*=.1;}
    if(Math.min(last,g.s)<sofa.s+.038&&Math.max(last,g.s)>sofa.s-.035&&Math.abs(g.lane-sofa.lane)<sofa.width)hit('sofa');
    for(let i=0;i<cans.length;i++)if(Math.abs(g.s-cans[i].s)<.019&&Math.abs(g.lane-canLane(i,g.time))<.18)hit('can'+i);
    if(!g.crossed&&g.s>=rules.finish){g.crossed=true;g.event='line'}
    const inBay=g.s>=rules.bayStart&&g.s<=rules.bayEnd&&Math.abs(g.lane-rules.bayLane)<rules.bayWidth;
    g.hold=inBay&&Math.abs(g.v)<rules.stopped&&Math.abs(g.lateral)<.12&&!reverse ? g.hold+dt : 0;
    if(g.hold>=rules.hold){g.phase='parked';g.v=0;g.event='parked'}
    else if(g.s>=rules.maxProgress){g.phase='overshot';g.v=0;g.event='overshot'}
    return g;
  }
  return {rules,sofa,cans,canLane,fresh,step};
});
