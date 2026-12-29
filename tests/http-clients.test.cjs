const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const { createRequire } = require('node:module')
const root = path.resolve(__dirname, '..')
const ts = require('../ifs-admin/node_modules/typescript')

// Exercise the actual Axios instances with deterministic transports, without a server.
function loader(project, stubs = {}, globals = {}, env = {}) {
  const cache = new Map()
  const context = vm.createContext({ console, setTimeout, clearTimeout, FormData, Blob, URL, AbortController, ...globals, __env: { DEV: true, ...env } })
  function load(file) {
    file = path.resolve(root, project, file)
    if (cache.has(file)) return cache.get(file).exports
    const module = { exports: {} }
    cache.set(file, module)
    const source = fs.readFileSync(file, 'utf8').replaceAll('import.meta.env', '__env')
    const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
    const localRequire = createRequire(file)
    const requireModule = id => {
      if (id in stubs) return stubs[id]
      if (id.startsWith('.')) return load(path.resolve(path.dirname(file), id + (path.extname(id) ? '' : '.ts')))
      return localRequire(id)
    }
    vm.runInContext(`(function(require,module,exports){${code}\n})`, context, { filename: file })(requireModule, module, module.exports)
    return module.exports
  }
  return load
}

function webClient(project) {
  const notices = []
  const auth = { token: 'test-token', isAuthenticated: true, logoutCount: 0, logout() { this.logoutCount++ } }
  const load = loader(project, { 'ant-design-vue': { message: { error: text => notices.push(text) } }, '@/stores/auth': { useAuthStore: () => auth } })
  const client = load('src/api/client.ts')
  return { ...client, notices, auth }
}
function respond(http, data, status = 200, inspect = () => {}) {
  http.defaults.adapter = async config => {
    inspect(config)
    return { data, status, statusText: String(status), headers: {}, config, request: {} }
  }
}

test('portal preserves bearer authentication, JSON bodies and envelope results', async () => {
  const client = webClient('ifs-portal')
  respond(client.http, { code: 200, data: { id: 7 } }, 200, config => {
    assert.equal(config.baseURL, '/api/market')
    assert.equal(config.headers.get('Authorization'), 'Bearer test-token')
    assert.deepEqual(JSON.parse(config.data), { name: '画作' })
  })
  assert.deepEqual(await client.request('/example', 'POST', { name: '画作' }), { id: 7 })
})

test('portal public requests omit credentials and preserve login state on public failures', async () => {
  const client = webClient('ifs-portal')
  respond(client.http, { code: 401, msg: '无效的令牌' }, 401, config => assert.equal(config.headers.get('Authorization'), undefined))
  await assert.rejects(client.requestPublic('/example'), /无效的令牌/)
  assert.equal(client.auth.logoutCount, 0)
})

test('portal handles both HTTP and business 401 responses', async () => {
  for (const status of [200, 401]) {
    const client = webClient('ifs-portal')
    let redirects = 0
    client.setUnauthorizedHandler(() => redirects++)
    respond(client.http, { code: 401, msg: '请重新登录' }, status)
    await assert.rejects(client.request('/example'), /请重新登录/)
    assert.equal(client.auth.logoutCount, 1)
    assert.equal(redirects, 1)
  }
})

for (const project of ['ifs-portal', 'ifs-sky']) {
  test(project + ' preserves FormData rather than serializing uploads to JSON', async () => {
    const client = webClient(project)
    const form = new FormData()
    form.append('name', 'test')
    respond(client.http, { code: 200, data: 1 }, 200, config => assert.equal(config.data, form))
    assert.equal(await client.requestMultipart('/upload', form), 1)
  })
  test(project + ' rejects invalid responses and reports failures once', async () => {
    const client = webClient(project)
    respond(client.http, '<html>gateway error</html>', 502)
    await assert.rejects(client.request('/example'), /服务器返回无效数据/)
    assert.equal(client.notices.length, 1)
    const axios = createRequire(path.join(root, project, 'package.json'))('axios')
    client.http.defaults.adapter = async config => { throw new axios.AxiosError('timeout', 'ECONNABORTED', config) }
    await assert.rejects(client.request('/example'), /请求超时/)
    assert.equal(client.notices.length, 2)
  })
  test(project + ' does not report cancelled requests as network failures', async () => {
    const client = webClient(project)
    const axios = createRequire(path.join(root, project, 'package.json'))('axios')
    client.http.defaults.adapter = async config => { throw new axios.CanceledError('cancelled', config) }
    await assert.rejects(client.request('/example'), error => axios.isCancel(error))
    assert.equal(client.notices.length, 0)
  })
}

