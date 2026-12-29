// Possession-specific fixtures choose heads for seat one. Other tests
// (opening, courts, voice) exercise the production random draw.
const crypto=require('node:crypto'),draw=crypto.randomInt;
crypto.randomInt=(...args)=>args.length===1&&args[0]===2?0:draw(...args);
try{module.exports=require('../server.cjs')}finally{crypto.randomInt=draw}
