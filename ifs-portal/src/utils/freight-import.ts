const destinationAliases: Record<string, string> = {
  LA: "洛杉矶", "YT-LA": "洛杉矶", LB: "长滩", "YT-LB": "长滩", NYC: "纽约", "YT-NYC": "纽约",
  纽约: "纽约", 萨瓦纳: "萨瓦纳", 休斯顿: "休斯顿", 迈阿密: "迈阿密", 多伦多: "多伦多", 纽瓦克: "纽瓦克", 查尔斯顿: "查尔斯顿",
  Ashdod: "Ashdod", Istanbul: "Istanbul", Mersin: "Mersin", Mombasa: "Mombasa", Casablanca: "Casablanca", Jeddah: "Jeddah", Sokhna: "Sokhna", Aqaba: "Aqaba", Djibouti: "Djibouti", "Jebel Ali": "Jebel Ali", Dammam: "Dammam", Riyadh: "Riyadh", Shuwaikh: "Shuwaikh", "Umm Qasr": "Umm Qasr", Bahrain: "Bahrain", Sohar: "Sohar", Hamad: "Hamad", Misurata: "Misurata", Benghazi: "Benghazi", Tunis: "Tunis", Poti: "Poti",
  阿巴斯: "阿巴斯", 布什尔: "布什尔", 豪尔费坎: "豪尔费坎", 沙迦: "沙迦", 迪拜: "迪拜", 哈马德: "哈马德", 舒韦赫: "舒韦赫", UMM: "乌姆盖斯尔", 蒙巴萨: "蒙巴萨", 达累: "达累斯萨拉姆", 那瓦西瓦: "那瓦西瓦", 清奈: "清奈", 卡拉奇: "卡拉奇", 吉达: "吉达", 索科纳: "索科纳", 梅尔辛: "梅尔辛", 伊斯坦布尔: "伊斯坦布尔", 伊斯肯德伦: "伊斯肯德伦", 康斯坦察: "康斯坦察",
  阿帕帕: "阿帕帕", 三宝垄: "三宝垄", 德班: "德班", 林查班: "林查班", 巴生西: "巴生西", 特马: "特马", 雅加达: "雅加达", 胡志明: "胡志明", 乌拉湾: "乌拉湾", 格但斯克: "格但斯克", 开普敦: "开普敦", 科尔特斯: "科尔特斯", 西班牙港: "西班牙港", 阿尔及尔: "阿尔及尔", ORAN: "Oran", 贝贾亚: "贝贾亚", 突尼斯: "突尼斯", 里耶卡: "里耶卡", 都拉斯: "都拉斯",
  上海: "上海", 宁波: "宁波", 盐田: "盐田", 蛇口: "蛇口", 南沙: "南沙", 鹿特丹: "鹿特丹", 汉堡: "汉堡", 达拉斯: "达拉斯", 芝加哥: "芝加哥",
};

