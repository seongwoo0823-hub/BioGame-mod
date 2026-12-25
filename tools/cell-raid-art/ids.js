const D=require('./defs.js');console.log(D.filter(d=>process.argv[2]==='static'?d.static:!d.static).map(d=>d.id).join(','));
