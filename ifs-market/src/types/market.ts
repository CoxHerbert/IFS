export type ListingKind = 'supply' | 'demand'
export type ListingStatus = 'pending' | 'active' | 'withdrawn' | 'rejected' | 'expired'
export type ContactStatus = 'pending' | 'approved' | 'rejected'
export type ContactRole = 'requester' | 'owner'
export type ContainerType = '20GP' | '40GP' | '40HQ'
export type RequestMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'OPTIONS' | 'HEAD'

export interface DictOption {
  label: string
  value: string
  tag?: string
  remark?: string
}

export interface DialCodeOption {
  label: string
  value: string
}

export interface Listing {
  id: number
  accountId?: number
  kind: ListingKind
  origin: string
  destination: string
  carrier: string
  container: ContainerType
  quantity: number
  price: number | null
  sailing: string
  expires: string
  note: string
  status: ListingStatus
  company?: string
  accountType?: 'personal' | 'enterprise'
  contact?: string
  verified?: boolean
  created?: string
}

export interface ListingQuery {
  kind?: ListingKind | ''
  origin?: string
  destination?: string
  maxPrice?: string | number
  sailing?: string
  sort?: string
  pageNum?: number
  pageSize?: number
  status?: string
}

export interface PageResult<T> {
  rows: T[]
  total: number
}

export interface MarketProfile {
  accountType: 'personal' | 'enterprise'
  company?: string
  contact?: string
  wechat?: string
  phone?: string
  wechatPhone?: string
  license?: string
  verification?: string
  autoApproveContact?: boolean
}

export type ProfileFieldKey = 'company' | 'contact' | 'wechat' | 'phone' | 'license'
export interface ProfileField {
  key: ProfileFieldKey
  label: string
  placeholder: string
  max: number
}

export interface ContactRequest {
  id: number
  listingId: number
  requesterId?: number
  ownerId?: number
  requester: string
  owner: string
  kind: ListingKind
  origin: string
  destination: string
  container: ContainerType
  quantity: number
  status: ContactStatus
  role: ContactRole
  createdAt: string
}

export interface ContactInfo {
  status: ContactStatus
  wechat?: string
  phone?: string
}

export interface LoginPayload {
  login: string
  password: string
  captchaId: string
  captchaCode: string
}

export interface AuthResult {
  token: string
}

export interface CaptchaResult {
  uuid: string
  img: string
}

export interface ListingPayload extends Omit<Listing, 'id' | 'status'> {
  id?: number
}

export type FeedbackCategory = 'issue' | 'optimization' | 'other'

export interface FreightImportRow {
  kind: ListingKind
  origin: string
  destination: string
  container: string
  quantity: number
  price: number | ''
  carrier: string
  sailing: string
  expires: string
  note: string
}

export interface FreightBatchItem extends Omit<FreightImportRow, 'quantity' | 'price'> {
  quantity: string
  price: string
}
