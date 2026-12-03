const destinationAliases: Record<string,string> = {
  LA: "洛杉矶",
  "YT-LA": "洛杉矶",
  LB: "长滩",
  "YT-LB": "长滩",
  NYC: "纽约",
  "YT-NYC": "纽约",
  纽约: "纽约",
  萨瓦纳: "萨瓦纳",
  休斯顿: "休斯顿",
  迈阿密: "迈阿密",
  多伦多: "多伦多",
  纽瓦克: "纽瓦克",
  查尔斯顿: "查尔斯顿",
  Ashdod: "Ashdod",
  Istanbul: "Istanbul",
  Mersin: "Mersin",
  Mombasa: "Mombasa",
  Casablanca: "Casablanca",
  Jeddah: "Jeddah",
  Sokhna: "Sokhna",
  Aqaba: "Aqaba",
  Djibouti: "Djibouti",
  "Jebel Ali": "Jebel Ali",
  Dammam: "Dammam",
  Riyadh: "Riyadh",
  POTI: "Poti",
  鹿特丹: "鹿特丹",
  汉堡: "汉堡",
  达拉斯: "达拉斯",
  芝加哥: "芝加哥",
};
function sailingDate(value: string): string {
  if (!value) return "";
  let month, day;
  if (value.includes(".")) [month, day] = value.split(".").map(Number);
  else {
    const now = new Date();
    month = now.getMonth() + 1;
    day = Number(value);
  }
  if (!month || month > 12 || !day || day > 31) return "";
  let date = new Date(new Date().getFullYear(), month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (date < today) date.setFullYear(date.getFullYear() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function parseFreightText(text: string, expires = "") {
  const lines = String(text || "")
      .replace(/\\\s*\n/g, "\n")
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean),
    rows: Record<string, unknown>[] = [];
  let origin = "宁波", heading = "", current: {origin:string;destinations:string[];carrier:string}|null = null;
  const add = (dest: string, price: number|null, o: {origin?:string;container?:string;quantity?:number;sailing?:string;carrier?:string;note?:string;check?:boolean} = {}) => {
    if (!dest) return;
    rows.push({
      kind: "supply",
      origin: o.origin || origin,
      destination: destinationAliases[dest] || dest,
      container: o.container || "40HQ",
      quantity: o.quantity || 1,
      price: price != null && Number.isFinite(price) && price > 0 ? price : "",
      carrier: o.carrier || "",
      sailing: o.sailing || "",
      expires,
      note: [
        o.note || "群消息导入，请核对",
        o.check ? "请确认柜型/价格单位" : "",
      ]
        .filter(Boolean)
        .join("；")
        .slice(0, 300),
    });
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/^[📍#【】\s]+/, "").trim();
    const section = line.match(/(宁波|上海|盐田|蛇口|南沙)/);
    if (section && /(BCO|NVO|专区|锁发)/i.test(line)) {
      origin = section[1];
      heading = line;
      continue;
    }
    const route = line.match(
      /(宁波|上海|盐田|蛇口|南沙)\s*[-—–]+\s*([^:：]+)[:：]\s*\$?([\d,]+)(?:\s*\/\s*([\d,]+))?/i,
    );
    if (route) {
      origin = route[1];
      const dests = route[2]
        .split(/\s*\/\s*/)
        .map((x) => x.trim())
        .filter(Boolean);
      current = { origin, destinations: dests, carrier: "" };
      for (const d of dests)
        add(d, Number(route[3].replaceAll(",", "")), {
          origin,
          check: !!route[4],
          note: route[4]
            ? `20GP/40HQ: ${route[3]}/${route[4]} (原文)`
            : "群消息报价 (原文)",
        });
      continue;
    }
    if (/^(BCO专区|NVO专区)/i.test(line)) {
      heading = line;
      continue;
    }
    const market = line.match(
      /^(?:(BCO|NVO)\s+)?(宁波|上海|盐田)?\s*(LA|LB|纽约|NYC|萨瓦纳|休斯顿|迈阿密|多伦多|查尔斯顿|纽瓦克)\s+([\d,]{3,})\s*\/\s*(?:高|\d+)?\s*(\d{1,2}(?:\.\d{1,2})?)(?:\s+(.*))?$/i,
    );
    if (market) {
      if (market[2]) origin = market[2];
      add(market[3], Number(market[4].replaceAll(",", "")), {
        sailing: sailingDate(market[5]),
        note: [heading, market[6]].filter(Boolean).join(" · ") || "群消息报价",
      });
      current = { origin, destinations: [market[3]], carrier: "" };
      continue;
    }
    const lane = line.match(
      /\b(?:EMC|EVER(?:GREEN)?|MSC|OOCL|HPL|APL|YM|CSCL)\b[^\n]*?\b(?:BCO|NVO)\b[^\n]*?\b(YT-[A-Z]+)\b|\b(YT-[A-Z]+)\b/i,
    );
    if (lane) {
      current = {
        origin,
        destinations: [lane[1] || lane[2]],
        carrier:
          (line.match(/\b(EMC|EVER(?:GREEN)?|MSC|OOCL|HPL|APL|YM|CSCL)\b/i) ||
            [])[1] || "",
      };
      heading = line;
      continue;
    }
    const sea = line.match(
      /^(\d{1,2}(?:\.\d{1,2})?)\s*SI\s+(?:(\d+)\s*\*\s*)?(40HQ|40HC|40GP|20GP)\s+\$\s*([\d,*]+)/i,
    );
    if (sea && current) {
      const price = /^[\d,]+$/.test(sea[4])
        ? Number(sea[4].replaceAll(",", ""))
        : null;
      const vessel =
        lines[i + 1]?.match(/[A-Z][A-Z0-9 /-]{3,}/)?.[0]?.trim() || "";
      add(current.destinations[0], price, {
        origin: current.origin,
        container: sea[3].toUpperCase(),
        quantity: Number(sea[2] || 1),
        sailing: sailingDate(sea[1]),
        carrier: [current.carrier, vessel].filter(Boolean).join(" · "),
        check: true,
        note: "群消息舱位；请确认模糊价格、船名航次",
      });
      continue;
    }
    const destinations = [
        ...line.matchAll(
          /YT-[A-Z]+|LA|LB|纽约|NYC|萨瓦纳|休斯顿|迈阿密|多伦多|纽瓦克|查尔斯顿|Ashdod|Istanbul|Mersin|Mombasa|Casablanca|Jeddah|Sokhna|Aqaba|Djibouti|Jebel Ali|Dammam|Riyadh|POTI|鹿特丹|汉堡|POTI|达拉斯|芝加哥/gi,
        ),
      ],
      prices = [...line.matchAll(/\$\s*([\d,]{3,})/g)];
    if (destinations.length && prices.length) {
      for (let j = 0; j < Math.min(destinations.length, prices.length); j++)
        add(destinations[j][0], Number(prices[j][1].replaceAll(",", "")), {
          check: true,
          note: [heading, "群消息报价，请确认柜型"].filter(Boolean).join(" · "),
        });
      continue;
    }
    const pair = line.match(/^(\d{3,5})\s*\/\s*(\d{3,5})$/);
    if (pair && current)
      for (const d of current.destinations)
        add(d, Number(pair[1]), {
          check: true,
          note: `20GP/40HQ: ${pair[1]}/${pair[2]} (原文)`,
        });
  }
  return rows.slice(0, 100);
}
