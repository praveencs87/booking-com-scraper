import { PlaywrightCrawler } from 'crawlee';
import { Actor } from 'apify';
import { ScraperInput, CONFIG } from './config.js';
import { handleSearch } from './handlers/searchHandler.js';

export async function createCrawler(input: ScraperInput) {
    const state = { extractedCount: 0 };
    
    const { chromium } = await import('playwright');
    
    return new PlaywrightCrawler({
        proxyConfiguration: await Actor.createProxyConfiguration(
            input.proxyConfiguration || { useApifyProxy: true }
        ),
        
        maxConcurrency: CONFIG.MAX_CONCURRENCY,
        maxRequestRetries: CONFIG.MAX_RETRIES,
        requestHandlerTimeoutSecs: CONFIG.REQUEST_TIMEOUT / 1000,
        
        browserPoolOptions: {
            useFingerprints: true,
        },
        
        launchContext: {
            launcher: chromium,
            launchOptions: {
                headless: true,
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-blink-features=AutomationControlled',
                ],
            },
        },

        requestHandler: async (context: any) => {
            const { request, page, log } = context;
            
            if (input.maxItems && state.extractedCount >= input.maxItems) {
                log.info('Max items reached, skipping request.');
                return;
            }

            log.info(`Processing: ${request.url}`);

            const title = await page.title();
            if (title.includes('Attention Required') || title.includes('Just a moment') || title.includes('Datadome')) {
                throw new Error('Blocked by WAF (Datadome/PerimeterX). Retrying...');
            }

            // Booking.com can show modals asking for login or cookies
            try {
                const closeBtn = await page.$('button[aria-label="Dismiss sign in information."], button#onetrust-accept-btn-handler');
                if (closeBtn) await closeBtn.click();
            } catch (e) {}

            await handleSearch(context, input, state);
        },

        failedRequestHandler: async ({ request, log }: any, error: any) => {
            log.error(`Request failed completely: ${request.url}`, {
                error: error.message,
            });
        },
    });
}
