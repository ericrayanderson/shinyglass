const {test,expect}=require('@playwright/test');
const cases=require('../../../pkgdown/assets/community/examples.json');
test.skip(!process.env.RUN_COMMUNITY,'Set RUN_COMMUNITY=1 to run the local-data dreamRs apps');
test.setTimeout(110000);

for (const [index,item] of cases.entries()) {
  const profile=require('../../../pkgdown/assets/community/presets/'+item.profile+'.json');
  for (const width of [1280,390]) for (const mode of ['light','dark']) {
    test(item.app+' '+width+' '+mode,async({page},info)=>{
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message+' '+(e.stack||'')));
      page.setDefaultTimeout(15000);
      await page.setViewportSize({width,height:width===390?844:854});
      await page.emulateMedia({colorScheme:mode});
      await page.goto('http://127.0.0.1:'+(4230+index)+'/?frame=0',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.Shiny?.shinyapp?.isConnected());
      const html=page.locator('html');
      await expect(html).toHaveAttribute('data-glass-preset',mode);
      await expect(html).toHaveAttribute('data-glass-primary',profile.settings.primary.toLowerCase());
      const {app}=item;
      if (app==='tdb-naissances') {
        await expect(page.locator('#card_n_naissances')).toHaveAccessibleName(/696\s?664/,{timeout:30000});
        await expect(page.locator('.apexcharts-line').first()).toBeVisible();
        const title=await page.locator('.apexcharts-title-text').first().boundingBox();
        const tools=await page.locator('.apexcharts-toolbar').first().boundingBox();
        expect(title.y+title.height<=tools.y+1 || title.x+title.width<tools.x).toBeTruthy();
        await expect(page.locator('.apexcharts-theme-light').first()).toHaveCSS('background-color','rgb(255, 255, 255)');
      } else if (app==='olympic-medals') {
        await expect(page.locator('#table .rt-table')).toContainText('Gold',{timeout:30000,ignoreCase:true});
        await expect(page.locator('#graph img')).toBeVisible({timeout:30000});
        await expect(page.locator('.Reactable').first()).toHaveCSS('box-shadow','none');
      } else if (app==='ratp-traffic') {
        await expect(page.locator('#carte .leaflet-interactive').first()).toBeAttached({timeout:30000});
        await expect(page.locator('#n_validation')).toContainText(/1\s155\s372\s670/,{timeout:30000});
        await expect(page.locator('#carte path[fill-opacity="1"]')).toHaveCount(301);
        await expect(page.locator('#carte .search-button')).toBeVisible();
        const ink=mode==='dark'?'rgb(247, 247, 250)':'rgb(22, 22, 24)';
        const station=page.locator('#info_ligne .list-group-item').first();
        await expect(station).toHaveCSS('color',ink);
        await expect(station).toHaveCSS('background-color',mode==='dark'?'rgb(28, 28, 30)':'rgb(255, 255, 255)');
        await expect(page.locator('.box:not(.box-solid) .box-header').first()).toHaveCSS('color',ink);
        await expect(page.locator('#graph_p_h_vacs .bb-title').first()).toHaveCSS('fill',ink);
        await expect(page.locator('#graph_p_h_vacs .bb-axis text').first()).toHaveCSS('fill',ink);
        if (width===390) {
          await expect(page.locator('.sg-phone-nav')).toBeVisible();
          const title=await page.locator('.navbar-brand').boundingBox();
          const picker=await page.locator('.bootstrap-select').first().boundingBox();
          expect(picker.y).toBeGreaterThanOrEqual(title.y+title.height-1);
        }
      }
      // Wait for Shiny, plots and vendor transitions. Never modify the
      // page or hide controls to produce a documentation image.
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForFunction(()=>!document.documentElement.classList.contains('shiny-busy') &&
        !document.querySelector('.recalculating'));
      await page.waitForTimeout(2400);
      if (app==='olympic-medals') {
        // Shiny can replace the initial plot as bslib finishes sizing its
        // columns. Check the current image after the redraw has settled.
        await page.waitForFunction(()=>{
          const plot=document.querySelector('#graph img');
          return plot?.complete && plot.naturalWidth>0;
        });
      }
      await expect(page.locator('.shiny-output-error:visible')).toHaveCount(0);
      expect(await html.evaluate(el=>el.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
      await page.screenshot({path:info.outputPath(item.app+'-'+width+'-'+mode+'.png'),animations:'disabled'});
      if (app==='tdb-naissances') {
        await page.locator('#tabs a[data-value="Data"]').click();
        await expect(page.locator('#tableau_data .rt-table')).toBeVisible({timeout:20000});
      } else if (app==='olympic-medals') {
        await expect(page.locator('#graph')).toHaveCSS('height','350px');
        await page.locator('#btn').click();
        const top=page.locator('#top');
        await expect(top).toBeVisible();
        await top.fill('5');
        await top.press('Tab');
        await expect(page.locator('#graph')).toHaveCSS('height','200px');
        await expect(page.locator('#graph img')).toBeVisible();
        await page.locator('.olympics-hero').click();
        await page.locator('#discipline .vscomp-toggle-button').click();
        await expect(page.locator('.vscomp-option:visible').first()).toBeVisible();
      } else if (app==='ratp-traffic') {
        // Check street layer selection without downloading tiles from the
        // providers every time we regenerate the documentation.
        const tiles=page.locator('#carte img.leaflet-tile');
        await expect(tiles).toHaveCount(0);
        await page.route(/(?:openstreetmap\.org|arcgisonline\.com)\//,route=>route.abort());
        for (const [value,url] of [['osm',/openstreetmap\.org/],['esri',/arcgisonline\.com/]]) {
          await page.locator('#basemap').selectOption(value);
          await expect(tiles.first()).toHaveAttribute('src',url);
        }
        await page.locator('#basemap').selectOption('none');
        await expect(tiles).toHaveCount(0);
        await page.locator('#carte .search-button').click();
        await page.locator('#carte input.search-input').pressSequentially('LOUVRE');
        await expect(page.locator('#carte .search-tip').first()).toContainText('LOUVRE');
        await page.locator('#carte input.search-input').press('Escape');
        await page.locator('#type_jour label').filter({hasText:'Vacances'}).click();
        await expect(page.locator('#n_validation')).toContainText(/827\s318\s039/);
        for (const [name,count,total] of [[/Ligne 1$/,25,/149\s270\s640/],[/Ligne 7bis$/,8,/8\s328\s206/]]) {
          await page.locator('.bootstrap-select .dropdown-toggle').first().click();
          await page.locator('.bootstrap-select li').filter({hasText:name}).first().click();
          await expect(page.locator('#n_validation')).toContainText(total);
          await expect(page.locator('#carte path[fill-opacity="1"]')).toHaveCount(count);
        }
        await expect(page.locator('#map_note')).toContainText('indisponible');
        await expect(page.locator('.shiny-output-error:visible')).toHaveCount(0);
      }
      expect(errors).toEqual([]);
    });
  }
}
