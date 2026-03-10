import { NextRequest } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  
  // 1. Get the base target URL
  const targetUrlBase = searchParams.get('url');
  const filename = searchParams.get('filename') || 'download.mp4';

  if (!targetUrlBase) {
    return new Response("Missing target URL", { status: 400 });
  }

  // 2. Reconstruct the full URL with ALL original parameters
  // This ensures the security signatures (sig, lsigs, etc.) aren't lost
  const fullTargetUrl = new URL(targetUrlBase);
  searchParams.forEach((value, key) => {
    if (key !== 'url' && key !== 'filename') {
      fullTargetUrl.searchParams.set(key, value);
    }
  });

  try {
    const response = await fetch(fullTargetUrl.toString(), {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      },
    });

    if (!response.ok) {
      return new Response(`Source returned ${response.status}`, { status: response.status });
    }

    // 3. Stream the response back to the client
    return new Response(response.body, {
      headers: {
        'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    return new Response("Proxy Error", { status: 500 });
  }
}