/** @type {{get(key:string): any, set(key:string,value:unknown):void, remove(key:string):void}} */
export const storage: {get<T=unknown>(key:string):T|"";set(key:string,value:unknown):void;remove(key:string):void} = {
  get(key) {
    const value = localStorage.getItem(key);
    if (value == null) return "";
    try {
      const parsed = JSON.parse(value);
      // Keep cached dictionaries and edit drafts written by the former H5 app.
      if (
        parsed &&
        typeof parsed === "object" &&
        Object.keys(parsed).length === 2 &&
        "data" in parsed &&
        typeof parsed.data === parsed.type
      ) {
        return parsed.data;
      }
      return parsed;
    } catch {
      return value;
    }
  },
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },
  remove(key) {
    localStorage.removeItem(key);
  },
};
