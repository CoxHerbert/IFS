// @ts-nocheck
import { saveAs } from 'file-saver'
import { message } from 'ant-design-vue'
import { requestFile } from '@/utils/request'
import { blobValidate } from '@/utils/ruoyi'

async function saveResponse(response, fallbackName, zip = false) {
  const data = response.data
  if (!(await blobValidate(data))) {
    let text = '下载失败'
    try { const body = JSON.parse(await data.text()); text = body.msg || text } catch { /* Keep the fallback message. */ }
    message.error(text)
    throw new Error(text)
  }
  const suppliedName = response.headers['download-filename']
  let filename = fallbackName
  if (suppliedName) { try { filename = decodeURI(suppliedName) } catch { filename = suppliedName } }
  saveAs(zip ? new Blob([data], { type: 'application/zip' }) : data, filename)
}

export default {
  name(name, isDelete = true) {
    return requestFile({ url: '/common/download', params: { fileName: name, delete: isDelete } })
      .then(response => saveResponse(response, name))
  },
  resource(resource) {
    return requestFile({ url: '/common/download/resource', params: { resource } })
      .then(response => saveResponse(response, resource.split('/').pop() || 'download'))
  },
  zip(url, name) {
    return requestFile({ url }).then(response => saveResponse(response, name, true))
  },
  saveAs(text, name, opts) { saveAs(text, name, opts) },
}
