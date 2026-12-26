// Notification-only service worker. It never intercepts requests or caches pages.
import {receive} from './alarm-store.mjs'
import {scanBackground} from './sync.mjs'
import {readSource} from './source-store.mjs'
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('push',event=>event.waitUntil(onPush()))
async function onPush(){
 const {jobs,lang}=await receive().catch(()=>({jobs:[],lang:'fr'}))
 const fr=lang==='fr'
 const message=jobs.length?(fr?'Un contrôle est prévu. Ouvrez Trace pour consulter les résultats.':'A review is due. Open Trace to check the results.'):(fr?'Les notifications de Trace sont actives.':'Trace notifications are active.')
 await self.registration.showNotification('Trace',{body:message,icon:'/icon.svg',tag:'trace-reminder',data:{lang}})
 const active=jobs.filter(j=>j.revision)
 if(!active.length)return
 const result=await scanBackground({readSource,lang:()=>lang,projectIds:active.map(j=>j.project),revisions:Object.fromEntries(active.map(j=>[j.project,j.revision]))})
 if(result.saved||result.failed){
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  for(const client of clients)client.postMessage({type:'trace-sync-updated'})
 }
}
self.addEventListener('notificationclick',event=>{
 const lang=event.notification.data?.lang==='en'?'en':'fr'
 event.notification.close()
 event.waitUntil(self.clients.openWindow(new URL('/?view=routines&lang='+lang,self.location.origin).href))
})
