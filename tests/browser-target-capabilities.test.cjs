const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const c=require('../browser/src/targetCapabilities.ts');
test('target palette fails closed and requires all four support dimensions, independent of hardware',()=>{
 assert.equal(c.targetActionAllowed('play_sfx','ordinary_response'),false);
 const yes={author_save:true,strict_preview:true,build_supported:true,installed_runtime:true,hardware_qualification:'pending'};
 assert.equal(c.targetSupportAllowed(yes),true);
 for(const key of ['author_save','strict_preview','build_supported','installed_runtime'])assert.equal(c.targetSupportAllowed({...yes,[key]:false}),false);
 c.setTargetAuthoring({version:1,target_profile_id:'hw6_fw0_development',contexts:{ordinary_response:yes,typed_callable_flow:yes},actions:{variables_objects_world_and_facing:{ordinary_response:yes,typed_callable_flow:yes},play_sfx_play_clip_and_effects:{ordinary_response:yes,typed_callable_flow:yes},runtime_camera:{all_contexts:{...yes,author_save:false}},send_and_typed_input:{ordinary_response:yes,typed_callable_flow:{...yes,build_supported:false}}}});
 assert.equal(c.targetActionAllowed('play_sfx','typed_callable_flow'),true);
 assert.equal(c.targetActionAllowed('camera.follow','ordinary_response'),false);
 assert.equal(c.targetActionAllowed('send_input','typed_callable_flow'),false);
 assert.equal(c.targetActionAllowed('send_input','ordinary_response'),true);
 assert.equal(c.targetActionAllowed('play_sfx','unknown'),false);
});
test('individual action/context support overrides legacy aggregates without fallback',()=>{
 const yes={author_save:true,strict_preview:true,build_supported:true,installed_runtime:true};
 const no={...yes,build_supported:false};
 c.setTargetAuthoring({version:2,target_profile_id:'hw6_fw0_development',contexts:{ordinary_response:yes,typed_callable_flow:yes},actions:{play_sfx_play_clip_and_effects:{ordinary_response:yes,typed_callable_flow:yes},'object.play_effect':{ordinary_response:no},send_and_typed_input:{typed_callable_flow:no},typed_send_and_input_apply:{typed_callable_flow:yes}}});
 assert.equal(c.targetActionAllowed('object.play_effect','ordinary_response'),false);
 assert.equal(c.targetActionAllowed('object.play_effect','typed_callable_flow'),false);
 assert.equal(c.targetActionAllowed('send_input','typed_callable_flow'),true);
 assert.equal(c.targetActionAllowed('exit_to_shell','ordinary_response'),false);
});
