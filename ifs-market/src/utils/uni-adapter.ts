import axios, { AxiosError, AxiosHeaders, CanceledError, type AxiosAdapter, type AxiosRequestConfig, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'

export interface UniUpload {
  filePath: string
  name: string
  formData?: Record<string, string | number | boolean>
}
export interface UniRequestConfig<D = unknown> extends AxiosRequestConfig<D> { upload?: UniUpload }

// Only the Axios transport calls platform networking APIs, including file uploads.
export const uniAdapter: AxiosAdapter = config => new Promise((resolve, reject) => {
  const upload = (config as InternalAxiosRequestConfig & { upload?: UniUpload }).upload
  let task: UniApp.RequestTask | UniApp.UploadTask | undefined
  let finished = false
  const cleanup = () => config.signal?.removeEventListener?.('abort', abort)
  const fail = (error: Error) => {
    if (finished) return
    finished = true
    cleanup()
    reject(error)
  }
  const abort = () => {
    fail(new CanceledError('请求已取消', config))
    task?.abort()
  }
  if (config.signal?.aborted) { abort(); return }
  config.signal?.addEventListener?.('abort', abort)
  const url = axios.getUri(config)
  const header: Record<string, string> = {}
  Object.entries(config.headers.toJSON()).forEach(([key, value]) => {
    if (value != null && !(upload && key.toLowerCase() === 'content-type')) header[key] = String(value)
  })
  const success = (data: unknown, status: number, headers: Record<string, string> = {}) => {
    if (finished) return
    finished = true
    cleanup()
    const response: AxiosResponse = { data, status, statusText: String(status), headers: new AxiosHeaders(headers), config, request: task }
    if (!config.validateStatus || config.validateStatus(status)) resolve(response)
    else reject(new AxiosError(`请求失败 (${status})`, status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST, config, task, response))
  }
  const failure = (error: { errMsg: string }) => fail(new AxiosError(
    error.errMsg || '网络连接失败', /timeout/i.test(error.errMsg) ? 'ECONNABORTED' : AxiosError.ERR_NETWORK, config, task,
  ))
  try {
    if (upload) {
      const uploadTask = uni.uploadFile({
        url, header, timeout: config.timeout, filePath: upload.filePath, name: upload.name, formData: upload.formData,
        success: response => success(response.data, response.statusCode), fail: failure,
      })
      task = uploadTask
      if (config.onUploadProgress) uploadTask.onProgressUpdate(progress => config.onUploadProgress?.({
        loaded: progress.totalBytesSent, total: progress.totalBytesExpectedToSend, bytes: progress.totalBytesSent,
        progress: progress.progress / 100, lengthComputable: true, upload: true,
      }))
    } else {
      task = uni.request({
        url, method: config.method?.toUpperCase() as UniApp.RequestOptions['method'], data: config.data, header,
        timeout: config.timeout, dataType: 'text', responseType: config.responseType === 'arraybuffer' ? 'arraybuffer' : 'text',
        success: response => success(response.data, response.statusCode, response.header as Record<string, string>), fail: failure,
      })
    }
  } catch (error) { fail(error instanceof Error ? error : new Error('网络连接失败')) }
})
