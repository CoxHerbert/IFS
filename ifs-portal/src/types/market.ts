export interface ApiEnvelope<T>{code:number;msg?:string;data:T}
export interface PageResult<T>{rows:T[];total:number}
export interface DictOption{label:string;value:string;tag?:string;remark?:string}
export interface DialCodeOption{label:string;value:string}
export interface MarketProfile{accountType:'personal'|'enterprise';company?:string;contact?:string;wechat?:string;phone?:string;license?:string;verification?:string;autoApproveContact?:boolean;[key:string]:unknown}
export interface Listing{id:string|number;kind:string;cargoType?:'container'|'bulk';origin:string;destination:string;container:string;quantity:number;price:number|null;sailing?:string;expires:string;note?:string;carrier?:string;accountType?:string;company?:string;contact?:string;created?:string;status?:string;verified?:boolean;[key:string]:unknown}
export interface ListingQuery{kind?:string;cargoType?:string;keyword?:string;origin?:string;destination?:string;maxPrice?:string|number;sailing?:string;sort?:string;pageNum?:number;pageSize?:number;status?:string}
