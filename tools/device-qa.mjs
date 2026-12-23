// W3C WebDriver with an Appium server on the device lab workstation.
// Supply the actual device UDID. This script never creates a remote account
// or uploads the app or its screenshots to a device farm.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

const [platform, url, dest = 'device-results'] = process.argv.slice(2);
const { DEVICE_UDID, APPIUM_URL='http://127.0.0.1:4723' } = process.env;
if (!DEVICE_UDID || !['ios','android'].includes(platform) || !/^https?:\/\//.test(url || '')) {
  console.error('DEVICE_UDID=<id> node tools/device-qa.mjs ios|android http://host:3953 [output-dir]');
  process.exit(2);
}
const ios = platform === 'ios';
async function send(path, data, method = data ? 'POST' : 'GET') {
  const res = await fetch(APPIUM_URL.replace(/\/$/,'') + path, {
    method, headers:{'Content-Type':'application/json'},
    body:data ? JSON.stringify(data) : undefined,
    signal:AbortSignal.timeout(120000)
  });
  const payload = await res.json();
  if (!res.ok || payload.value?.error) throw new Error(payload.value?.message || res.statusText);
  return payload.value;
}
const {sessionId, capabilities} = await send('/session',{capabilities:{alwaysMatch:{
  platformName:ios ? 'iOS' : 'Android', browserName:ios ? 'Safari' : 'Chrome',
  'appium:automationName':ios ? 'XCUITest' : 'UiAutomator2',
  'appium:udid':DEVICE_UDID
}}});
const session = (path,data,method) => send('/session/'+sessionId+path,data,method);
const evaluate = (script,...args) => session('/execute/sync',{script,args});
async function waitFor(selector,text) {
  for (let i=0;i<80;i++) {
    if (await evaluate(`const el = document.querySelector(arguments[0]);
        return !!(el && el.getClientRects().length && (!arguments[1] ||
          el.textContent.includes(arguments[1])));`,selector,text || '')) return;
    await new Promise(resolve => setTimeout(resolve,250));
  }
  throw new Error('Device did not render ' + selector);
}
async function click(selector) {
  const node = await session('/element',{using:'css selector',value:selector});
  return session('/element/'+node['element-6066-11e4-a52e-4f735466cecf']+'/click',{});
}
const result = {platform,browser:capabilities.browserName, version:capabilities.browserVersion,
  system:capabilities.platformVersion || capabilities['appium:platformVersion'],
  date:new Date().toISOString(), screens:[]};
async function capture(label) {
  const measurements = await evaluate(`return {width:innerWidth,height:innerHeight,
    pageWidth:document.documentElement.scrollWidth, dpr:devicePixelRatio,
    targets:[...document.querySelectorAll('.sg-phone-nav button')].map(e=>e.getBoundingClientRect().height)}`);
  assert.ok(measurements.pageWidth <= measurements.width + 1, 'Document overflows the viewport');
  assert.equal(measurements.targets.length,3);
  assert.ok(measurements.targets.every(x => x >= 44),'Small navigation target');
  await fs.writeFile(dest+'/'+platform+'-'+label+'.png',Buffer.from(await session('/screenshot'),'base64'));
  result.screens.push({label,...measurements});
}
try {
  await fs.mkdir(dest,{recursive:true});
  await session('/url',{url});
  await waitFor('#visits','239');
  await capture('overview');
  await click('.collapse-toggle');
  await waitFor('.sg-drawer-close');
  await capture('sheet');
  await click('input[name=path][value=Marsh]');
  await waitFor('#visits','141');
  await click('.sg-drawer-close');
  await click('.sg-phone-nav button:nth-child(2)');
  await waitFor('#log','Marsh');
  await capture('table');
  await click('.sg-phone-nav button:first-child');
  await waitFor('#visits','141');
  await fs.writeFile(dest+'/'+platform+'.json',JSON.stringify(result,null,2)+'\n');
  console.log(result);
} finally {
  await session('',undefined,'DELETE');
}
