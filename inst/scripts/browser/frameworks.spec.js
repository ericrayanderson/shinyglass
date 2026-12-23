const {test, expect} = require('@playwright/test');
const {apps} = require('./framework-hosts');
test.skip(!process.env.RUN_FRAMEWORKS,'Set RUN_FRAMEWORKS=1 and install optional hosts');
test.setTimeout(90000);

async function visit(page,app) {
  const failures=[];
  page.on('pageerror',e=>failures.push(e.message));
  page.on('response',r=>{
    if (r.status()>=400 && !r.url().endsWith('/favicon.ico')) failures.push(r.status()+' '+r.url());
  });
  await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});
  await page.goto('http://127.0.0.1:'+apps[app]);
  await expect(page.locator('html')).toHaveAttribute('data-glass-preset','light',{timeout:30000});
  return async info=>{
    await expect(page.locator('#shiny-disconnected-overlay,.shiny-output-error:visible')).toHaveCount(0);
    await page.screenshot({path:info.outputPath(app+'.png')});
    await page.emulateMedia({colorScheme:'dark'});
    await expect(page.locator('html')).toHaveAttribute('data-glass-preset','dark');
    await page.screenshot({path:info.outputPath(app+'-dark.png')});
    expect(failures).toEqual([]);
  };
}

async function choose(page,name,option) {
  await page.locator(name+'-selectized').click();
  await page.locator('.selectize-dropdown:visible .option').filter({hasText:option}).first().click();
}

test('golem options and ordinary inputs survive launch',async({page},info)=>{
  const finish=await visit(page,'golem-glass');
  await expect(page.getByText('Field notes',{exact:true})).toBeVisible();
  await expect(page.locator('#result')).toHaveText('50 setosa flowers',{timeout:20000});
  await choose(page,'#group','virginica');
  await expect(page.locator('#result')).toHaveText('50 virginica flowers');
  await expect(page.locator('#scatter img')).toBeVisible();
  await finish(info);
});

test('Rhino keeps module namespaces and box imports',async({page},info)=>{
  const finish=await visit(page,'rhino-glass');
  await expect(page.locator('#app-count')).toHaveText('11 models',{timeout:20000});
  await choose(page,'#app-cyl','8');
  await expect(page.locator('#app-count')).toHaveText('14 models');
  await expect(page.locator('#app-cars tbody tr')).toHaveCount(14);
  await finish(info);
});

test('real QueryChat filters update DuckDB and DT without a model request',async({page},info)=>{
  const finish=await visit(page,'querychat-demo.R');
  await expect(page.locator('#metric_n')).toHaveText('150',{timeout:30000});
  await choose(page,'#species','setosa');
  await expect(page.locator('#metric_n')).toHaveText('50');
  await expect(page.locator('#metric_species')).toHaveText('1');
  await expect(page.locator('#sql_query')).toContainText('setosa');
  await expect(page.locator('#data_table tbody tr').first()).toContainText('setosa');
  await page.locator('#reset').click();
  await expect(page.locator('#metric_n')).toHaveText('150');
  await expect(page.locator('#metric_species')).toHaveText('3');
  await finish(info);
});

test('teal filters, nested layouts and module data stay usable',async({page},info)=>{
  const finish=await visit(page,'teal-glass-demo.R');
  await expect(page.locator('.teal-sidebar')).toBeVisible({timeout:30000});
  await expect(page.locator('.teal-widgets')).not.toHaveCount(0);
  const chooser=page.locator('select[id$="-module-dataname"]');
  await expect(chooser).toHaveValue('IRIS',{timeout:30000});
  await choose(page,'#'+await chooser.getAttribute('id'),'MTCARS');
  // gear = 3 is the initial teal slice. It excludes both Mazda models.
  await expect(page.locator('.teal-widgets pre').first()).toContainText('Hornet 4 Drive',{timeout:20000});
  await finish(info);
});

test('shinyreact receives real JSON and adopts the shadow root',async({page},info)=>{
  const finish=await visit(page,'shinyreact-glass');
  await expect(page.locator('#caption-text')).toContainText('20 bins',{timeout:20000});
  await page.locator('#bins').press('ArrowRight');
  await expect(page.locator('#caption-text')).toContainText('21 bins');
  await page.locator('#toggle-extra').click();
  await expect(page.locator('#extra-text')).toContainText('arrived as JSON');
  await expect(page.locator('#shadow-card')).toBeVisible();
  const ids=await page.locator('[id]').evaluateAll(nodes=>nodes.map(node=>node.id).filter(Boolean));
  expect(new Set(ids).size).toBe(ids.length);
  await finish(info);
});

test('feedback retains the original hint and busy modal stays interactive',async({page},info)=>{
  const finish=await visit(page,'feedback-glass.R');
  const field=page.locator('#size');
  await expect(page.locator('#summary')).toHaveText('40 observations',{timeout:20000});
  await expect(page.locator('#distribution img')).toBeVisible();
  await field.fill('130');
  await expect(page.locator('#size-text')).toContainText('whole number');
  await expect(field).toHaveAccessibleDescription(/Choose a whole number.*Enter a whole number/);
  await expect(page.locator('#size-text')).toHaveAttribute('role','status');
  await field.fill('17');
  await expect(field).toHaveAttribute('aria-describedby','size-hint');
  await expect(page.locator('#summary')).toHaveText('17 observations');
  await page.locator('#preview').click();
  await expect(page.locator('.shinybusy-modal-spinner')).toBeVisible();
  await page.locator('#cancel').click();
  await expect(page.locator('.shinybusy-modal-spinner')).toHaveCount(0);
  await page.locator('#preview').click();
  await expect(page.locator('#estimate')).toContainText('minutes',{timeout:10000});
  await expect(page.locator('.shinybusy-modal-spinner')).toHaveCount(0);
  await finish(info);
});
