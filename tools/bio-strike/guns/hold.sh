#!/bin/bash
# 허리 자세 고르기(시험용): bash hold.sh <총> "[[x,y,z,fov,rx,ry,rz],…]"
D="$(dirname "$0")"; bash "$D/../shot.sh" "out=F/h&map=${3:-rail}&q=high&w=$1&t=.3&eval=const M=await import('/tools/bio-strike/guns/strip.js'); M.aim(); await M.use('$1'); return [await M.grid('F/h','hold',$2.map(l=>()=>{VIEW.tune['$1'].hip=l.slice(0,3);VIEW.hold.fov=l[3];VIEW.hold.r=l.slice(4);for(let i=0;i<20;i++)frame();return l.join(' ')}),{w:800,col:2})]" 110 | grep "fatal\|rror\|bend" | cut -c1-300
