(() => {
  const fr = window.portfolioTranslations;
  const dictionary = {en: Object.fromEntries(Object.keys(fr).map(key => [key,key])), fr};
  const originals = new WeakMap();
  const labels = ['aria-label','alt','data-cursor','placeholder'];
  const excluded = 'script,style,noscript,.name-track,.intro-name,[data-site-lang]';
  let language;

  function translate(node, field, value, write) {
    const key = value.trim();
    const saved = originals.get(node) || {};
    const english = Object.hasOwn(fr,key) ? key : saved[field];
    if (!english || (key !== english && key !== fr[english])) return;
    saved[field] = english;
    originals.set(node,saved);
    const result = value.replace(key,dictionary[language][english]);
    if (result !== value) write(result);
  }
  function visit(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (!node.parentElement || node.parentElement.closest(excluded)) return;
      translate(node,'text',node.data,text => {node.data = text;});
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches(excluded)) return;
    for (const attr of labels) {
      if (node.hasAttribute(attr)) translate(node,attr,node.getAttribute(attr),value => node.setAttribute(attr,value));
    }
    const key = node.dataset.i18n;
    if (key && node.childNodes.length === 1 && node.firstChild.nodeType === Node.TEXT_NODE && dictionary[language][key]) {
      const value = dictionary[language][key];
      if (node.firstChild.data !== value) node.firstChild.data = value;
    } else {
      node.childNodes.forEach(visit);
    }
  }
  // Dialogs, sound status and gallery captions are also produced after startup.
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'childList') record.addedNodes.forEach(visit);
      else visit(record.target);
    }
  });
  function set(lang) {
    language = lang === 'fr' ? 'fr' : 'en';
    observer.disconnect();
    document.documentElement.lang = language;
    try {localStorage.setItem('portfolio-language',language);} catch {}
    document.dispatchEvent(new CustomEvent('portfolio:language',{detail:language}));
    document.querySelectorAll('[data-site-lang]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.siteLang === language)));
    visit(document.body);
    if (language === 'fr') observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:labels});
  }
  window.portfolioLanguage = {set};
  document.querySelectorAll('[data-site-lang]').forEach(button => button.addEventListener('click',() => set(button.dataset.siteLang)));
  let saved;
  try {saved = localStorage.getItem('portfolio-language');} catch {}
  set(saved);
})();
