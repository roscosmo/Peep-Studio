const assert=require('node:assert/strict');
(async()=>{
 const {build}=await import('vite');await build({configFile:false,publicDir:false,logLevel:'error',build:{outDir:'dist-test/checked-conversion',emptyOutDir:true,lib:{entry:'browser/src/checkedMovement.ts',formats:['cjs'],fileName:()=> 'model.cjs'}}});
 const {captureMovementGraph:capture}=require('../dist-test/checked-conversion/model.cjs');
 const make=(blocked='end')=>({routes:[{route_id:'r',response:{root:'check',nodes:[{node_id:'check',kind:'decision',condition:{kind:'destination.clear',destination_ref:'ahead'},when_true:{next:'actions'},when_false:{next:blocked}},{node_id:'actions',kind:'actions',actions:[{kind:'facing.set',direction:'left'},{kind:'destination.move',destination_ref:'ahead'}],next:'end'},{node_id:'end',kind:'return'}]}}]});
 const source=make(),before=JSON.stringify(source),converted=capture(source),nodes=converted.routes[0].response.nodes;
 assert.equal(JSON.stringify(source),before);assert.equal(nodes[0].kind,'destination.check');assert.equal(nodes[1].actions[0].kind,'facing.set');assert.equal(nodes[1].actions[1].kind,'destination.move_checked');assert.deepEqual(capture(converted),converted);
 const merged=capture(make('actions'));assert.equal(merged.routes[0].response.nodes[1].actions[1].kind,'destination.move','A check on only one incoming edge must not authorize a merged move');
 const multi=make();multi.routes[0].response.nodes[1].actions.push({kind:'destination.move',destination_ref:'ahead'});const double=capture(multi).routes[0].response.nodes[1].actions;
 assert.deepEqual(double[1].checked_destination,double[2].checked_destination,'Do not manufacture a second capture to bypass runtime single-use validation');
 console.log('PASS: conversion preserves source/order; idempotence; blocked-branch merge exclusion; no hidden recheck for double consumption');
})().catch(e=>{console.error(e);process.exitCode=1});
