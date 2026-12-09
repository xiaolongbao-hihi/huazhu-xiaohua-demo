'use strict';
const fs=require('node:fs'),path=require('node:path');
const shared=require('../src/upgrade-progress.js');
function installUpgradeTool(agent){let db;try{db=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/upgrade-progress.json'),'utf8'));}catch{}shared.installUpgradeTool(agent,db);}
module.exports={installUpgradeTool};
