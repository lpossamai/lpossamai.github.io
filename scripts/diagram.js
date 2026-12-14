import { track } from './analytics.js';

const PART_DETAILS = {
  edge: ['Detail 1', 'Edge: TLS everywhere, WAF rules, and CDN caching in front of every public entry point.'],
  zone: ['Detail', 'Landing zone: account and subscription vending, segmented networks, and guardrails as code across every environment.'],
  guardrails: ['Detail 2', 'Guardrails: least-privilege IAM, network segmentation, and centralized audit logging built into the foundation.'],
  k8s: ['Detail 3', 'Kubernetes platform: hardened clusters and container runtimes with policy enforced before anything runs.'],
  pipeline: ['Detail 4', 'Ingest and embed: document ingestion and embedding workflows that feed the retrieval layer.'],
  hybrid: ['Detail 4', 'Hybrid retrieval: full-text and vector search side by side, so exact terms and meaning both count.'],
  rerank: ['Detail 4', 'Rank fusion: reciprocal rank fusion plus reranking merges both result sets into one ordered context.'],
  llm: ['Detail 5', 'Model invocation: every LLM call lands in an audit trail, with a human in the loop where it matters.'],
  cicd: ['Detail 6', 'CI/CD: policy checks, security scanning, and cost gates block risky changes before merge.'],
  observe: ['Detail 7', 'Observability: metrics, traces, and logs linked end to end and measured against SLOs.']
};

export function initializeDrawing() {
  const dialog = document.getElementById('diagram');
  const open = document.getElementById('open-diagram');
  const figure = document.getElementById('drawing');
  const plan = figure.querySelector('.plan');

  open.hidden = false;
  open.addEventListener('click', () => dialog.showModal());
  document.getElementById('close-diagram').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => showDetail(null));

  const refEl = document.getElementById('drawing-detail-ref');
  const textEl = document.getElementById('drawing-detail-text');
  const defaultRef = refEl?.textContent || '';
  const defaultText = textEl?.textContent || '';
  const parts = figure.querySelectorAll('.part');
  const picker = document.getElementById('component');
  const inspected = new Set();

  function showDetail(part) {
    picker.value = part?.dataset.part || '';
    const detail = PART_DETAILS[picker.value];
    if (detail && !inspected.has(part.dataset.part)) {
      inspected.add(part.dataset.part);
      track('drawing_part_inspected', { part: part.dataset.part });
    }
    parts.forEach(p => p.classList.toggle('is-active', p === part));
    figure.classList.toggle('has-active', Boolean(detail));
    if (refEl) refEl.textContent = detail ? detail[0] : defaultRef;
    if (textEl) textEl.textContent = detail ? detail[1] : defaultText;
  }

  picker.addEventListener('change', () => {
    showDetail([...parts].find(part => part.dataset.part === picker.value));
  });
  parts.forEach(part => {
    picker.add(new Option(part.getAttribute('aria-label'), part.dataset.part));
    part.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && picker !== document.activeElement) showDetail(part);
    });
    part.addEventListener('click', () => showDetail(part));
    part.addEventListener('focus', () => showDetail(part));
    part.addEventListener('blur', () => showDetail(null));
  });
  plan.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && picker !== document.activeElement) showDetail(plan.querySelector('.part:focus'));
  });

  initializeCrosshair(figure);
}

function initializeCrosshair(figure) {
  if (!window.matchMedia('(pointer: fine)').matches) return;

  const canvas = figure.querySelector('.drawing-canvas');
  const svg = figure.querySelector('.plan');
  const coords = document.getElementById('drawing-coords');
  if (!canvas || !svg) return;

  const lineX = document.createElement('span');
  const lineY = document.createElement('span');
  lineX.className = 'crosshair crosshair--x';
  lineY.className = 'crosshair crosshair--y';
  lineX.setAttribute('aria-hidden', 'true');
  lineY.setAttribute('aria-hidden', 'true');
  canvas.append(lineX, lineY);

  const pad = n => String(Math.max(0, Math.round(n))).padStart(3, '0');

  canvas.addEventListener('pointermove', event => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    lineX.style.transform = `translateY(${y}px)`;
    lineY.style.transform = `translateX(${x}px)`;
    canvas.classList.add('is-tracking');

    if (coords) {
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
      coords.textContent = `X ${pad(point.x)} Y ${pad(point.y)}`;
    }
  });

  canvas.addEventListener('pointerleave', () => canvas.classList.remove('is-tracking'));
}
