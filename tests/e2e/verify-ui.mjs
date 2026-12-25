import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { chromium } from 'playwright-core'

function arg(name, fallback) {
  const prefix = `--${name}=`
  const found = process.argv.find((item) => item.startsWith(prefix))
  return found ? found.slice(prefix.length) : fallback
}

const url = arg('url')
if (!url) throw new Error('usage: node tests/e2e/verify-ui.mjs --url=<tokenized DSH URL> [--out=docs/screenshots] [--prefix=] [--remove]')
const outDir = path.resolve(arg('out', 'docs/screenshots'))
const prefix = arg('prefix', '')
const removeAfter = process.argv.includes('--remove')
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const fileName = (name) => path.join(outDir, `${prefix}${name}.png`)
await fs.mkdir(outDir, { recursive: true })

const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' })
const page = await context.newPage()
const consoleErrors = []
const pageErrors = []
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text())
})
page.on('pageerror', (error) => pageErrors.push(error.message))

async function closeWelcome() {
  const dialog = page.getByRole('dialog', { name: '开始使用' })
  try {
    await dialog.waitFor({ state: 'visible', timeout: 500 })
  } catch {
    return
  }
  await dialog.getByRole('button', { name: '关闭' }).click()
  await dialog.waitFor({ state: 'hidden' })
}

async function settleToast() {
  await sleep(700)
  const toast = page.getByText(/无法创建默认工作区/).first()
  if (await toast.isVisible().catch(() => false)) {
    await toast.waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {})
  }
}

async function resetScroll() {
  await page.evaluate(() => {
    window.scrollTo(0, 0)
    let node = document.querySelector('.dsms-root')
    while (node) {
      if (node.scrollTop) node.scrollTop = 0
      node = node.parentElement
    }
  })
}

async function openHub() {
  await sleep(350)
  await closeWelcome()
  await page.getByRole('button', { name: '插件', exact: true }).click()
  await page.getByRole('tablist', { name: '插件视图' }).waitFor()
  await page.getByRole('tab', { name: '魔搭社区', exact: true }).click()
  await page.getByRole('tablist', { name: '魔搭社区功能' }).waitFor()
  await page.locator('.dsms-root').waitFor()
  await settleToast()
  await resetScroll()
}

async function chooseSection(name) {
  await closeWelcome()
  await page.getByRole('tablist', { name: '魔搭社区功能' }).getByRole('tab', { name, exact: true }).click()
  await page.getByRole('tabpanel', { name, exact: true }).waitFor()
  await resetScroll()
}

async function waitForOperation() {
  const dialog = page.getByRole('dialog', { name: '操作进度' })
  let outcome = 'reloaded'
  try {
    await dialog.waitFor({ state: 'visible', timeout: 5000 })
  } catch {
    return outcome
  }
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (!(await dialog.isVisible().catch(() => false))) {
      outcome = 'reloaded'
      break
    }
    const text = await dialog.innerText().catch(() => '')
    if (/操作失败|导入 DSH 模式失败|更新 DSH 模式失败/.test(text)) {
      throw new Error(`operation failed: ${text}`)
    }
    if (text.includes('DSH 已重新加载')) { outcome = 'reloaded'; break }
    if (text.includes('操作完成')) { outcome = 'done'; break }
    await sleep(500)
  }
  if (outcome === 'closed') return outcome
  const close = dialog.getByRole('button', { name: '关闭' }).last()
  if (await close.isVisible().catch(() => false)) await close.click()
  await dialog.waitFor({ state: 'hidden' })
  return outcome
}

async function installAgentFromUi() {
  await chooseSection('Agents')
  await page.getByRole('button', { name: /查看并导入|详情/ }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Test research agent' })
  await dialog.waitFor()
  assert.match(await dialog.innerText(), /可导入/)
  assert.match(await dialog.innerText(), /导入后请在新建会话的模式菜单中选择它/)
  await page.screenshot({ path: fileName('04-agent-import'), fullPage: false })
  await dialog.getByRole('button', { name: '导入为 DSH 模式', exact: true }).click()
  const outcome = await waitForOperation()
  await waitForHostState((entries) => entries.some((entry) => entry.kind === 'agent' && entry.live?.ready === true), 'ready Agent mode')
  await sleep(2800)
  return outcome
}

async function reloadAndOpenHub() {
  await page.reload({ waitUntil: 'domcontentloaded' })
  await sleep(900)
  await closeWelcome()
  await page.getByRole('button', { name: '插件', exact: true }).waitFor({ timeout: 30000 })
  await openHub()
}

async function hostInstallations() {
  try {
    return await page.evaluate(async () => {
      const response = await fetch('/api/modelscope', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ method: 'installations', payload: {} }),
      })
      return await response.json()
    })
  } catch {
    return null
  }
}

async function waitForHostState(predicate, label) {
  let last
  for (let attempt = 0; attempt < 100; attempt += 1) {
    last = await hostInstallations()
    if (last?.ok && predicate(last.value)) return last.value
    await sleep(500)
  }
  throw new Error(`Host state did not reach ${label}: ${JSON.stringify(last)}`)
}

await page.goto(url, { waitUntil: 'domcontentloaded' })
await page.getByRole('button', { name: '插件', exact: true }).waitFor({ timeout: 30000 })
await openHub()