test('sky keeps anonymous cookies enabled and never adds a login token', async () => {
  const client = webClient('ifs-sky')
  respond(client.http, { code: 200, data: [] }, 200, config => {
    assert.equal(config.withCredentials, true)
    assert.equal(config.headers.get('Authorization'), undefined)
  })
  await client.request('/sky/birds')
})

for (const project of ['ifs-market', 'ifs-ledger']) {
  test(project + ' adapter serializes GET parameters, JSON and authorization', async () => {
    const calls = []
    const uni = { request(options) { calls.push(options); queueMicrotask(() => options.success({ statusCode: 200, data: '{"code":200,"data":4}', header: {} })); return { abort() {} } } }
    const load = loader(project, {}, { uni })
    const { http, request } = load('src/utils/http.ts')
    if (project === 'ifs-ledger') assert.equal(await request('/records', 'GET', { keyword: '鸟 & sky' }, 'token'), 4)
    else assert.equal(await request('/records', { params: { keyword: '鸟 & sky' }, headers: { Authorization: 'Bearer token' } }), 4)
    assert.equal(new URL(calls[0].url, 'https://example.test').searchParams.get('keyword'), '鸟 & sky')
    assert.equal(calls[0].method, 'GET')
    assert.equal(calls[0].header.Authorization, 'Bearer token')
    await http.post('/records', { count: 2 })
    assert.deepEqual(JSON.parse(calls[1].data), { count: 2 })
    assert.match(calls[1].header['Content-Type'], /application\/json/)
  })

  test(project + ' upload adapter retains multipart boundaries, status and progress', async () => {
    let progress
    const uni = { uploadFile(options) {
      assert.equal(options.filePath, '/tmp/art.jpg')
      assert.equal(options.name, 'media')
      assert.equal(Object.keys(options.header).some(key => key.toLowerCase() === 'content-type'), false)
      queueMicrotask(() => options.success({ statusCode: 200, data: '{"status":"safe"}' }))
      return { abort() {}, onProgressUpdate(callback) { callback({ totalBytesSent: 5, totalBytesExpectedToSend: 10, progress: 50 }) } }
    } }
    const load = loader(project, {}, { uni })
    const { http } = load('src/utils/http.ts')
    const result = await http.request({ url: '/upload', method: 'POST', headers: { 'Content-Type': 'application/json' }, upload: { filePath: '/tmp/art.jpg', name: 'media' }, onUploadProgress: event => { progress = event.progress } })
    assert.equal(result.data.status, 'safe')
    assert.equal(progress, 0.5)
  })

  test(project + ' adapter rejects HTTP errors, timeouts and aborted requests', async () => {
    let mode = 'http'
    let aborted = false
    const uni = { request(options) {
      if (mode === 'http') queueMicrotask(() => options.success({ statusCode: 500, data: '{"msg":"failure"}', header: {} }))
      if (mode === 'timeout') queueMicrotask(() => options.fail({ errMsg: 'request:fail timeout' }))
      return { abort() { aborted = true } }
    } }
    const load = loader(project, {}, { uni })
    const { http } = load('src/utils/http.ts')
    await assert.rejects(http.get('/test'), error => error.response.status === 500 && error.response.data.msg === 'failure')
    mode = 'timeout'
    await assert.rejects(http.get('/test'), error => error.code === 'ECONNABORTED')
    mode = 'pending'
    const controller = new AbortController()
    const pending = http.get('/test', { signal: controller.signal })
    controller.abort()
    await assert.rejects(pending, error => error.code === 'ERR_CANCELED')
    assert.equal(aborted, true)
  })
  test(project + ' preserves backend business errors', async () => {
    const uni = { request(options) {
      queueMicrotask(() => options.success({ statusCode: 200, data: '{"code":500,"msg":"业务失败"}', header: {} }))
      return { abort() {} }
    } }
    const { request } = loader(project, {}, { uni })('src/utils/http.ts')
    await assert.rejects(project === 'ifs-ledger' ? request('/example', 'GET') : request('/example'), /业务失败/)
  })
}

