const PRODUCTION_HOST = 'www.lpossamai.me';
// PostHog project token is a public, write-only ingestion key; it is meant to ship in client code.
const POSTHOG_TOKEN = 'phc_osNuFNpM7MDMWA4PSQPxJW6qBkQEDeM9ninA3YgL9yed';
const POSTHOG_API_HOST = 'https://e.lpossamai.me';
const POSTHOG_UI_HOST = 'https://us.posthog.com';

export function loadAnalytics() {
  if (window.location.hostname !== PRODUCTION_HOST) return;

  const beacon = document.createElement('script');
  beacon.defer = true;
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  beacon.dataset.cfBeacon = JSON.stringify({ token: 'd22633aaaade42e08e4779be8e8b48eb' });
  document.head.appendChild(beacon);

  loadPostHog();
  initializeLinkTracking();
}

function loadPostHog() {
  // Same contract as PostHog's inline snippet (which the CSP blocks): queue calls on
  // window.posthog until array.js loads, then it runs `_i` inits and replays the queue.
  const queue = [];
  queue.__SV = 1;
  queue.people = [];
  queue._i = [[POSTHOG_TOKEN, {
    api_host: POSTHOG_API_HOST,
    ui_host: POSTHOG_UI_HOST,
    defaults: '2026-08-30',
    cookieless_mode: 'always',
    person_profiles: 'identified_only',
    // Section jumps are hash changes on one page; count them as section_viewed, not pageviews.
    capture_pageview: true,
    capture_pageleave: true,
    disable_session_recording: true,
    disable_surveys: true
  }]];
  ['capture', 'register', 'opt_in_capturing', 'opt_out_capturing'].forEach(method => {
    queue[method] = (...args) => queue.push([method, ...args]);
  });
  window.posthog = queue;

  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `${POSTHOG_API_HOST}/static/array.js`;
  document.head.appendChild(script);
}

export function track(event, properties) {
  window.posthog?.capture(event, properties);
}

function initializeLinkTracking() {
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link) return;

    const url = new URL(link.href, window.location.href);
    if (url.protocol === 'mailto:') {
      track('contact_email_clicked');
    } else if (url.hostname !== window.location.hostname) {
      track('outbound_link_clicked', { destination: url.hostname, url: url.href, text: link.textContent.trim().slice(0, 120) });
    }
  });
}
