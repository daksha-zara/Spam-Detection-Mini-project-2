(function(){
  // Simple auth gate: require login flag
  try {
    const logged = localStorage.getItem('demo_logged_in');
    if (!logged) {
      window.location.replace('index.html');
      return;
    }
  } catch (_) {
    // if storage blocked, just continue (demo)
  }

  const fileInput = document.getElementById('fileInput');
  const dropZone = document.getElementById('dropZone');
  const preview = document.getElementById('preview');
  const clearBtn = document.getElementById('clearBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  const welcomeText = document.getElementById('welcomeText');
  const messageBox = document.getElementById('messageBox');
  const analyzeBtn = document.getElementById('analyzeBtn');

  // Show who is signed in
  try {
    const email = localStorage.getItem('demo_login_email');
    if (email) welcomeText.textContent = `Signed in as ${email}`;
  } catch (_) {}

  function extractUrls(text){
    if (!text) return [];
    const urls = new Set();
    const urlRegex = /(https?:\/\/[^\s)]+)|(www\.[^\s)]+)/gi;
    const domainRegex = /\b([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(?:\/[\w#?=&%.-]*)?/g;
    let m;
    while ((m = urlRegex.exec(text)) !== null) {
      const u = (m[0] || '').trim();
      if (u) urls.add(u.startsWith('http') ? u : `https://${u}`);
    }
    while ((m = domainRegex.exec(text)) !== null) {
      const u = (m[0] || '').trim();
      if (u) urls.add(u.startsWith('http') ? u : `https://${u}`);
    }
    return Array.from(urls);
  }

  function classify(content, urls, opts={}){
    const txt = (content || '').toLowerCase();
    const reasons = [];

    // Presence of urgency-related keywords
    const riskyPhrases = ['urgent','verify','blocked','account locked','reset now','click now','limited time','winner','free','prize','gift','claim','bitcoin','crypto','bank'];
    if (riskyPhrases.some(w => txt.includes(w))) reasons.push('Urgency/enticing keywords in message');

    const shorteners = ['bit.ly','tinyurl.com','t.co','goo.gl','rb.gy','is.gd','cutt.ly','ow.ly'];
    const brandMap = {
      paypal: 'paypal.com',
      paytm: 'paytm.com',
      microsoft: 'microsoft.com',
      google: 'google.com'
    };

    let parsedAny = false;
    (urls || []).forEach(u => {
      try {
        const url = new URL(u);
        parsedAny = true;
        const host = url.hostname.toLowerCase();

        // No HTTPS or invalid scheme
        if (!url.protocol.startsWith('https')) reasons.push('No HTTPS (insecure http://)');

        // IP address instead of domain
        if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) reasons.push('IP address used instead of domain');

        // Punycode / IDN homograph risk
        if (host.includes('xn--')) reasons.push('Suspicious IDN (punycode) domain');

        // URL shorteners used
        if (shorteners.includes(host)) reasons.push('URL shortener used (possible redirect)');

        // Unknown or suspicious domain name (heuristics)
        const hyphens = (host.match(/-/g) || []).length;
        const digits = (host.match(/\d/g) || []).length;
        if (hyphens >= 2 || digits >= 3 || /\d$/.test(host)) {
          reasons.push('Suspicious-looking domain name');
        }

        // Mismatch with trusted brand names / Fake brand usage
        Object.entries(brandMap).forEach(([brand, official]) => {
          if (host.includes(brand) && !(host === official || host.endsWith('.' + official))) {
            reasons.push(`Possible fake brand usage: references ${brand} but not ${official}`);
          }
        });

        // QR code redirects to unknown URL (context from analyzer)
        if (opts.qr) {
          reasons.push('QR code leads to external URL (verify domain)');
        }
      } catch(_) {
        reasons.push('Unparseable URL');
      }
    });

    // Multiple redirects cannot be confirmed client-side; treat shorteners as proxy
    if (!parsedAny && (opts.qr)) {
      reasons.push('QR code with unverified target');
    }

    return { isSpam: reasons.length > 0, reasons };
  }

  // Trusted domains list (edit to your needs)
  const TRUSTED_DOMAINS = ['kongu.ac.in','microsoft.com','google.com','wikipedia.org','example.com'];

  function isTrustedDomain(host){
    return TRUSTED_DOMAINS.some(d => host === d || host.endsWith('.' + d));
  }
  function isIpHost(host){ return /^\d+\.\d+\.\d+\.\d+$/.test(host); }
  function isHttps(url){ try { return new URL(url).protocol === 'https:'; } catch(_) { return false; } }
  function isShortener(host){ return ['bit.ly','tinyurl.com','t.co','goo.gl','rb.gy','is.gd','cutt.ly','ow.ly'].includes(host); }

  function findSafeTrustedUrl(text, urls){
    const txt = (text || '').toLowerCase();
    const riskyPhrases = ['urgent','verify','blocked','account locked','reset now','click now','limited time','winner','free','prize','gift','claim','bitcoin','crypto','bank'];
    if (riskyPhrases.some(w => txt.includes(w))) return null; // message contains risky wording
    for (const u of urls || []){
      try {
        const url = new URL(u);
        const host = url.hostname.toLowerCase();
        if (!isHttps(u)) continue; // require https
        if (isIpHost(host)) continue; // no raw IPs
        if (host.includes('xn--')) continue; // no punycode
        if (!isTrustedDomain(host)) continue; // must be within trusted domains
        if (isShortener(host)) continue; // avoid shorteners
        return u;
      } catch(_) { /* skip */ }
    }
    return null;
  }

  async function analyzeImage(dataUrl, file, container){
    const status = document.createElement('div');
    status.className = 'muted';
    status.textContent = 'Analyzing image…';
    container.appendChild(status);

    let ocrText = '';
    let qrUrl = '';
    try {
      // QR detection
      const img = await new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = dataUrl;
      });
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      if (window.jsQR) {
        const code = window.jsQR(imgData.data, imgData.width, imgData.height);
        if (code && code.data) {
          // If QR content looks like a URL, use it
          const maybe = code.data.trim();
          if (/^(https?:\/\/|www\.)/i.test(maybe) || /\.[a-z]{2,}/i.test(maybe)) {
            qrUrl = maybe.startsWith('http') ? maybe : `https://${maybe}`;
          }
        }
      }
    } catch(_) {}

    try {
      if (window.Tesseract) {
        const res = await window.Tesseract.recognize(dataUrl, 'eng');
        ocrText = (res && res.data && res.data.text) ? res.data.text : '';
      }
    } catch(_) {}

    const urls = extractUrls(`${ocrText}\n${qrUrl || ''}`);
    const verdict = classify(ocrText, urls, { qr: !!qrUrl });
    status.textContent = verdict.isSpam ? `Potential spam/phishing detected: ${verdict.reasons.join('; ')}` : `Looks safe${urls.length ? '' : ' (no URL found)'}`;

    if (!verdict.isSpam && urls.length) {
      const safe = findSafeTrustedUrl(ocrText, urls);
      if (safe) {
        alert(`Safe URL detected: ${safe}`);
      } else {
        status.textContent += ' — No safe trusted URL found';
      }
    }
  }

  function renderFiles(files){
    if (!files || !files.length) return;
    Array.from(files).forEach(file => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        const url = reader.result;
        const item = document.createElement('div');
        item.className = 'item';
        item.innerHTML = `
          <img alt="Preview" src="${url}"/>
          <div class="muted" title="${file.name}">${file.name}</div>
        `;
        preview.prepend(item);
        analyzeImage(url, file, item);
      };
      reader.readAsDataURL(file);
    });
  }

  // File input selection
  fileInput.addEventListener('change', (e) => {
    renderFiles(e.target.files);
    // reset input to allow re-uploading same file again
    fileInput.value = '';
  });

  // Drag & drop
  ;['dragenter','dragover'].forEach(evt => {
    dropZone.addEventListener(evt, (e) => { e.preventDefault(); e.stopPropagation(); dropZone.classList.add('drag'); });
  });
  ;['dragleave','drop'].forEach(evt => {
    dropZone.addEventListener(evt, (e) => { e.preventDefault(); e.stopPropagation(); dropZone.classList.remove('drag'); });
  });
  dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt?.files;
    renderFiles(files);
  });

  // Clear previews
  clearBtn.addEventListener('click', () => {
    preview.innerHTML = '';
  });

  // Analyze free-text message
  analyzeBtn?.addEventListener('click', () => {
    const text = (messageBox?.value || '').trim();
    if (!text) { alert('Please enter some text to analyze.'); return; }
    const urls = extractUrls(text);
    const verdict = classify(text, urls);
    if (verdict.isSpam) {
      alert('Potential spam/phishing detected: ' + verdict.reasons.join('; '));
      return;
    }
    if (urls.length) {
      const safe = findSafeTrustedUrl(text, urls);
      if (safe) {
        alert(`Safe URL detected: ${safe}`);
      } else {
        alert('No safe trusted URL found.');
      }
    } else {
      alert('No URL found. Message looks safe.');
    }
  });

  // Logout
  logoutBtn.addEventListener('click', () => {
    try { localStorage.removeItem('demo_logged_in'); } catch(_) {}
    window.location.href = 'index.html';
  });
})();
