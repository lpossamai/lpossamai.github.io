import { track } from './analytics.js';

const DEVTO_USERNAME = 'lpossamai';
const DEVTO_API_URL = `https://dev.to/api/articles?username=${DEVTO_USERNAME}&per_page=6`;
const DEVTO_PROFILE_URL = `https://dev.to/${DEVTO_USERNAME}`;

export async function initializeDevToFeed() {
  const list = document.getElementById('devto-feed');
  if (!list) return;

  list.setAttribute('aria-busy', 'true');
  list.replaceChildren(createStatusRow('Loading articles…'));
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(DEVTO_API_URL, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    const articles = Array.isArray(data) ? data.filter(isDevToArticle).slice(0, 6) : [];
    const rows = articles.map((article, index) => createRevisionRow(article, articles.length - index, index === 0));

    if (rows.length === 0) {
      list.replaceChildren(createStatusRow('No articles yet. Check back soon.'));
    } else {
      list.replaceChildren(...rows);
    }
  } catch (error) {
    track('devto_feed_failed', { reason: error?.name === 'AbortError' ? 'timeout' : String(error?.message || error) });
    list.replaceChildren(createStatusRow('Unable to load articles right now. ', {
      href: DEVTO_PROFILE_URL,
      text: 'Read them on dev.to'
    }));
  } finally {
    window.clearTimeout(timeout);
    list.setAttribute('aria-busy', 'false');
  }
}

function createRevisionRow(article, revNumber, isLatest) {
  const row = el('li', 'rev-row');
  if (isLatest) row.classList.add('rev-row--latest');

  const rev = el('span', 'rev-no', String(revNumber).padStart(2, '0'));

  // ISO dates, as on a drawing's revision table.
  const published = new Date(article.published_at);
  const date = el('time', 'rev-date');
  if (!Number.isNaN(published.getTime())) {
    date.dateTime = published.toISOString();
    date.textContent = published.toISOString().slice(0, 10);
  }

  const body = el('span', 'rev-body');
  const link = el('a', 'rev-title', sanitizePublicText(article.title || 'Technical article'));
  link.href = article.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  body.append(link);

  const description = sanitizePublicText(article.description || '').trim();
  if (description) {
    const excerpt = description.length > 150 ? `${description.slice(0, 150).trimEnd()}…` : description;
    body.append(el('span', 'rev-desc', excerpt));
  }

  const minutes = Number.parseInt(article.reading_time_minutes, 10);
  const read = el('span', 'rev-read', `${Number.isFinite(minutes) && minutes > 0 ? minutes : 1} min`);

  row.append(rev, date, body, read);
  return row;
}

function createStatusRow(message, link) {
  const row = el('li', 'rev-status', message);
  if (link) {
    const anchor = el('a', '', link.text);
    anchor.href = link.href;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    row.append(anchor);
  }
  return row;
}

function isDevToArticle(article) {
  try {
    const url = new URL(article?.url);
    return url.origin === 'https://dev.to' && !url.username && !url.password;
  } catch {
    return false;
  }
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function sanitizePublicText(text) {
  const replacements = [
    [/\bAmazon Web Services\b/gi, 'public cloud'],
    [/\bAmazon\b/gi, 'cloud provider'],
    [/\bAWS\b/g, 'cloud platform'],
    [/\bAzure\b/g, 'cloud platform'],
    [/\bMicrosoft\b/gi, 'cloud provider'],
    [/\bCloudFront\b/g, 'edge network'],
    [/\bEC2\b/g, 'virtual machines'],
    [/\bECS\b/g, 'container service'],
    [/\bEKS\b/g, 'managed Kubernetes'],
    [/\bFargate\b/g, 'serverless containers'],
    [/\bS3\b/g, 'object storage'],
    [/\bWAF\b/g, 'web firewall'],
    [/\bGitHub\b/g, 'code platform'],
    [/\bGitLab\b/g, 'CI platform'],
    [/\bOpenAI\b/g, 'model provider'],
    [/\bPinecone\b/g, 'vector database'],
    [/\bCohere\b/g, 'reranking provider']
  ];

  return replacements.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement), String(text));
}
