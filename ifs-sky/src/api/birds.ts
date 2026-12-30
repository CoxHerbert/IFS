import { request, requestMultipart } from '@/api/client'

export interface SkyBird { id: number; name: string; imageUrl: string; likes: number; createdAt: string; liked?: boolean }
interface SkyPage { rows: SkyBird[]; total: number }
export const skyApi = {
 flight: (before=0,focus=0) => request<{rows:SkyBird[];nextCursor:number;hasMore:boolean;focus?:SkyBird}>(`/sky/birds?mode=flight&before=${before}&focus=${focus}`),
  list: (page = 1, size = 100) => request<SkyPage>(`/sky/birds?pageNum=${page}&pageSize=${size}`),
  mine: (page = 1, size = 100) => request<SkyPage>(`/sky/my/birds?pageNum=${page}&pageSize=${size}`),
  submit: (name: string, image: File) => {
    const data = new FormData(); data.append('name', name.trim()); data.append('image', image)
    return requestMultipart<{id: number; imageUrl: string}>('/sky/birds', data)
  },
  like: (id: number) => requestMultipart<{liked: boolean; likes: number}>(`/sky/birds/${id}/likes`, new FormData()),
}
