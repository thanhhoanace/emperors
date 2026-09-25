#!/usr/bin/env node
/**
 * tools/capture.js — runtime screenshot capture for Emperors: Land of Chaos
 *
 * Required app hooks:
 *   window.__SCENE_READY === true after Three.js scene is rendered and ready
 *   window.__setView(name) to switch camera/view: overview | strategy | close | closeup
 *
 * Usage:
 *   node tools/capture.js --view overview --out screenshots/overview.png
 *   node tools/capture.js --view strategy --out screenshots/strategy.png
 *   node tools/capture.js --view close --out screenshots/close.png
 *   node tools/capture.js --view closeup --out screenshots/closeup.png
 *
 * Optional:
 *   --url http://localhost:3000/
 *   --width 1440
 *   --height 900
 *   --timeout 30000
 *   --settle 1000
 *   --allow-console-errors
 */

const fs = require("fs");
const path = require("path");

function parseArgs(argv) {
    const args = {
        url: process.env.CAPTURE_URL || "http://localhost:3000/",
        view: "overview",
        out: "",
        width: 1440,
        height: 900,
        timeout: 30000,
        settle: 1000,
        allowConsoleErrors: false
    };

    for (let i = 2; i < argv.length; i += 1) {
        const key = argv[i];

        if (key === "--allow-console-errors") {
            args.allowConsoleErrors = true;
            continue;
        }

        const value = argv[i + 1];

        switch (key) {
            case "--url":
                args.url = value;
                i += 1;
                break;
            case "--view":
                args.view = value;
                i += 1;
                break;
            case "--out":
                args.out = value;
                i += 1;
                break;
            case "--width":
                args.width = Number(value);
                i += 1;
                break;
            case "--height":
                args.height = Number(value);
                i += 1;
                break;
            case "--timeout":
                args.timeout = Number(value);
                i += 1;
                break;
            case "--settle":
                args.settle = Number(value);
                i += 1;
                break;
            default:
                throw new Error(`Unknown argument: ${key}`);
        }
    }

    if (!["overview", "strategy", "close", "closeup"].includes(args.view)) {
        throw new Error(`Invalid --view "${args.view}". Expected overview | strategy | close | closeup.`);
    }

    if (!args.out) {
        args.out = path.join("screenshots", `${args.view}.png`);
    }

    if (!Number.isFinite(args.width) || args.width <= 0) {
        throw new Error("--width must be a positive number.");
    }

    if (!Number.isFinite(args.height) || args.height <= 0) {
        throw new Error("--height must be a positive number.");
    }

    if (!Number.isFinite(args.timeout) || args.timeout <= 0) {
        throw new Error("--timeout must be a positive number.");
    }

    if (!Number.isFinite(args.settle) || args.settle < 0) {
        throw new Error("--settle must be a non-negative number.");
    }

    return args;
}

function ensureDirForFile(filePath) {
    const dir = path.dirname(path.resolve(filePath));
    fs.mkdirSync(dir, { recursive: true });
}

function isFatalAssetUrl(url) {
    return (
        url.includes("/assets/") ||
        /\.(js|css|json|glb|gltf|bin|png|jpg|jpeg|webp|svg|wasm)(\?|$)/i.test(url)
    );
}

