import {BrowserRuntime} from '../browser/src/runtime';
export async function probe(){const r=new BrowserRuntime();try{const h=await r.initialize();return {api:h.service_api_version,presentations:h.scene_machines?.coordinated_presentation,projectiles:h.scene_machines?.projectiles,target:h.target_authoring?.actions?.projectile_launch,hello:h};}finally{r.close();}}