const pluginTabs = await page.getByRole('tablist', { name: '插件视图' }).getByRole('tab').allTextContents()
assert.equal(pluginTabs.filter((label) => label.trim() === '魔搭社区').length, 1, 'the plugin contributes exactly one top-level tab')
for (const old of ['MCP', 'Skills', 'Agents']) assert.ok(!pluginTabs.includes(old), `old top-level tab ${old} is gone`)
const sectionTabs = await page.getByRole('tablist', { name: '魔搭社区功能' }).getByRole('tab').allTextContents()
assert.deepEqual(sectionTabs.map((label) => label.trim()), ['MCP', 'Skills', 'Agents'])
assert.equal(await page.getByRole('tablist', { name: '魔搭社区功能' }).getByRole('tab', { selected: true }).innerText(), 'MCP')
await resetScroll()
await page.screenshot({ path: fileName('01-mcp'), fullPage: false })

const mcpTab = page.getByRole('tab', { name: 'MCP', exact: true })
await mcpTab.focus()
await page.keyboard.press('ArrowRight')
assert.equal(await page.getByRole('tablist', { name: '魔搭社区功能' }).getByRole('tab', { selected: true }).innerText(), 'Skills')
assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Skills')
await page.getByText('Demo skill', { exact: true }).waitFor()
await resetScroll()
await page.screenshot({ path: fileName('02-skills'), fullPage: false })

const beforeEnd = await page.evaluate(() => ({ tag: document.activeElement?.tagName, role: document.activeElement?.getAttribute('role'), text: document.activeElement?.textContent }))
if (!process.argv.includes('--quiet') && beforeEnd.role !== 'tab') console.error('focus before End:', beforeEnd)
await page.keyboard.press('End')
assert.equal(await page.getByRole('tablist', { name: '魔搭社区功能' }).getByRole('tab', { selected: true }).innerText(), 'Agents')
assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Agents')
await page.getByText('Test research agent', { exact: true }).first().waitFor()
await resetScroll()
await page.screenshot({ path: fileName('03-agents'), fullPage: false })

await page.keyboard.press('Home')
await page.emulateMedia({ colorScheme: 'dark' })
await sleep(400)
await resetScroll()
await page.screenshot({ path: fileName('05-mcp-dark'), fullPage: false })
await page.emulateMedia({ colorScheme: 'light' })
await sleep(200)

await page.setViewportSize({ width: 390, height: 844 })
await chooseSection('MCP')
await sleep(300)
await resetScroll()
const hubBox = await page.locator('.dsms-root').boundingBox()
assert.ok(hubBox && hubBox.x >= 0 && hubBox.x + hubBox.width <= 391, `mobile hub overflows viewport: ${JSON.stringify(hubBox)}`)
const pageOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
assert.equal(pageOverflow, false, 'mobile page has horizontal overflow')
await page.screenshot({ path: fileName('06-mcp-mobile'), fullPage: false })

await page.setViewportSize({ width: 1440, height: 900 })
await sleep(300)
const installOutcome = await installAgentFromUi()
await reloadAndOpenHub()
await chooseSection('Agents')
await page.getByText('已安装', { exact: true }).first().waitFor()
await page.getByText('该模式已进入 DSH 模式列表，可在新建会话时选择。', { exact: true }).waitFor()
await page.getByRole('button', { name: /查看并导入|详情/ }).first().waitFor()
const removeButtons = await page.getByRole('button', { name: '移除', exact: true }).count()
assert.ok(removeButtons >= 1, 'installed Agent exposes a removal action')
await resetScroll()
await page.screenshot({ path: fileName('03-agents'), fullPage: false })

await page.getByRole('button', { name: '新建会话', exact: true }).first().click()
await closeWelcome()
await settleToast()
const modeButton = page.getByRole('button', { name: '标准模式', exact: true }).or(page.getByRole('button', { name: 'Test research agent', exact: true })).first()
await modeButton.waitFor()
if ((await modeButton.innerText()) === '标准模式') {
  await modeButton.click()
  const item = page.getByRole('menuitem', { name: /Test research agent/ })
  await item.waitFor()
  await settleToast()
  await page.screenshot({ path: fileName('07-agent-mode'), fullPage: false })
  await item.click()
}
await page.getByRole('button', { name: 'Test research agent', exact: true }).waitFor()

let removalOutcome = 'not-requested'
if (removeAfter) {
  await openHub()
  await chooseSection('Agents')
  await page.getByRole('button', { name: '移除', exact: true }).click()
  const confirmation = page.getByRole('dialog', { name: '移除已导入资源' })
  await confirmation.waitFor()
  await confirmation.getByRole('button', { name: '确认', exact: true }).click()
  removalOutcome = await waitForOperation()
  await waitForHostState((entries) => !entries.some((entry) => entry.kind === 'agent'), 'removed Agent mode')
  await reloadAndOpenHub()
  await chooseSection('Agents')
  await sleep(1200)
  assert.equal(await page.getByRole('button', { name: '移除', exact: true }).count(), 0, 'Agent is gone from installed DSH state')
  assert.equal(await page.getByText('还没有导入任何资源。', { exact: true }).count(), 1)
}

await closeWelcome()
const fatalErrors = [...pageErrors, ...consoleErrors.filter((text) => !/ERR_CONNECTION_(REFUSED|RESET)|Failed to load resource: net::ERR_/.test(text))]
assert.deepEqual(pageErrors, [], `page errors: ${pageErrors.join('\n')}`)
assert.deepEqual(fatalErrors, [], `console errors: ${fatalErrors.join('\n')}`)

console.log(JSON.stringify({
  url,
  pluginTabs,
  sectionTabs,
  installOutcome,
  removalOutcome,
  screenshots: prefix ? `prefix ${prefix}` : 'standard names',
  consoleErrors,
  pageErrors,
}, null, 2))
await context.close()
await browser.close()
