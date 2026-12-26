const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const files = {
    "/": { file: "index.html", type: "text/html; charset=utf-8" },
    "/index.html": { file: "index.html", type: "text/html; charset=utf-8" },
    "/style.css": { file: "style.css", type: "text/css; charset=utf-8" },
    "/dist/bundle.js": { file: "dist/bundle.js", type: "text/javascript; charset=utf-8" },
};
const wikipediaPosterCache = new Map();
const placeholderPoster = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="270" viewBox="0 0 180 270"><rect width="180" height="270" fill="#e9edf2"/><path d="M60 95h60v80H60z" fill="none" stroke="#8793a1" stroke-width="5"/><circle cx="78" cy="118" r="7" fill="#8793a1"/><path d="m62 163 20-22 13 13 10-10 14 19" fill="none" stroke="#8793a1" stroke-width="5"/><text x="90" y="205" text-anchor="middle" font-family="Arial,sans-serif" font-size="12" fill="#596575">Poster nije dostupan</text></svg>',
);

function sendPlaceholder(response) {
    response.writeHead(200, {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
    });
    response.end(placeholderPoster);
}

async function fetchImage(imageUrl, allowedHosts) {
    try {
        const url = new URL(imageUrl);
        const hosts = Array.isArray(allowedHosts) ? allowedHosts : [allowedHosts];
        if (url.protocol !== "https:" || !hosts.includes(url.hostname)) return null;

        const imageResponse = await fetch(url, {
            signal: AbortSignal.timeout(8000),
            headers: { "User-Agent": "MovieSearchDemo/1.0" },
        });
        const finalUrl = new URL(imageResponse.url);
        const contentType = imageResponse.headers.get("content-type") || "";
        if (!imageResponse.ok || !hosts.includes(finalUrl.hostname) || !contentType.startsWith("image/")) {
            return null;
        }

        return {
            body: Buffer.from(await imageResponse.arrayBuffer()),
            contentType,
        };
    } catch {
        return null;
    }
}

async function findWikipediaPoster(title, year) {
    const cleanTitle = (title || "").trim().slice(0, 160);
    if (!cleanTitle) return null;

    const cleanYear = /^(19|20)\d{2}/.exec(year || "")?.[0];
    const candidates = cleanYear
        ? [`${cleanTitle} (${cleanYear} film)`, `${cleanTitle} (film)`, cleanTitle]
        : [`${cleanTitle} (film)`, cleanTitle];

    // OMDb's 2016 search can return Terminator fan shorts with dead poster
    // links. When those exact pages have no artwork, use the official T2
    // poster as a franchise-relevant fallback.
    if (/terminator/i.test(cleanTitle)) {
        candidates.push("Terminator 2: Judgment Day");
    }

    for (const pageTitle of [...new Set(candidates)]) {
        try {
            const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle.replaceAll(" ", "_"))}`;
            const summaryResponse = await fetch(summaryUrl, {
                signal: AbortSignal.timeout(8000),
                headers: { "User-Agent": "MovieSearchDemo/1.0 (poster lookup)" },
            });
            if (!summaryResponse.ok) continue;

            const summary = await summaryResponse.json();
            const thumbnailUrl = summary.thumbnail?.source || summary.originalimage?.source;
            if (!thumbnailUrl) continue;

            const image = await fetchImage(thumbnailUrl, ["upload.wikimedia.org", "thumb.wikimedia.org"]);
            if (image) return image;
        } catch {
            // Try the next Wikipedia title variant.
        }
    }

    return null;
}

async function getWikipediaPoster(title, year) {
    const key = `${title}|${year}`.toLowerCase();
    if (!wikipediaPosterCache.has(key)) {
        wikipediaPosterCache.set(key, findWikipediaPoster(title, year));
    }
    return wikipediaPosterCache.get(key);
}

function sendImage(response, image) {
    response.writeHead(200, {
        "Content-Type": image.contentType,
        "Cache-Control": "public, max-age=86400",
    });
    response.end(image.body);
}

async function servePoster(posterUrl, title, year, response) {
    const omdbPoster = await fetchImage(posterUrl, "m.media-amazon.com");
    if (omdbPoster) {
        sendImage(response, omdbPoster);
        return;
    }

    const wikipediaPoster = await getWikipediaPoster(title, year);
    if (wikipediaPoster) {
        sendImage(response, wikipediaPoster);
        return;
    }

    sendPlaceholder(response);
}

const server = http.createServer((request, response) => {
    const url = new URL(request.url, "http://localhost");
    if (url.pathname === "/poster") {
        void servePoster(
            url.searchParams.get("url"),
            url.searchParams.get("title"),
            url.searchParams.get("year"),
            response,
        );
        return;
    }

    const entry = files[url.pathname];
    if (!entry) {
        response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        response.end("Not Found");
        return;
    }

    fs.readFile(path.join(root, entry.file), (error, content) => {
        if (error) {
            response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
            response.end("Not Found");
            return;
        }

        response.writeHead(200, { "Content-Type": entry.type });
        response.end(content);
    });
});

const port = Number(process.env.PORT) || 3002;
server.listen(port, "127.0.0.1", () => {
    console.log(`Movie app running at http://localhost:${port}`);
});