test('admin downloads reuse the authenticated instance and keep file headers', async () => {
  const notices = []
  const load = loader('ifs-admin', {
    'ant-design-vue': { message: { error: text => notices.push(text) }, Modal: { confirm() {} }, notification: { error() {} } },
    '@/store': {}, '@/utils/auth': { getToken: () => 'admin-token' }, '@/utils/errorCode': {},
    '@/utils/ruoyi': { tansParams: params => new URLSearchParams(params).toString() + '&' }, 'file-saver': { saveAs() {} },
  }, {}, { VITE_APP_BASE_API: '/admin-api' })
  const client = load('src/utils/request.ts')
  const blob = new Blob(['image'], { type: 'image/png' })
  client.default.defaults.adapter = async config => {
    assert.equal(config.headers.get('Authorization'), 'Bearer admin-token')
    assert.equal(config.baseURL, '/admin-api')
    return { data: blob, status: 200, statusText: 'OK', headers: { 'download-filename': 'art.png' }, config, request: {} }
  }
  const response = await client.requestFile({ url: '/file' })
  assert.equal(response.data, blob)
  assert.equal(response.headers['download-filename'], 'art.png')
  assert.equal(await client.default({ url: '/file', responseType: 'blob' }), blob)
  const form = new FormData()
  form.append('file', new Blob(['sheet']), 'users.xlsx')
  client.default.defaults.adapter = async config => {
    assert.equal(config.url, '/system/user/importData')
    assert.equal(config.params.updateSupport, 1)
    assert.equal(config.data, form)
    assert.notEqual(config.headers.get('Content-Type'), 'application/json;charset=utf-8')
    return { data: { code: 200, msg: 'success' }, status: 200, statusText: 'OK', headers: {}, config, request: {} }
  }
  const userApi = loader('ifs-admin', { '@/utils/request': client.default, '@/utils/ruoyi': {} })('src/api/system/user.ts')
  assert.equal((await userApi.importUsers(form, 1)).code, 200)
})

test('all business networking goes through a project request layer', () => {
  const allowed = new Set([
    'ifs-admin/src/utils/request.ts', 'ifs-portal/src/api/client.ts', 'ifs-sky/src/api/client.ts',
    'ifs-market/src/utils/http.ts', 'ifs-market/src/utils/uni-adapter.ts',
    'ifs-ledger/src/utils/http.ts', 'ifs-ledger/src/utils/uni-adapter.ts',
  ])
  function scan(dir) {
    for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const file = dir + '/' + entry.name
      if (entry.isDirectory()) { scan(file); continue }
      if (!/\.(ts|js|vue)$/.test(file) || file.endsWith('.d.ts')) continue
      const source = fs.readFileSync(path.join(root, file), 'utf8')
      if (!allowed.has(file)) assert.doesNotMatch(source, /\bfetch\s*\(|\b(?:uni|wx)\.(?:request|uploadFile|downloadFile)\s*\(|\bXMLHttpRequest\b|from\s+['"]axios['"]|:action=/, file)
    }
  }
  for (const project of ['ifs-admin', 'ifs-portal', 'ifs-sky', 'ifs-market', 'ifs-ledger']) scan(project + '/src')
})
