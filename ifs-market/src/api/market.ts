import { request } from '@/utils/request'
import { queryString } from '@/utils/query'
import type { AuthResult, ContactInfo, ContactRequest, FeedbackCategory, ListingPayload, ListingQuery, MarketProfile, PageResult, Listing } from '@/types/market'
import type { DialCodeOption, DictOption } from '@/types/market'

export const marketApi = {
  kinds: () => request<DictOption[]>('/dict/kinds'),
  phoneCodes: () => request<DialCodeOption[]>('/dict/phone-codes'),
  captcha: () => request<{ uuid: string; img: string }>('/auth/captcha'),
  login: (payload: { login: string; password: string; captchaId: string; captchaCode: string }) => request<AuthResult>('/auth/login', 'POST', payload),
  register: (payload: { login: string; password: string; captchaId: string; captchaCode: string }) => request<AuthResult>('/auth/register', 'POST', payload),
  wechatLogin: (code: string) => request<AuthResult>('/auth/wechat', 'POST', { code }),
  bindWechatPhone: (code: string) => request<{ phone: string }>('/wechat/phone', 'POST', { code }),
  listings: (query: ListingQuery) => request<PageResult<Listing>>(`/listings?${queryString(query)}`),
  mine: (query: ListingQuery) => request<PageResult<Listing>>(`/mine?${queryString(query)}`),
  createListing: (payload: ListingPayload) => request<Listing>('/listings', 'POST', payload),
  updateListing: (id: number, payload: ListingPayload) => request<Listing>(`/listings/${id}`, 'PUT', payload),
  withdrawListing: (id: number) => request<void>(`/listings/${id}`, 'DELETE'),
  requestContact: (listingId: number) => request<ContactInfo>(`/listings/${listingId}/contact-requests`, 'POST', {}),
  reportListing: (listingId: number, reason: string) => request<{ autoWithdrawn: boolean }>(`/listings/${listingId}/reports`, 'POST', { reason }),
  contactRequests: (query: { pageNum: number; pageSize: number; role?: string; status?: string }) => request<PageResult<ContactRequest>>(`/contact-requests?${queryString(query)}`),
  reviewContactRequest: (id: number, status: 'approved' | 'rejected') => request<void>(`/contact-requests/${id}`, 'PUT', { status }),
  profile: () => request<MarketProfile>('/profile'),
  saveProfile: (profile: MarketProfile) => request<MarketProfile>('/profile', 'PUT', profile),
  changePassword: (newPassword: string) => request<void>('/password', 'PUT', { newPassword }),
  feedback: (category: FeedbackCategory, content: string) => request<void>('/feedback', 'POST', { category, content })
}

