import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = process.cwd();
const DOCS_SCREENSHOTS = path.join(ROOT_DIR, 'docs', 'screenshots');

/**
 * Finds an available Chromium or Chrome executable in the environment.
 */
export function findBrowser(customPath = null) {
  if (customPath && fs.existsSync(customPath)) {
    return customPath;
  }
  if (process.env.CHROME_BIN && fs.existsSync(process.env.CHROME_BIN)) {
    return process.env.CHROME_BIN;
  }
  if (process.env.PUPPETEER_EXECUTABLE_PATH && fs.existsSync(process.env.PUPPETEER_EXECUTABLE_PATH)) {
    return process.env.PUPPETEER_EXECUTABLE_PATH;
  }

  const candidates = [
    'google-chrome',
    'google-chrome-stable',
    'chromium',
    'chromium-browser',
    'chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ];

  for (const candidate of candidates) {
    if (path.isAbsolute(candidate)) {
      if (fs.existsSync(candidate)) return candidate;
    } else {
      try {
        const stdout = execSync(`which ${candidate} 2>/dev/null`, { encoding: 'utf8' }).trim();
        if (stdout && fs.existsSync(stdout)) {
          return stdout;
        }
      } catch {
        // Continue searching
      }
    }
  }

  return null;
}

/**
 * Generates screenshots of Mudpie extension popup and options pages.
 */
export function generateScreenshots(options = {}) {
  const rootDir = options.rootDir || ROOT_DIR;
  const outputDir = options.outputDir || path.join(rootDir, 'docs', 'screenshots');
  const tmpDir = path.join(rootDir, '.tmp_screenshots');
  const browser = findBrowser(options.browserPath);

  if (!browser) {
    const msg = 'No Chrome/Chromium executable found for screenshot generation.';
    if (options.requireBrowser) {
      throw new Error(msg);
    }
    console.warn(`[WARN] ${msg} Skipping screenshot generation.`);
    return [];
  }

  const pkgPath = path.join(rootDir, 'package.json');
  let version = options.version || '1.0.0';
  if (!options.version && fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      version = pkg.version || version;
    } catch {
      // fallback
    }
  }

  fs.mkdirSync(outputDir, { recursive: true });
  fs.mkdirSync(tmpDir, { recursive: true });

  const popupCssPath = path.join(rootDir, 'packages/extensions/shared/popup/popup.css');
  const optionsCssPath = path.join(rootDir, 'packages/extensions/shared/options/options.css');
  const icon32Path = path.join(rootDir, 'packages/extensions/shared/icons/icon-32.png');
  const icon48Path = path.join(rootDir, 'packages/extensions/shared/icons/icon-48.png');

  const popupCss = fs.existsSync(popupCssPath) ? fs.readFileSync(popupCssPath, 'utf8') : '';
  const optionsCss = fs.existsSync(optionsCssPath) ? fs.readFileSync(optionsCssPath, 'utf8') : '';
  const iconBase64 = fs.existsSync(icon32Path) ? fs.readFileSync(icon32Path).toString('base64') : '';
  const icon48Base64 = fs.existsSync(icon48Path) ? fs.readFileSync(icon48Path).toString('base64') : '';

  // 1. Popup Discussions HTML
  const popupDiscussionsHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Mudpie - Discussions</title>
  <style>
    ${popupCss}
    html, body {
      margin: 0;
      padding: 0;
      width: 420px;
      background: var(--bg-app);
      overflow: hidden;
    }
  </style>
</head>
<body>
  <div class="app-container" style="min-height: auto; padding-bottom: 12px;">
    <!-- Header -->
    <header class="app-header">
      <div class="brand">
        <img src="data:image/png;base64,${iconBase64}" alt="Mudpie" class="brand-logo" width="22" height="22">
        <h1 class="brand-title">Mudpie</h1>
        <span class="protocol-badge">MUDP</span>
      </div>
      <div class="header-actions">
        <button id="refreshBtn" class="icon-btn" title="Refresh discussions" aria-label="Refresh">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
          </svg>
        </button>
        <button id="openOptionsBtn" class="icon-btn" title="Settings" aria-label="Settings">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
        </button>
      </div>
    </header>

    <!-- Page Context Card -->
    <section class="context-card">
      <div class="context-title" id="pageTitle">Decentralized Social Networks: The Future of the Open Web</div>
      <div class="context-url-row">
        <span class="url-text" id="canonicalUrlDisplay" title="Canonical URL">https://example.org/articles/decentralized-social-networks</span>
        <button id="copyUrlBtn" class="small-action-btn" title="Copy URL">Copy</button>
      </div>
      <div class="context-meta-row">
        <div class="identifier-tag" id="identifierBadge" title="Click to copy discussion tag">
          <span class="tag-hash">#MUDP_2gcm_O6eB2sV</span>
        </div>
        <div class="instance-select-wrapper">
          <select id="instanceSelect" class="instance-select" title="Selected Mastodon instance for discovery">
            <option value="mastodon.social" selected>mastodon.social</option>
            <option value="fosstodon.org">fosstodon.org</option>
          </select>
        </div>
      </div>
    </section>

    <!-- Navigation Tabs -->
    <nav class="nav-tabs">
      <button class="tab-btn active" id="tabDiscussions" data-tab="discussions">
        Discussions <span class="tab-badge" id="discussionsCount">2</span>
      </button>
      <button class="tab-btn" id="tabCompose" data-tab="compose">
        New Post
      </button>
    </nav>

    <!-- Tab 1: Discussions List -->
    <main class="tab-pane active" id="paneDiscussions">
      <div id="postsList" class="posts-list">
        <!-- Post 1 -->
        <article class="post-card">
          <div class="post-header">
            <div class="post-avatar-placeholder" style="width:36px;height:36px;border-radius:50%;background:#6364ff;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:14px;flex-shrink:0;">A</div>
            <div class="post-author-meta">
              <a href="#" class="post-author-name">Alice Smith</a>
              <div class="post-author-handle">@alice@mastodon.social</div>
            </div>
            <a href="#" class="post-time">2h</a>
          </div>
          <div class="post-content">
            <p>Great read on how MUDP enables decentralized discussions across the open web without centralized tracking!</p>
            <p><a href="https://example.org/articles/decentralized-social-networks" style="color:var(--primary);text-decoration:none;">https://example.org/articles/decentralized-social-networks</a></p>
            <p><span style="color:var(--primary);">#MUDP</span> <span style="color:var(--primary);">#MUDP_2gcm_O6eB2sV</span></p>
          </div>
          <div class="post-footer">
            <div class="post-stats">
              <span class="post-stat-item">💬 3</span>
              <span class="post-stat-item">🔁 12</span>
              <span class="post-stat-item">⭐ 28</span>
            </div>
            <a href="#" class="post-open-link">View on Mastodon ↗</a>
          </div>
        </article>

        <!-- Post 2 -->
        <article class="post-card">
          <div class="post-header">
            <div class="post-avatar-placeholder" style="width:36px;height:36px;border-radius:50%;background:#10b981;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:14px;flex-shrink:0;">B</div>
            <div class="post-author-meta">
              <a href="#" class="post-author-name">Bob Doe</a>
              <div class="post-author-handle">@bob@fosstodon.org</div>
            </div>
            <a href="#" class="post-time">5h</a>
          </div>
          <div class="post-content">
            <p>Really like the deterministic URL hash-based approach to linking Fediverse posts to any webpage.</p>
          </div>
          <div class="post-footer">
            <div class="post-stats">
              <span class="post-stat-item">💬 1</span>
              <span class="post-stat-item">🔁 4</span>
              <span class="post-stat-item">⭐ 9</span>
            </div>
            <a href="#" class="post-open-link">View on Mastodon ↗</a>
          </div>
        </article>
      </div>
    </main>

    <!-- Footer -->
    <footer class="app-footer">
      <span class="footer-note">Mastodon URL Discussion Protocol v${version}</span>
      <a href="https://github.com/notbern/mudpie" class="footer-link">RFC-MUDP-0002</a>
    </footer>
  </div>
</body>
</html>`;

  // 2. Popup Compose HTML
  const popupComposeHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Mudpie - Compose</title>
  <style>
    ${popupCss}
    html, body {
      margin: 0;
      padding: 0;
      width: 420px;
      background: var(--bg-app);
      overflow: hidden;
    }
  </style>
</head>
<body>
  <div class="app-container" style="min-height: auto; padding-bottom: 12px;">
    <!-- Header -->
    <header class="app-header">
      <div class="brand">
        <img src="data:image/png;base64,${iconBase64}" alt="Mudpie" class="brand-logo" width="22" height="22">
        <h1 class="brand-title">Mudpie</h1>
        <span class="protocol-badge">MUDP</span>
      </div>
      <div class="header-actions">
        <button id="refreshBtn" class="icon-btn" title="Refresh discussions" aria-label="Refresh">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
          </svg>
        </button>
        <button id="openOptionsBtn" class="icon-btn" title="Settings" aria-label="Settings">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
        </button>
      </div>
    </header>

    <!-- Page Context Card -->
    <section class="context-card">
      <div class="context-title" id="pageTitle">Decentralized Social Networks: The Future of the Open Web</div>
      <div class="context-url-row">
        <span class="url-text" id="canonicalUrlDisplay" title="Canonical URL">https://example.org/articles/decentralized-social-networks</span>
        <button id="copyUrlBtn" class="small-action-btn" title="Copy URL">Copy</button>
      </div>
      <div class="context-meta-row">
        <div class="identifier-tag" id="identifierBadge" title="Click to copy discussion tag">
          <span class="tag-hash">#MUDP_2gcm_O6eB2sV</span>
        </div>
        <div class="instance-select-wrapper">
          <select id="instanceSelect" class="instance-select" title="Selected Mastodon instance for discovery">
            <option value="mastodon.social" selected>mastodon.social</option>
            <option value="fosstodon.org">fosstodon.org</option>
          </select>
        </div>
      </div>
    </section>

    <!-- Navigation Tabs -->
    <nav class="nav-tabs">
      <button class="tab-btn" id="tabDiscussions" data-tab="discussions">
        Discussions <span class="tab-badge" id="discussionsCount">2</span>
      </button>
      <button class="tab-btn active" id="tabCompose" data-tab="compose">
        New Post
      </button>
    </nav>

    <!-- Tab 2: Compose Post -->
    <section class="tab-pane active" id="paneCompose">
      <form id="composeForm" class="compose-form">
        <div class="form-group">
          <label for="commentInput">Your Comment</label>
          <textarea id="commentInput" rows="2" placeholder="What are your thoughts on this URL?">Fascinating analysis of protocol-level discussion discovery on Mastodon.</textarea>
        </div>

        <div class="form-group">
          <label for="cwInput">Content Warning (optional)</label>
          <input type="text" id="cwInput" placeholder="Spoiler / content warning">
        </div>

        <!-- Live MUDP Preview -->
        <div class="preview-box">
          <div class="preview-header">MUDP Post Preview</div>
          <div class="preview-body" id="postPreviewText" style="white-space: pre-wrap; font-size: 11px;">Fascinating analysis of protocol-level discussion discovery on Mastodon.

https://example.org/articles/decentralized-social-networks

#MUDP
#MUDP_2gcm_O6eB2sV</div>
        </div>

        <div class="compose-actions">
          <button type="submit" id="shareWebBtn" class="btn btn-primary">
            Open Web Composer ↗
          </button>
        </div>
      </form>
    </section>

    <!-- Footer -->
    <footer class="app-footer">
      <span class="footer-note">Mastodon URL Discussion Protocol v${version}</span>
      <a href="https://github.com/notbern/mudpie" class="footer-link">RFC-MUDP-0002</a>
    </footer>
  </div>
</body>
</html>`;

  // 3. Options Settings HTML
  const optionsSettingsHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Mudpie Settings</title>
  <style>
    ${optionsCss}
    html, body {
      margin: 0;
      padding: 0;
      background: var(--bg-app);
    }
    .options-container {
      padding: 24px 20px;
      max-width: 600px;
      margin: 0 auto;
    }
  </style>
</head>
<body>
  <div class="options-container">
    <header class="options-header">
      <div class="brand">
        <img src="data:image/png;base64,${icon48Base64}" alt="Mudpie" width="32" height="32">
        <div>
          <h1>Mudpie Settings</h1>
          <p class="subtitle">Mastodon URL Discussion Protocol (MUDP) Preferences</p>
        </div>
      </div>
    </header>

    <main class="options-content">
      <form id="settingsForm">
        <!-- Instance Section -->
        <section class="card">
          <h2>Mastodon Instance (RFC-MUDP Section 10)</h2>
          <p class="section-desc">MUDP operates directly with standard Mastodon instances without central servers.</p>

          <div class="form-group">
            <label for="defaultInstance">Default Home Instance</label>
            <input type="text" id="defaultInstance" value="mastodon.social" placeholder="e.g. your-instance.social" required>
            <span class="field-hint">The primary Mastodon server to query for URL discussions.</span>
          </div>

          <div class="form-group">
            <label for="knownInstancesInput">Quick-Switch Instances (comma-separated)</label>
            <input type="text" id="knownInstancesInput" value="mastodon.social, fosstodon.org, infosec.exchange" placeholder="e.g. instance1.social, instance2.org">
            <span class="field-hint">Instances available in the popup quick-switch dropdown.</span>
          </div>
        </section>

        <!-- Protocol & Post Preferences -->
        <section class="card">
          <h2>Throttling & Discovery Preferences (RFC Section 11)</h2>
          <p class="section-desc">Client-side caching protects home instances from API flooding. Per RFC Section 11, background auto-fetching is strictly prohibited (MUST NOT).</p>

          <div class="form-group">
            <label for="cacheTtlMinutes">Local Cache TTL (minutes, 15–60)</label>
            <input type="number" id="cacheTtlMinutes" min="15" max="60" value="30">
            <span class="field-hint">Duration to cache discussion responses per URL (RFC Section 11 specifies 15–60 minute TTLs).</span>
          </div>
        </section>

        <div class="form-actions">
          <button type="submit" class="btn btn-primary" id="saveBtn">Save Settings</button>
          <button type="button" class="btn btn-secondary" id="resetBtn">Reset to Defaults</button>
          <span id="saveStatus" class="save-status"></span>
        </div>
      </form>
    </main>

    <footer class="options-footer">
      <span>Mudpie Browser Extension v${version}</span>
      <a href="https://github.com/notbern/mudpie">RFC-MUDP-0002 Specification</a>
    </footer>
  </div>
</body>
</html>`;

  const files = [
    {
      name: 'popup-discussions',
      html: popupDiscussionsHtml,
      width: 420,
      height: 620,
      out: path.join(outputDir, 'popup-discussions.png')
    },
    {
      name: 'popup-compose',
      html: popupComposeHtml,
      width: 420,
      height: 600,
      out: path.join(outputDir, 'popup-compose.png')
    },
    {
      name: 'options-settings',
      html: optionsSettingsHtml,
      width: 680,
      height: 780,
      out: path.join(outputDir, 'options-settings.png')
    }
  ];

  const generated = [];

  try {
    for (const item of files) {
      const htmlPath = path.join(tmpDir, `${item.name}.html`);
      fs.writeFileSync(htmlPath, item.html);
      
      const cmd = `"${browser}" --headless --disable-gpu --no-sandbox --disable-setuid-sandbox --disable-dev-shm-usage --window-size=${item.width},${item.height} --hide-scrollbars --screenshot="${item.out}" "${htmlPath}"`;
      execSync(cmd, { stdio: 'pipe' });
      
      if (fs.existsSync(item.out)) {
        generated.push(item.out);
        console.log(`Generated screenshot: ${path.relative(rootDir, item.out)}`);
      }
    }
  } finally {
    // Clean up temporary HTML files
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  return generated;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  try {
    console.log('Generating Mudpie Screenshots...');
    const results = generateScreenshots();
    console.log(`Successfully generated ${results.length} screenshots.`);
  } catch (err) {
    console.error('Screenshot generation failed:', err.message || err);
    process.exit(1);
  }
}