function sailingDate(value: string): string {
  if (!value) return "";
  let month: number, day: number;
  if (value.includes(".")) [month, day] = value.split(".").map(Number);
  else { month = new Date().getMonth() + 1; day = Number(value); }
  if (!month || month > 12 || !day || day > 31) return "";
  const date = new Date(new Date().getFullYear(), month - 1, day);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  if (date < today) date.setFullYear(date.getFullYear() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function parseFreightText(text: string, expires = "") {
  const lines = String(text || "").replace(/\\\s*\n/g, "\n").replace(/&#x20;/gi, " ").split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  const rows: Record<string, unknown>[] = [];
  let origin = "宁波", heading = "", current: { origin: string; destinations: string[]; carrier: string } | null = null;
  const add = (dest: string, price: number | null, o: { origin?: string; container?: string; quantity?: number; sailing?: string; carrier?: string; note?: string; check?: boolean } = {}) => {
    if (!dest) return;
    rows.push({ kind: "supply", origin: o.origin || origin, destination: destinationAliases[dest] || destinationAliases[dest.toUpperCase()] || dest, container: o.container || "40HQ", quantity: o.quantity || 1, price: price != null && Number.isFinite(price) && price > 0 ? price : "", carrier: o.carrier || "", sailing: o.sailing || "", expires, note: [o.note || "群消息导入，请核对", o.check ? "请确认柜型/价格单位" : ""].filter(Boolean).join("；").slice(0, 300) });
  };
  const addRoute = (o: string, dest: string, amounts: string[], opts: { sailing?: string; container?: string; note?: string } = {}) => {
    const nums = amounts.map((x) => Number(x.replace(/,/g, "")));
    if (!dest || !nums.length) return;
    const pair = nums.length > 1;
    add(dest, nums[0] || null, { origin: o, sailing: opts.sailing, container: opts.container || "40HQ", check: pair, note: opts.note || (pair ? `20GP/40HQ: ${amounts[0]}/${amounts[1]} (原文)` : "群消息报价 (原文)") });
  };
  const portRe = "蛇口|南沙|宁波|上海|盐田|青岛";
  const destRe = "阿巴斯|布什尔|豪尔费坎|沙迦|迪拜|哈马德|舒韦赫|UMM|蒙巴萨|达累|那瓦西瓦|清奈|卡拉奇|吉达|索科纳|梅尔辛|伊斯坦布尔|伊斯肯德伦|康斯坦察|阿帕帕|三宝垄|德班|林查班|巴生西|特马|雅加达|胡志明|乌拉湾|格但斯克|开普敦|科尔特斯|西班牙港|阿尔及尔|ORAN|贝贾亚|突尼斯|里耶卡|都拉斯|Ashdod|Istanbul|Mersin|Mombasa|Casablanca|Jeddah|Sokhna|Aqaba|Djibouti|Jebel Ali|Dammam|Riyadh|Shuwaikh|Hamad|Bahrain|Sohar|Misurata|Benghazi|Tunis|Poti|洛杉矶|长滩|纽约|萨瓦纳|休斯顿|迈阿密|多伦多|纽瓦克|查尔斯顿|鹿特丹|汉堡|达拉斯|芝加哥";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/^[📍#【】\s]+/, "").trim();
    if (!line || /^[—─_-]{3,}$/.test(line) || /^(以下|TEL|联系电话|\+\+换群)/i.test(line)) continue;
    const section = line.match(new RegExp(`(${portRe})`));
    if (section && /(BCO|NVO|专区|锁发)/i.test(line)) { origin = section[1]; heading = line; continue; }
    const genericRoute = line.match(new RegExp(`^(${portRe})\\s*[-—–]+\\s*([^:：]+)[:：]\\s*\\$?([\\d,]+)(?:\\s*\\/\\s*([\\d,]+))?`, "i"));
    if (genericRoute) {
      origin = genericRoute[1]; const dests = genericRoute[2].split(/\s*\/\s*/).map((x) => x.trim()).filter(Boolean); current = { origin, destinations: dests, carrier: "" };
      for (const d of dests) addRoute(origin, d, [genericRoute[3], genericRoute[4]].filter(Boolean) as string[]);
      continue;
    }
    // Compact Chinese rate sheets: route label followed by 20GP/40HQ, 40HQ, or 40HQ-only price.
    const compact = line.match(new RegExp(`^[-–]?\\s*(?:(?:蛇口|南沙)(?:\\s*\\/\\s*(?:蛇口|南沙))?\\s*[-—–]\\s*)?(${destRe})\\s+(?:(?:P\\s*)?([\\d,]+)\\s*\\/\\s*([\\d,]+)|([\\d,]+)\\s*\\/\\s*40(?:HQ|HC)|40(?:HQ|HC)\\s+([\\d,]+)|([\\d,]+)\\s*\\/\\s*([\\d,]+))`, "i"));
    if (compact) {
      const prefix = line.match(new RegExp(`^[-–]?\\s*(${portRe}(?:\\s*\\/\\s*(?:蛇口|南沙))?)\\s*[-—–]`));
      origin = prefix ? (prefix[1].includes("青岛") ? "青岛" : prefix[1].includes("蛇口") ? "蛇口" : "南沙") : origin;
      const amounts = compact[2] ? [compact[2], compact[3]] : compact[4] ? [compact[4]] : compact[5] ? [compact[5]] : compact[6] ? [compact[6], compact[7]] : [];
      addRoute(origin, compact[1], amounts, { container: /40HQ/i.test(line) && !/\d+\s*\/\s*\d+/.test(line) ? "40HQ" : "40HQ" });
      continue;
    }
    // Qingdao date + route + equipment, optional price.
    const dated = line.match(new RegExp(`^(\\d{1,2}\\.\\d{1,2}(?:\\/\\d{1,2})?|\\d{1,2}\\.\\d{1,2})\\s*(?:拖\\d+\\s*)?(?:青岛)?[-—–]?(${destRe})\\s+(20GP|40HQ|40HC|40NOR)(?:\\s+([\\d,]+)(?:\\+)?(?:\\s*\\/\\s*([\\d,]+))?)?`, "i"));
    if (dated) { origin = "青岛"; addRoute(origin, dated[2], [dated[4], dated[5]].filter(Boolean) as string[], { sailing: sailingDate(dated[1].split("/")[0]), container: dated[3].toUpperCase(), note: dated[4] ? "群消息报价 (原文)" : "群消息舱位；价格待确认" }); continue; }
    const market = line.match(/^(?:(BCO|NVO)\s+)?(宁波|上海|盐田)?\s*(LA|LB|纽约|NYC|萨瓦纳|休斯顿|迈阿密|多伦多|查尔斯顿|纽瓦克)\s+([\d,]{3,})\s*\/\s*(?:高|\d+)?\s*(\d{1,2}(?:\.\d{1,2})?)(?:\s+(.*))?$/i);
    if (market) { if (market[2]) origin = market[2]; add(market[3], Number(market[4].replace(/,/g, "")), { sailing: sailingDate(market[5]), note: [heading, market[6]].filter(Boolean).join(" · ") || "群消息报价" }); current = { origin, destinations: [market[3]], carrier: "" }; continue; }
    const lane = line.match(/\b(?:EMC|EVER(?:GREEN)?|MSC|OOCL|HPL|APL|YM|CSCL)\b[^\n]*?\b(?:BCO|NVO)\b[^\n]*?\b(YT-[A-Z]+)\b|\b(YT-[A-Z]+)\b/i);
    if (lane) { current = { origin, destinations: [lane[1] || lane[2]], carrier: (line.match(/\b(EMC|EVER(?:GREEN)?|MSC|OOCL|HPL|APL|YM|CSCL)\b/i) || [])[1] || "" }; heading = line; continue; }
    const sea = line.match(/^(\d{1,2}(?:\.\d{1,2})?)\s*SI\s+(?:(\d+)\s*\*\s*)?(40HQ|40HC|40GP|20GP)\s+\$\s*([\d,*]+)/i);
    if (sea && current) { const price = /^[\d,]+$/.test(sea[4]) ? Number(sea[4].replace(/,/g, "")) : null; const vessel = lines[i + 1]?.match(/[A-Z][A-Z0-9 /-]{3,}/)?.[0]?.trim() || ""; add(current.destinations[0], price, { origin: current.origin, container: sea[3].toUpperCase(), quantity: Number(sea[2] || 1), sailing: sailingDate(sea[1]), carrier: [current.carrier, vessel].filter(Boolean).join(" · "), check: true, note: "群消息舱位；请确认模糊价格、船名航次" }); continue; }
    const englishRoute = line.match(new RegExp(`^(${portRe})\\s*[-—–]+\\s*(${destRe})\\s*[:：]?\\s*\\$?([\\d,]+)\\s*\\/\\s*([\\d,]+)`, "i"));
    if (englishRoute) { origin = englishRoute[1]; addRoute(origin, englishRoute[2], [englishRoute[3], englishRoute[4]], { note: line.slice(englishRoute[0].length).trim() || undefined }); continue; }
  }
  return rows.slice(0, 100);
}