async function main() {
    const args = parseArgs(process.argv);

    let chromium;
    try {
        ({ chromium } = require("playwright"));
    } catch (error) {
        console.error("Missing dependency: playwright");
        console.error("Ask for approval first if adding dev dependencies is considered a stack change.");
        console.error("Suggested install after approval:");
        console.error("  npm i -D playwright");
        console.error("  npx playwright install chromium");
        process.exit(2);
    }

    const consoleErrors = [];
    const pageErrors = [];
    const assetErrors = [];
    let browser;

    try {
        browser = await chromium.launch({
            headless: true,
            args: [
                "--use-gl=swiftshader",
                "--ignore-gpu-blocklist"
            ]
        });

        const context = await browser.newContext({
            viewport: { width: args.width, height: args.height },
            deviceScaleFactor: 1
        });

        const page = await context.newPage();

        page.on("console", (msg) => {
            const type = msg.type();
            const text = msg.text();
            if (type === "error") {
                consoleErrors.push(text);
            }
        });

        page.on("pageerror", (error) => {
            pageErrors.push(error.message || String(error));
        });

        page.on("response", (response) => {
            const status = response.status();
            const url = response.url();
            if (status >= 400 && isFatalAssetUrl(url)) {
                assetErrors.push(`${status} ${url}`);
            }
        });

        await page.goto(args.url, {
            waitUntil: "domcontentloaded",
            timeout: args.timeout
        });

        // Wait for module to finish executing and scene to be ready
        await page.waitForFunction(
            () => window.__SCENE_READY === true,
            null,
            { timeout: args.timeout }
        );

        // Verify hooks after scene is ready
        const hookStatus = await page.evaluate(() => ({
            hasSceneReady: Object.prototype.hasOwnProperty.call(window, "__SCENE_READY"),
            sceneReady: window.__SCENE_READY === true,
            hasSetView: typeof window.__setView === "function"
        }));

        if (!hookStatus.hasSetView) {
            throw new Error(
                "Missing required hook: window.__setView(name). " +
                "Expose overview | strategy | close camera presets for capture."
            );
        }

        await page.evaluate(async (viewName) => {
            const result = window.__setView(viewName);
            if (result && typeof result.then === "function") {
                await result;
            }
            window.__CURRENT_VIEW = viewName;
            await new Promise((resolve) => {
                requestAnimationFrame(() => {
                    requestAnimationFrame(resolve);
                });
            });
        }, args.view);

        await page.waitForFunction(
            () => {
                if (Object.prototype.hasOwnProperty.call(window, "__CAPTURE_READY")) {
                    return window.__CAPTURE_READY === true;
                }
                return true;
            },
            null,
            { timeout: args.timeout }
        );

        if (args.settle > 0) {
            await page.waitForTimeout(args.settle);
        }

        const runtimeStatus = await page.evaluate(() => ({
            sceneReady: window.__SCENE_READY === true,
            currentView: window.__CURRENT_VIEW || null,
            captureReady: Object.prototype.hasOwnProperty.call(window, "__CAPTURE_READY")
                ? window.__CAPTURE_READY === true
                : null,
            canvasCount: document.querySelectorAll("canvas").length,
            canvasRects: Array.from(document.querySelectorAll("canvas")).map((canvas) => {
                const rect = canvas.getBoundingClientRect();
                return {
                    width: Math.round(rect.width),
                    height: Math.round(rect.height),
                    x: Math.round(rect.x),
                    y: Math.round(rect.y)
                };
            })
        }));

        if (!runtimeStatus.sceneReady) {
            throw new Error("Scene is not ready after wait: window.__SCENE_READY !== true.");
        }

        if (runtimeStatus.currentView !== args.view) {
            throw new Error(
                `View hook did not settle correctly. Expected "${args.view}", got "${runtimeStatus.currentView}".`
            );
        }

        if (runtimeStatus.canvasCount < 1) {
            throw new Error("No <canvas> found. Three.js/WebGL renderer may not be mounted.");
        }

        const visibleCanvas = runtimeStatus.canvasRects.some(
            (rect) => rect.width > 100 && rect.height > 100
        );

        if (!visibleCanvas) {
            throw new Error(
                `Canvas exists but is too small / invisible: ${JSON.stringify(runtimeStatus.canvasRects)}`
            );
        }

        ensureDirForFile(args.out);

        await page.screenshot({
            path: args.out,
            fullPage: false
        });

        const stat = fs.statSync(args.out);

        if (!stat.size) {
            throw new Error(`Screenshot was created but is empty: ${args.out}`);
        }

        // ============================================
        // Visual Audit: call window.__visualAudit() and save JSON
        // ============================================
        const visualAudit = await page.evaluate(() => {
            if (typeof window.__visualAudit !== "function") {
                return { missing: true };
            }
            return window.__visualAudit();
        });

        if (visualAudit.missing) {
            console.error("FATAL: window.__visualAudit() is not defined. Visual sprint requires this hook.");
            process.exit(4);
        }

        const auditOutPath = args.out.replace(/\.png$/i, ".audit.json");
        ensureDirForFile(auditOutPath);
        fs.writeFileSync(auditOutPath, JSON.stringify(visualAudit, null, 2));
        console.log("Visual audit JSON saved:", auditOutPath);
        console.log(JSON.stringify(visualAudit, null, 2));

        const fatalErrors = [
            ...pageErrors.map((message) => `pageerror: ${message}`),
            ...assetErrors.map((message) => `asset: ${message}`)
        ];

        if (!args.allowConsoleErrors) {
            fatalErrors.push(...consoleErrors.map((message) => `console.error: ${message}`));
        }

        const result = {
            ok: fatalErrors.length === 0,
            url: args.url,
            view: args.view,
            out: args.out,
            bytes: stat.size,
            viewport: { width: args.width, height: args.height },
            runtimeStatus,
            consoleErrors,
            pageErrors,
            assetErrors
        };

        console.log(JSON.stringify(result, null, 2));

        if (fatalErrors.length > 0) {
            console.error("Fatal runtime errors detected:");
            for (const error of fatalErrors) {
                console.error(`- ${error}`);
            }
            process.exit(3);
        }

    } finally {
        if (browser) {
            await browser.close();
        }
    }
}

main().catch((error) => {
    console.error("capture failed:");
    console.error(error && error.stack ? error.stack : String(error));
    process.exit(1);
});
