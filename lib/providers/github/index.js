// MZAZI API — GitHub downloader provider (built-in, keyless)
// Accepts a GitHub repo link (returns the repo zip + metadata) or a blob link
// (returns the raw file URL). Uses api.github.com (60 req/h anonymous) and
// codeload.github.com for the zip; no token required.
import { ApiError } from '../../api/errors';
import { PROVIDER_TIMEOUT_MS } from '../../api/constants';

export const id = 'github';
export const isConfigured = () => true;
export const missingEnvVars = () => [];

const REPO_RE = /^https?:\/\/(?:www\.)?github\.com\/([^/\s]+)\/([^/\s#?]+)/i;
const BLOB_RE = /^https?:\/\/(?:www\.)?github\.com\/([^/\s]+)\/([^/\s]+)\/blob\/([^/\s]+)\/(.+)$/i;

export async function call(_upstream, params = {}) {
  const input = String(params.url || params.q || '').trim();

  const blob = input.match(BLOB_RE);
  if (blob) {
    const [, owner, repo, branch, filePath] = blob;
    const raw = `https://raw.githubusercontent.com/${owner}/${repo.replace(/\.git$/i, '')}/${branch}/${filePath}`;
    return { data: { type: 'file', repo: `${owner}/${repo}`, branch, path: filePath, download_url: raw, raw_url: raw }, ms: 0 };
  }

  const m = input.match(REPO_RE);
  if (!m) {
    const err = new ApiError('MISSING_PARAMETER');
    err.message = 'The "url" parameter is required — a GitHub repository link.';
    throw err;
  }
  const owner = m[1];
  const repo = m[2].replace(/\.git$/i, '');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  const started = Date.now();
  try {
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'mzazi-api' },
    });
    if (!res.ok) throw new ApiError('PROVIDER_ERROR');
    const d = await res.json();
    const branch = d.default_branch || 'main';
    return {
      data: {
        type: 'repo',
        owner,
        repo,
        full_name: d.full_name || `${owner}/${repo}`,
        title: d.full_name || `${owner}/${repo}`,
        description: d.description || null,
        default_branch: branch,
        thumbnail: (d.owner && d.owner.avatar_url) || null,
        stars: d.stargazers_count ?? null,
        forks: d.forks_count ?? null,
        open_issues: d.open_issues_count ?? null,
        language: d.language || null,
        license: (d.license && d.license.spdx_id) || null,
        size_kb: d.size ?? null,
        updated_at: d.pushed_at || d.updated_at || null,
        html_url: d.html_url || `https://github.com/${owner}/${repo}`,
        download_url: `https://codeload.github.com/${owner}/${repo}/zip/refs/heads/${branch}`,
        zipball_url: d.zipball_url || null,
        tarball_url: d.tarball_url || null,
        clone_url: d.clone_url || `https://github.com/${owner}/${repo}.git`,
      },
      ms: Date.now() - started,
    };
  } catch (e) {
    if (e && e.name === 'ApiError') throw e;
    if (controller.signal.aborted) throw new ApiError('PROVIDER_TIMEOUT');
    throw new ApiError('PROVIDER_ERROR');
  } finally {
    clearTimeout(timer);
  }
}

export const drillPayload = (data) => data;
export const normalizerFor = () => (p) => p;
