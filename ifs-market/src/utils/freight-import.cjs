function parseFreightText(text, defaults = {}) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').map(line => line.trim()).filter(Boolean)
  const months = new Map([['Jan',1],['Feb',2],['Mar',3],['Apr',4],['May',5],['Jun',6],['Jul',7],['Aug',8],['Sep',9],['Oct',10],['Nov',11],['Dec',12]])
  const ports = new Map([['宁波','宁波'],['上海','上海'],['盐田','盐田'],['蛇口','蛇口'],['南沙','南沙'],['LA','洛杉矶'],['YT-LA','洛杉矶'],['LB','长滩'],['YT-LB','长滩'],['NYC','纽约'],['YT-NYC','纽约'],['纽约','纽约'],['Toronto','多伦多'],['萨瓦纳','萨瓦纳'],['休斯顿','休斯顿'],['迈阿密','迈阿密'],['纽瓦克','纽瓦克'],['查尔斯顿','查尔斯顿'],['Ashdod','Ashdod'],['Istanbul','Istanbul'],['Mersin','Mersin'],['Mombasa','Mombasa'],['Casablanca','Casablanca'],['Jeddah','Jeddah'],['Sokhna','Sokhna'],['Aqaba','Aqaba'],['Djibouti','Djibouti'],['Jebel Ali','Jebel Ali'],['Dammam','Dammam'],['Rotterdam','鹿特丹'],['Hamburg','汉堡'],['POTI','Poti']])
  let origin=defaults.origin||'', heading='', carrier='', pendingRoute=null
  const output=[]
  const now=new Date()
  const dateFrom=(value)=>{let m,d;if(/[A-Za-z]/.test(value)){const a=value.split(/[.\s/]+/);m=months.get(a[0].slice(0,3));d=Number(a[1])}else if(value.includes('.'))[m,d]=value.split('.').map(Number);else {m=now.getMonth()+1;d=Number(value)}if(!m||!d||d>31)return '';let y=now.getFullYear(),out=new Date(y,m-1,d);if(out<new Date(now.getFullYear(),now.getMonth(),now.getDate()))out.setFullYear(++y);return `${out.getFullYear()}-${String(out.getMonth()+1).padStart(2,'0')}-${String(out.getDate()).padStart(2,'0')}`}
  const add=(dest,price,options={})=>{if(!dest)return;output.push({kind:'supply',origin:options.origin||origin||'宁波',destination:ports.get(dest)||dest,container:options.container||'40HQ',quantity:options.quantity||1,price:Number.isFinite(price)&&price>0?price:null,carrier:options.carrier||carrier,sailing:options.sailing||'',expires:defaults.expires||'',note:(options.note||'群消息导入，请核对信息')})}
  for(let i=0;i<lines.length;i++){
    const line=lines[i].replace(/^[📍#【】\s]+|[\\]+$/g,'').trim()
    const section=line.match(/(宁波|上海|盐田|蛇口|南沙)/)
    if(section&&/(BCO|NVO|专区|锁发)/i.test(line)){origin=section[1];heading=line;continue}
    const route=line.match(/(宁波|上海|盐田|蛇口|南沙)\s*[-—–]+\s*([^:：]+)[:：]\s*\$?([\d,]+)(?:\s*\/\s*([\d,]+))?/i)
    if(route){origin=route[1];pendingRoute={origin,dests:route[2].split(/\s*\/\s*/).map(x=>x.trim()),prices:[Number(route[3].replaceAll(',','')),route[4]?Number(route[4].replaceAll(',','')):null]};for(const dest of pendingRoute.dests)add(dest,pendingRoute.prices[0],{origin,note:pendingRoute.prices[1]?`20GP/40HQ $${pendingRoute.prices[0]}/$${pendingRoute.prices[1]}；请确认柜型`:'群消息导入，请核对信息'});continue}
    const listed=line.match(/^(?:(BCO|NVO)\s+)?(宁波|上海|盐田)?\s*(LA|LB|纽约|NYC|萨瓦纳|休斯顿|迈阿密|多伦多|查尔斯顿|纽瓦克)\s+([\d,]{3,})\s*\/\s*(?:高|\d+)?\s*(\d{1,2}(?:\.\d{1,2})?)\s*(.*)$/i)
    if(listed){if(listed[2])origin=listed[2];carrier=listed[1]||'';add(listed[3],Number(listed[4].replaceAll(',','')),{sailing:dateFrom(listed[5]),note:[heading,listed[6]].filter(Boolean).join(' · ')||'群消息导入，请核对信息'});continue}
    const sea=line.match(/^(\d{1,2}(?:\.\d{1,2})?)\s*SI\s+(\d+)\s*\*\s*(?:40HQ|40HC|40GP|20GP)\s+\$\s*([\d,*]+)\s*(.*)$/i)
    if(sea&&pendingRoute){const destTag=line.match(/YT-([A-Z]+)/i),dest=destTag?`YT-${destTag[1]}`:pendingRoute.dests[0];const carrierMatch=(heading+' '+line).match(/\b(EMC|EVER|EVERGREEN|MSC|OOCL|HPL|APL|YM|YANG MING|CSCL)\b/i);const vessel=sea[4].split('/')[0].trim();add(dest,/^[\d,]+$/.test(sea[3])?Number(sea[3].replaceAll(',','')):null,{origin:pendingRoute.origin,quantity:Number(sea[2]),sailing:dateFrom(sea[1]),carrier:[carrierMatch?.[1],vessel].filter(Boolean).join(' · '),note:'群消息舱位，请确认原文价格和船名航次'});continue}
    const pairs=[...line.matchAll(/(LA|LB|纽约|NYC|萨瓦纳|休斯顿|迈阿密|多伦多|查尔斯顿|纽瓦克|Ashdod|Istanbul|Mersin|Mombasa|Casablanca|Jeddah|Sokhna|Aqaba|Djibouti|Jebel Ali|Dammam|Rotterdam|Hamburg|POTI)\s+([\d,]{3,})\s*\/\s*(?:高\s*)?(\d{1,2}(?:\.\d{1,2})?)(?:\s+([^\s]+))?/gi)]
    if(pairs.length){for(const m of pairs)add(m[1],Number(m[2].replaceAll(',','')),{sailing:dateFrom(m[3]),carrier:m[4]||'',note:[heading,'群消息价格按原文录入'].filter(Boolean).join(' · ')});continue}
    const routeHeader=line.match(/(?:#?\s*(BCO|NVO)专区(?:锁发)?[:：]?\s*)?(宁波|上海|盐田|蛇口|南沙)/i)
    if(routeHeader){origin=routeHeader[2];heading=line;continue}
    const header=line.match(/^[#\s]*(欧洲|地中海)/);if(header){heading=header[1];continue}
    const dests=[...line.matchAll(/LA|LB|纽约|NYC|萨瓦纳|休斯顿|迈阿密|多伦多|查尔斯顿|纽瓦克|Ashdod|Istanbul|Mersin|Mombasa|Casablanca|Jeddah|Sokhna|Aqaba|Djibouti|Jebel Ali|Dammam|Rotterdam|鹿特丹|汉堡|Hamburg|POTI|达拉斯|芝加哥/gi)]
    const prices=[...line.matchAll(/\$\s*([\d,]{3,})/g)]
    if(dests.length&&prices.length){for(let j=0;j<Math.min(dests.length,prices.length);j++)add(dests[j][0],Number(prices[j][1].replaceAll(',','')),{note:[heading,'群消息价格请核对柜型'].filter(Boolean).join(' · ')});continue}
    const vesselLine=line.match(/(?:卖价[:：]?\s*)?(\d{3,4})\s*\/\s*(\d{3,4})\s*(?:usd)?/i)
    if(vesselLine&&/(GERMANY|FULLERTON|TARGET|OCEAN)/i.test(line)){const vessel=line.match(/[A-Z][A-Z ]{3,}(?:\d{2,4}[A-Z]?)/i)?.[0]||'';const destinations=[...lines.slice(i+1).join(' ').matchAll(/鹿特丹|费力|汉堡|格但斯克|泽布吕赫|南安普顿|敦刻尔克/g)].map(x=>x[0]);for(const d of destinations)add(d,Number(vesselLine[1]),{carrier:vessel,note:`20GP/40HQ $${vesselLine[1]}/$${vesselLine[2]}；请核对柜型`});continue}
  }
  return output.slice(0,100)
}
module.exports={parseFreightText}

