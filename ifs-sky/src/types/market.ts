export interface ApiEnvelope<T>{code:number;msg?:string;data:T}
export interface MarketProfile{accountType:'personal'|'enterprise';company?:string;contact?:string;wechat?:string;phone?:string;license?:string;verification?:string;autoApproveContact?:boolean;[key:string]:unknown}
