'use strict';
// Explicit opt-in during a build only. Never receives user queries or documents.
async function main() {
  if (process.env.NVIDIA_SMOKE_TEST !== 'true') return;
  const key = process.env.NVIDIA_API_KEY?.trim();
  if (!key) { console.log('[nvidia-smoke] SKIP: missing key'); return; }
  const model = process.env.NVIDIA_FALLBACK_MODEL || 'nvidia/nemotron-3.5-super-vl-120b-a12b';
  const started = Date.now();
  try {
    const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages: [{role:'user',content:'Reply with exactly OK. This is a private development connectivity test.'}], temperature:0.2, max_tokens:512, stream:false }),
      signal: AbortSignal.timeout(35000)
    });
    if (!response.ok) {
      console.log('[nvidia-smoke] FAIL: HTTP ' + response.status + '; elapsedMs=' + (Date.now()-started));
      await response.body?.cancel();
      return;
    }
    const result = await response.json();
    const answer = result.choices?.[0]?.message?.content;
    const reasoning = result.choices?.[0]?.message?.reasoning_content;
    console.log('[nvidia-smoke] HTTP ' + response.status + '; finalAnswer=' + Boolean(answer?.trim()) + '; reasoning=' + Boolean(reasoning?.trim()) + '; elapsedMs=' + (Date.now()-started));
  } catch (error) {
    console.log('[nvidia-smoke] FAIL: ' + (error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 'timeout' : 'network or malformed response'));
  }
}
main().catch(() => console.log('[nvidia-smoke] FAIL: unexpected diagnostic error'));
