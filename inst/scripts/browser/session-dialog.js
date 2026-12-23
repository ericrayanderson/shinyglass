// Bootstrap ignores dismissals while the dialog is opening. The field can
// already be bound at that point. Listen before the action so a dialog
// without a transition cannot fire the event before the test is ready.
async function openSessionDialog(page, key) {
  const state=await page.evaluateHandle(()=>{
    const dialog={shown:false};
    window.jQuery(document).one('shown.bs.modal','#shiny-modal',()=>{dialog.shown=true;});
    return dialog;
  });
  try {
    const button=page.locator('#details');
    if(key)await button.press(key);
    else await button.click();
    await page.waitForFunction(dialog=>dialog.shown,state,{timeout:5000});
  } finally {
    await state.dispose();
  }
}

module.exports={openSessionDialog};
