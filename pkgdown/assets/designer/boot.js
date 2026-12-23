// Startup-only options run before the same scripts used by glass_app().
(() => {
  let settings;
  try {
    settings = window.parent.studioPreview?.();
  } catch { /* A stand-alone preview can still use the defaults. */ }
  const options = settings || {design:'adaptive',preset:'auto',motion:true,mobile:true};
  const root = document.documentElement;
  for (const [key,value] of Object.entries(options)) {
    const prop = ('glass_' + key).replace(/_([a-z])/g,(_,c)=>c.toUpperCase());
    root.dataset[prop] = String(value);
  }
  root.dataset.glassMode = options.preset;
  root.dataset.glassMaterial = 'regular';
  root.dataset.glassPersist = 'false';
  root.dataset.glassPreset = options.preset === 'auto'
    ? (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light') : options.preset;
  root.dataset.glassApple = String(/Mac|iPhone|iPad|iPod/.test(navigator.platform || ''));
  if (options.mobile) {
    const mobile = document.createElement('script');
    mobile.src='engine/glass-mobile.js';
    mobile.async=false;
    document.head.append(mobile);
  }
})();
